import Message from '@/models/Message';
import Conversation from '@/models/Conversation';
import { route, json } from '@/lib/api';
import { messagePopulate, serializeMessage } from '@/lib/serializers';

export const GET = route(async (req, { user }) => {
  const convIds = await Conversation.find({ participants: user._id }).distinct('_id');
  const msgs = await Message.find({ conversation: { $in: convIds }, starredBy: user._id, deletedForEveryone: false, deletedFor: { $ne: user._id } })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate(messagePopulate);
  return json({ messages: msgs.map((m) => serializeMessage(m, user._id)) });
});

export const dynamic = 'force-dynamic';
