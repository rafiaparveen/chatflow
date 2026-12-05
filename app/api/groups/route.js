import mongoose from 'mongoose';
import { z } from 'zod';
import User from '@/models/User';
import Group from '@/models/Group';
import Conversation from '@/models/Conversation';
import Notification from '@/models/Notification';
import { route, json, parseBody, ApiError } from '@/lib/api';
import { createMessage, broadcastConversation, getConversationView } from '@/lib/chat';
import { emitToUsers } from '@/lib/socket';

const schema = z.object({
  name: z.string().trim().min(1, 'Group name is required').max(60),
  description: z.string().trim().max(300).optional().default(''),
  avatar: z.string().max(500).optional().default(''),
  memberIds: z.array(z.string()).min(1, 'Add at least one member').max(255),
});

export const POST = route(async (req, { user }) => {
  const b = await parseBody(req, schema);
  const ids = [...new Set(b.memberIds.filter((id) => mongoose.isValidObjectId(id) && id !== String(user._id)))];
  const found = await User.find({ _id: { $in: ids } }).select('_id');
  if (!found.length) throw new ApiError(400, 'No valid members selected');

  const participants = [user._id, ...found.map((u) => u._id)];
  const group = await Group.create({ name: b.name, description: b.description, avatar: b.avatar, admins: [user._id], members: participants, createdBy: user._id });
  const conv = await Conversation.create({ isGroup: true, group: group._id, participants, lastActivity: new Date() });
  group.conversation = conv._id;
  await group.save();

  const others = found.map((u) => String(u._id));
  await broadcastConversation(conv._id, others, 'conversation:new');
  await createMessage({ conversation: conv, senderId: user._id, type: 'system', text: `${user.name} created group "${b.name}"` });
  await Notification.insertMany(others.map((u) => ({ user: u, type: 'group', title: 'Added to a group', body: `${user.name} added you to "${b.name}"`, conversation: conv._id })));
  emitToUsers(others, 'notification', { title: 'Added to a group', body: `${user.name} added you to "${b.name}"` });

  return json({ conversation: await getConversationView(conv._id, user._id) }, 201);
});

export const dynamic = 'force-dynamic';
