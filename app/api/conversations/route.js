import mongoose from 'mongoose';
import { z } from 'zod';
import User from '@/models/User';
import Conversation from '@/models/Conversation';
import { route, json, parseBody, ApiError } from '@/lib/api';
import { listConversations, getConversationView, pairKey, ensureContacts } from '@/lib/chat';

export const GET = route(async (req, { user }) => json({ conversations: await listConversations(user._id) }));

const schema = z.object({ userId: z.string() });

// open (or create) a one-to-one conversation
export const POST = route(async (req, { user }) => {
  const { userId } = await parseBody(req, schema);
  if (!mongoose.isValidObjectId(userId) || userId === String(user._id)) throw new ApiError(400, 'Invalid user');
  const other = await User.findById(userId).select('blocked');
  if (!other || other.blocked.some((b) => String(b) === String(user._id))) throw new ApiError(404, 'User not found');
  const key = pairKey(user._id, userId);
  let conv = await Conversation.findOne({ pairKey: key });
  if (!conv) {
    try {
      conv = await Conversation.create({ participants: [user._id, userId], pairKey: key });
    } catch (e) {
      if (e?.code !== 11000) throw e;
      conv = await Conversation.findOne({ pairKey: key });
    }
    await ensureContacts(user._id, userId);
  }
  return json({ conversation: await getConversationView(conv._id, user._id) });
});

export const dynamic = 'force-dynamic';
