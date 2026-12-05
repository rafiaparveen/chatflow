import { z } from 'zod';
import Conversation from '@/models/Conversation';
import Message from '@/models/Message';
import { route, json, parseBody } from '@/lib/api';
import { getMemberConversation, getConversationView } from '@/lib/chat';

export const GET = route(async (req, { user, params }) => {
  const conv = await getMemberConversation(params.id, user._id);
  return json({ conversation: await getConversationView(conv._id, user._id) });
});

const ACTIONS = {
  pin: ['pinnedBy', true], unpin: ['pinnedBy', false],
  archive: ['archivedBy', true], unarchive: ['archivedBy', false],
  mute: ['mutedBy', true], unmute: ['mutedBy', false],
};
const schema = z.object({ action: z.enum(Object.keys(ACTIONS)) });

// pin / archive / mute (per-user settings)
export const PATCH = route(async (req, { user, params }) => {
  const { action } = await parseBody(req, schema);
  const conv = await getMemberConversation(params.id, user._id);
  const [field, add] = ACTIONS[action];
  await Conversation.updateOne({ _id: conv._id }, add ? { $addToSet: { [field]: user._id } } : { $pull: { [field]: user._id } });
  return json({ conversation: await getConversationView(conv._id, user._id) });
});

// clear chat (only for me)
export const DELETE = route(async (req, { user, params }) => {
  const conv = await getMemberConversation(params.id, user._id);
  await Message.updateMany({ conversation: conv._id }, { $addToSet: { deletedFor: user._id } });
  return json({ ok: true });
});

export const dynamic = 'force-dynamic';
