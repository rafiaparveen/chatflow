import mongoose from 'mongoose';
import { z } from 'zod';
import Message from '@/models/Message';
import { route, json, parseBody, ApiError } from '@/lib/api';
import { getMemberConversation, createMessage } from '@/lib/chat';
import { messagePopulate, serializeMessage } from '@/lib/serializers';

// paginated history: ?before=<messageId>&limit=30  (returns oldest -> newest)
export const GET = route(async (req, { user, params }) => {
  const conv = await getMemberConversation(params.id, user._id);
  const sp = new URL(req.url).searchParams;
  const limit = Math.min(Math.max(Number(sp.get('limit')) || 30, 1), 100);
  const q = { conversation: conv._id, deletedFor: { $ne: user._id } };
  const before = sp.get('before');
  if (before && mongoose.isValidObjectId(before)) {
    const ref = await Message.findById(before).select('createdAt');
    if (ref) q.createdAt = { $lt: ref.createdAt };
  }
  const docs = await Message.find(q).sort({ createdAt: -1 }).limit(limit + 1).populate(messagePopulate);
  const hasMore = docs.length > limit;
  if (hasMore) docs.pop();
  docs.reverse();
  return json({ messages: docs.map((m) => serializeMessage(m, user._id)), hasMore });
});

const schema = z
  .object({
    type: z.enum(['text', 'image', 'video', 'audio', 'voice', 'document']).default('text'),
    text: z.string().max(5000, 'Message is too long').default(''),
    media: z
      .object({
        url: z.string().min(1).max(600),
        name: z.string().max(200).optional(),
        size: z.number().optional(),
        mimeType: z.string().max(150).optional(),
        duration: z.number().optional(),
      })
      .nullable()
      .optional(),
    replyTo: z.string().optional(),
    clientId: z.string().max(80).optional(),
  })
  .refine((b) => (b.type === 'text' ? b.text.trim().length > 0 : !!b.media?.url), { message: 'Message cannot be empty' });

export const POST = route(async (req, { user, params }) => {
  const body = await parseBody(req, schema);
  const conv = await getMemberConversation(params.id, user._id);
  let replyTo = null;
  if (body.replyTo) {
    if (!mongoose.isValidObjectId(body.replyTo) || !(await Message.exists({ _id: body.replyTo, conversation: conv._id })))
      throw new ApiError(400, 'Message to reply to was not found');
    replyTo = body.replyTo;
  }
  const message = await createMessage({
    conversation: conv,
    senderId: user._id,
    type: body.type,
    text: body.text.trim(),
    media: body.type === 'text' ? null : body.media,
    replyTo,
    clientId: body.clientId || null,
  });
  return json({ message }, 201);
});

export const dynamic = 'force-dynamic';
