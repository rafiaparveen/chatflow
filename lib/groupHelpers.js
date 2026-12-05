import mongoose from 'mongoose';
import Group from '@/models/Group';
import Conversation from '@/models/Conversation';
import { ApiError } from './errors';
export { broadcastConversation, getConversationView, createMessage } from './chat';

export async function getGroupAsMember(groupId, userId) {
  if (!mongoose.isValidObjectId(groupId)) throw new ApiError(404, 'Group not found');
  const group = await Group.findById(groupId);
  if (!group) throw new ApiError(404, 'Group not found');
  const conv = await Conversation.findOne({ _id: group.conversation, participants: userId });
  if (!conv) throw new ApiError(404, 'Group not found');
  return { group, conv };
}

export const isAdmin = (group, userId) => group.admins.some((a) => String(a) === String(userId));
