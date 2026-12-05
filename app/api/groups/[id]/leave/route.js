import Group from '@/models/Group';
import Conversation from '@/models/Conversation';
import { route, json } from '@/lib/api';
import { getGroupAsMember, broadcastConversation, createMessage } from '@/lib/groupHelpers';
import { emitToUsers } from '@/lib/socket';

export const POST = route(async (req, { user, params }) => {
  const { group, conv } = await getGroupAsMember(params.id, user._id);
  const me = String(user._id);
  await Group.updateOne({ _id: group._id }, { $pull: { members: user._id, admins: user._id } });
  await Conversation.updateOne({ _id: conv._id }, { $pull: { participants: user._id, pinnedBy: user._id, archivedBy: user._id, mutedBy: user._id } });

  const updated = await Group.findById(group._id);
  // if the last admin leaves, the oldest remaining member becomes admin
  if (updated.members.length && !updated.admins.length) {
    await Group.updateOne({ _id: group._id }, { $addToSet: { admins: updated.members[0] } });
  }
  emitToUsers([me], 'conversation:removed', { conversationId: String(conv._id) });
  const fresh = await Conversation.findById(conv._id);
  if (fresh.participants.length) {
    await createMessage({ conversation: fresh, senderId: user._id, type: 'system', text: `${user.name} left the group` });
    await broadcastConversation(conv._id, fresh.participants.map(String));
  }
  return json({ ok: true });
});

export const dynamic = 'force-dynamic';
