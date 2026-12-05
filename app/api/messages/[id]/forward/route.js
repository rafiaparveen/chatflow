import { z } from 'zod';
import { route, json, parseBody, ApiError } from '@/lib/api';
import { getMemberMessage, getMemberConversation, createMessage } from '@/lib/chat';

const schema = z.object({ conversationIds: z.array(z.string()).min(1, 'Select at least one chat').max(10) });

export const POST = route(async (req, { user, params }) => {
  const { conversationIds } = await parseBody(req, schema);
  const msg = await getMemberMessage(params.id, user._id);
  if (msg.deletedForEveryone || msg.type === 'system') throw new ApiError(400, 'This message cannot be forwarded');
  let sent = 0;
  for (const id of conversationIds) {
    try {
      const conv = await getMemberConversation(id, user._id); // must be a member of the target chat
      await createMessage({ conversation: conv, senderId: user._id, type: msg.type, text: msg.text, media: msg.media?.url ? msg.media.toObject() : null, forwarded: true });
      sent += 1;
    } catch {}
  }
  if (!sent) throw new ApiError(400, 'Message could not be forwarded');
  return json({ forwarded: sent });
});

export const dynamic = 'force-dynamic';
