import mongoose from 'mongoose';
import User from '@/models/User';
import Message from '@/models/Message';
import Conversation from '@/models/Conversation';
import Group from '@/models/Group';
import Contact from '@/models/Contact';
import Notification from '@/models/Notification';
import { ApiError } from './errors';
import { emitToUsers, isUserOnline } from './socket';
import { serializeConversation, serializeMessage, messagePopulate } from './serializers';

export const pairKey = (a, b) => [String(a), String(b)].sort().join(':');

const CONV_POP = [
  { path: 'participants', select: 'name avatar about isOnline lastSeen privacy blocked' },
  { path: 'group', select: 'name description avatar admins createdBy' },
];

/** Throws unless the user belongs to the conversation (authorization check). */
export async function getMemberConversation(conversationId, userId) {
  if (!mongoose.isValidObjectId(conversationId)) throw new ApiError(404, 'Conversation not found');
  const conv = await Conversation.findOne({ _id: conversationId, participants: userId });
  if (!conv) throw new ApiError(404, 'Conversation not found');
  return conv;
}

export async function getMemberMessage(messageId, userId) {
  if (!mongoose.isValidObjectId(messageId)) throw new ApiError(404, 'Message not found');
  const msg = await Message.findById(messageId);
  if (!msg) throw new ApiError(404, 'Message not found');
  const ok = await Conversation.exists({ _id: msg.conversation, participants: userId });
  if (!ok) throw new ApiError(404, 'Message not found');
  return msg;
}

async function withMeta(conv, userId, myBlocked) {
  const [last, unread] = await Promise.all([
    Message.findOne({ conversation: conv._id, deletedFor: { $ne: userId } }).sort({ createdAt: -1 }).populate(messagePopulate),
    Message.countDocuments({ conversation: conv._id, type: { $ne: 'system' }, deletedFor: { $ne: userId }, seenBy: { $ne: userId } }),
  ]);
  return serializeConversation(conv, userId, {
    lastMessage: last ? serializeMessage(last, userId) : null,
    unread,
    myBlocked,
  });
}

const blockedOf = async (userId) => ((await User.findById(userId).select('blocked'))?.blocked || []).map(String);

export async function listConversations(userId) {
  const myBlocked = await blockedOf(userId);
  const convs = await Conversation.find({ participants: userId, lastActivity: { $exists: true } })
    .sort({ lastActivity: -1 })
    .populate(CONV_POP);
  return Promise.all(convs.map((c) => withMeta(c, userId, myBlocked)));
}

export async function getConversationView(conversationId, userId) {
  const conv = await Conversation.findOne({ _id: conversationId, participants: userId }).populate(CONV_POP);
  if (!conv) throw new ApiError(404, 'Conversation not found');
  return withMeta(conv, userId, await blockedOf(userId));
}

export async function broadcastConversation(conversationId, userIds, event = 'conversation:update') {
  for (const id of userIds) {
    try {
      const view = await getConversationView(conversationId, id);
      emitToUsers([id], event, { conversation: view });
    } catch {}
  }
}

export async function ensureContacts(a, b) {
  await Promise.all(
    [[a, b], [b, a]].map(([owner, contact]) =>
      Contact.updateOne({ owner, contact }, { $setOnInsert: { owner, contact } }, { upsert: true })
    )
  );
}

export async function createMessage({ conversation, senderId, type = 'text', text = '', media = null, replyTo = null, forwarded = false, clientId = null }) {
  const participants = conversation.participants.map(String);
  const recipients = participants.filter((p) => p !== String(senderId));

  if (type !== 'system' && !conversation.isGroup && recipients[0]) {
    const users = await User.find({ _id: { $in: [senderId, recipients[0]] } }).select('blocked');
    const sender = users.find((u) => String(u._id) === String(senderId));
    const other = users.find((u) => String(u._id) === recipients[0]);
    if ((sender?.blocked || []).some((b) => String(b) === recipients[0]) || (other?.blocked || []).some((b) => String(b) === String(senderId))) {
      throw new ApiError(403, 'You cannot send messages to this contact');
    }
  }

  const online = recipients.filter(isUserOnline);
  const msg = await Message.create({
    conversation: conversation._id,
    sender: senderId,
    type,
    text,
    media: media || undefined,
    replyTo: replyTo || undefined,
    forwarded,
    seenBy: type === 'system' ? participants : [senderId],
    deliveredTo: online,
  });
  await Conversation.updateOne(
    { _id: conversation._id },
    { $set: { lastActivity: new Date() }, $pull: { archivedBy: { $in: participants } } }
  );
  await msg.populate(messagePopulate);

  for (const p of participants) {
    emitToUsers([p], 'message:new', {
      conversationId: String(conversation._id),
      message: { ...serializeMessage(msg, p), clientId },
    });
  }

  if (type !== 'system') {
    const muted = (conversation.mutedBy || []).map(String);
    const offline = recipients.filter((r) => !online.includes(r) && !muted.includes(r));
    if (offline.length) {
      const body = type === 'text' ? text.slice(0, 120) : `Sent a ${type}`;
      await Notification.insertMany(
        offline.map((u) => ({ user: u, type: 'message', title: msg.sender?.name || 'New message', body, conversation: conversation._id }))
      );
    }
  }
  return { ...serializeMessage(msg, senderId), clientId };
}
