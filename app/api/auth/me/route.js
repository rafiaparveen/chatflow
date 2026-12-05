import { z } from 'zod';
import User from '@/models/User';
import { route, json, parseBody } from '@/lib/api';
import { selfUser } from '@/lib/serializers';

export const GET = route(async (req, { user }) => json({ user: selfUser(user) }));

const vis = z.enum(['everyone', 'nobody']);
const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(50).optional(),
  about: z.string().trim().max(140, 'About is too long').optional(),
  avatar: z.string().max(500).optional(),
  theme: z.enum(['dark', 'light']).optional(),
  privacy: z
    .object({ lastSeen: vis, profilePhoto: vis, about: vis, readReceipts: z.boolean(), statusDefault: z.enum(['everyone', 'contacts', 'nobody']) })
    .partial()
    .optional(),
  notifications: z.object({ sound: z.boolean(), desktop: z.boolean(), preview: z.boolean() }).partial().optional(),
});

export const PUT = route(async (req, { user }) => {
  const body = await parseBody(req, schema);
  const set = {};
  for (const k of ['name', 'about', 'avatar', 'theme']) if (body[k] !== undefined) set[k] = body[k];
  for (const g of ['privacy', 'notifications']) for (const [k, v] of Object.entries(body[g] || {})) set[`${g}.${k}`] = v;
  const updated = await User.findByIdAndUpdate(user._id, { $set: set }, { new: true, runValidators: true });
  return json({ user: selfUser(updated) });
});

export const dynamic = 'force-dynamic';
