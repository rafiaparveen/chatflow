import { z } from 'zod';
import Message from '@/models/Message';
import Conversation from '@/models/Conversation';
import { route, json, parseBody, ApiError } from '@/lib/api';
import { getMemberMessage } from '@/lib/chat';
import { emitToUsers } from '@/lib/socket';
import { messagePopulate, serializeMessage } from '@/lib/serializers';

async function broadcastUpdate(msg) {
  const conv = await Conversation.findById(msg.conversation).select('participants');
  await msg.populate(messagePopulate);
  for (const p of conv.participants) {
    emitToUsers([p], 'message:update', { conversationId: String(msg.conversation), message: serializeMessage(msg, p) });
  }
}

const editSchema = z.object({ text: z.string().trim().min(1, 'Message cannot be empty').max(5000) });

// edit: only the sender, only text messages
export const PATCH = route(async (req, { user, params }) => {
  const { text } = await parseBody(req, editSchema);
  const msg = await getMemberMessage(params.id, user._id);
  if (String(msg.sender) !== String(user._id)) throw new ApiError(403, 'You can only edit your own messages');
  if (msg.type !== 'text' || msg.deletedForEveryone) throw new ApiError(400, 'This message cannot be edited');
  msg.text = text;
  msg.edited = true;
  await msg.save();
  await broadcastUpdate(msg);
  await msg.populate(messagePopulate);
  return json({ message: serializeMessage(msg, user._id) });
});

// delete: ?scope=me | everyone (everyone => sender only)
export const DELETE = route(async (req, { user, params }) => {
  const scope = new URL(req.url).searchParams.get('scope') === 'everyone' ? 'everyone' : 'me';
  const msg = await getMemberMessage(params.id, user._id);
  if (scope === 'me') {
    await Message.updateOne({ _id: msg._id }, { $addToSet: { deletedFor: user._id } });
    emitToUsers([user._id], 'message:delete', { conversationId: String(msg.conversation), messageId: String(msg._id) });
    return json({ ok: true, scope });
  }
  if (String(msg.sender) !== String(user._id)) throw new ApiError(403, 'You can only delete your own messages for everyone');
  msg.deletedForEveryone = true;
  msg.text = '';
  msg.media = undefined;
  await msg.save();
  await broadcastUpdate(msg);
  await msg.populate(messagePopulate);
  return json({ ok: true, scope, message: serializeMessage(msg, user._id) });
});

export const dynamic = 'force-dynamic';
