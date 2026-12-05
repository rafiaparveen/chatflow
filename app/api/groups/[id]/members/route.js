import mongoose from 'mongoose';
import { z } from 'zod';
import User from '@/models/User';
import Group from '@/models/Group';
import Conversation from '@/models/Conversation';
import { route, json, parseBody, ApiError } from '@/lib/api';
import { getGroupAsMember, isAdmin, broadcastConversation, getConversationView, createMessage } from '@/lib/groupHelpers';
import { emitToUsers } from '@/lib/socket';

const idStr = (x) => String(x);
const freshConv = (id) => Conversation.findById(id);

// add members (admins only)
export const POST = route(async (req, { user, params }) => {
  const { userIds } = await parseBody(req, z.object({ userIds: z.array(z.string()).min(1).max(100) }));
  const { group, conv } = await getGroupAsMember(params.id, user._id);
  if (!isAdmin(group, user._id)) throw new ApiError(403, 'Only group admins can add members');
  const existing = group.members.map(idStr);
  const ids = [...new Set(userIds)].filter((id) => mongoose.isValidObjectId(id) && !existing.includes(id));
  const users = await User.find({ _id: { $in: ids } }).select('name');
  if (!users.length) throw new ApiError(400, 'No new members to add');
  const newIds = users.map((u) => u._id);
  await Group.updateOne({ _id: group._id }, { $addToSet: { members: { $each: newIds } } });
  await Conversation.updateOne({ _id: conv._id }, { $addToSet: { participants: { $each: newIds } } });
  await broadcastConversation(conv._id, newIds.map(idStr), 'conversation:new');
  await broadcastConversation(conv._id, existing);
  await createMessage({ conversation: await freshConv(conv._id), senderId: user._id, type: 'system', text: `${user.name} added ${users.map((u) => u.name).join(', ')}` });
  emitToUsers(newIds, 'notification', { title: 'Added to a group', body: `${user.name} added you to "${group.name}"` });
  return json({ conversation: await getConversationView(conv._id, user._id) });
});

// make / dismiss admin (admins only)
export const PATCH = route(async (req, { user, params }) => {
  const { userId, admin } = await parseBody(req, z.object({ userId: z.string(), admin: z.boolean() }));
  const { group, conv } = await getGroupAsMember(params.id, user._id);
  if (!isAdmin(group, user._id)) throw new ApiError(403, 'Only group admins can change admins');
  if (!group.members.some((m) => idStr(m) === userId)) throw new ApiError(404, 'Member not found');
  if (!admin && group.admins.length <= 1 && isAdmin(group, userId)) throw new ApiError(400, 'A group needs at least one admin');
  await Group.updateOne({ _id: group._id }, admin ? { $addToSet: { admins: userId } } : { $pull: { admins: userId } });
  await broadcastConversation(conv._id, conv.participants.map(idStr));
  return json({ conversation: await getConversationView(conv._id, user._id) });
});

// remove a member: ?userId=  (admins only; use /leave to remove yourself)
export const DELETE = route(async (req, { user, params }) => {
  const userId = new URL(req.url).searchParams.get('userId');
  const { group, conv } = await getGroupAsMember(params.id, user._id);
  if (!isAdmin(group, user._id)) throw new ApiError(403, 'Only group admins can remove members');
  if (!userId || userId === idStr(user._id)) throw new ApiError(400, 'Use "Leave group" to remove yourself');
  if (!group.members.some((m) => idStr(m) === userId)) throw new ApiError(404, 'Member not found');
  const target = await User.findById(userId).select('name');
  await Group.updateOne({ _id: group._id }, { $pull: { members: userId, admins: userId } });
  await Conversation.updateOne({ _id: conv._id }, { $pull: { participants: userId } });
  emitToUsers([userId], 'conversation:removed', { conversationId: idStr(conv._id) });
  const fresh = await freshConv(conv._id);
  await createMessage({ conversation: fresh, senderId: user._id, type: 'system', text: `${user.name} removed ${target?.name || 'a member'}` });
  await broadcastConversation(conv._id, fresh.participants.map(idStr));
  return json({ conversation: await getConversationView(conv._id, user._id) });
});

export const dynamic = 'force-dynamic';
