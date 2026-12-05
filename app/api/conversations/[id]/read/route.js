import Message from '@/models/Message';
import User from '@/models/User';
import { route, json } from '@/lib/api';
import { getMemberConversation } from '@/lib/chat';
import { emitToUsers } from '@/lib/socket';

export const POST = route(async (req, { user, params }) => {
  const conv = await getMemberConversation(params.id, user._id);
  const me = await User.findById(user._id).select('privacy');
  const receipts = me.privacy?.readReceipts !== false;
  const unread = await Message.find({ conversation: conv._id, sender: { $ne: user._id }, seenBy: { $ne: user._id } }).select('_id sender');
  if (!unread.length) return json({ ok: true });

  const add = { seenBy: user._id, deliveredTo: user._id };
  if (receipts) add.readBy = user._id;
  await Message.updateMany({ _id: { $in: unread.map((m) => m._id) } }, { $addToSet: add });

  const bySender = {};
  unread.forEach((m) => (bySender[String(m.sender)] = [...(bySender[String(m.sender)] || []), String(m._id)]));
  for (const [sender, ids] of Object.entries(bySender)) {
    emitToUsers([sender], 'message:status', { conversationId: String(conv._id), userId: String(user._id), messageIds: ids, status: 'delivered' });
    if (receipts) {
      emitToUsers([sender], 'message:status', { conversationId: String(conv._id), userId: String(user._id), messageIds: ids, status: 'read' });
    }
  }
  return json({ ok: true });
});

export const dynamic = 'force-dynamic';
