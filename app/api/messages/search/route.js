import Message from '@/models/Message';
import Conversation from '@/models/Conversation';
import { route, json } from '@/lib/api';
import { lite } from '@/lib/serializers';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const GET = route(async (req, { user }) => {
  const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 80);
  if (q.length < 2) return json({ results: [] });
  const convIds = await Conversation.find({ participants: user._id }).distinct('_id'); // only my chats
  const msgs = await Message.find({
    conversation: { $in: convIds },
    type: { $in: ['text', 'image', 'video', 'document'] },
    deletedForEveryone: false,
    deletedFor: { $ne: user._id },
    text: new RegExp(esc(q), 'i'),
  })
    .sort({ createdAt: -1 })
    .limit(40)
    .populate('sender', 'name avatar');
  return json({
    results: msgs.map((m) => ({ _id: String(m._id), conversation: String(m.conversation), text: m.text, sender: lite(m.sender), createdAt: m.createdAt })),
  });
});

export const dynamic = 'force-dynamic';
