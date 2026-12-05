import Message from '@/models/Message';
import { route, json } from '@/lib/api';
import { getMemberMessage } from '@/lib/chat';

export const POST = route(async (req, { user, params }) => {
  const msg = await getMemberMessage(params.id, user._id);
  const starred = msg.starredBy.some((u) => String(u) === String(user._id));
  await Message.updateOne({ _id: msg._id }, starred ? { $pull: { starredBy: user._id } } : { $addToSet: { starredBy: user._id } });
  return json({ starred: !starred });
});

export const dynamic = 'force-dynamic';
