import mongoose from 'mongoose';
import { z } from 'zod';
import Group from '@/models/Group';
import { route, json, parseBody, ApiError } from '@/lib/api';
import { getGroupAsMember, broadcastConversation, getConversationView } from '@/lib/groupHelpers';

export const GET = route(async (req, { user, params }) => {
  const { group, conv } = await getGroupAsMember(params.id, user._id);
  await group.populate('members', 'name avatar about');
  return json({
    group: {
      _id: String(group._id), name: group.name, description: group.description, avatar: group.avatar,
      admins: group.admins.map(String),
      members: group.members.map((m) => ({ _id: String(m._id), name: m.name, avatar: m.avatar, about: m.about })),
    },
    conversationId: String(conv._id),
  });
});

const schema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  description: z.string().trim().max(300).optional(),
  avatar: z.string().max(500).optional(),
});

// edit group info — admins only
export const PATCH = route(async (req, { user, params }) => {
  const body = await parseBody(req, schema);
  const { group, conv } = await getGroupAsMember(params.id, user._id);
  if (!group.admins.some((a) => String(a) === String(user._id))) throw new ApiError(403, 'Only group admins can edit the group');
  await Group.updateOne({ _id: group._id }, { $set: body });
  await broadcastConversation(conv._id, conv.participants.map(String));
  return json({ conversation: await getConversationView(conv._id, user._id) });
});

export const dynamic = 'force-dynamic';
