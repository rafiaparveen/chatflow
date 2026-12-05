import { z } from 'zod';
import User from '@/models/User';
import Contact from '@/models/Contact';
import Status from '@/models/Status';
import { route, json, parseBody } from '@/lib/api';
import { publicUser, lite } from '@/lib/serializers';

const sid = String;

function serialize(s, meId) {
  const own = sid(s.user._id) === sid(meId);
  const viewers = (s.viewers || []).filter((v) => v.user);
  return {
    _id: sid(s._id), type: s.type, text: s.text, background: s.background, media: s.media?.url ? s.media : null,
    caption: s.caption, privacy: s.privacy, createdAt: s.createdAt, expiresAt: s.expiresAt,
    viewed: own || viewers.some((v) => sid(v.user._id) === sid(meId)),
    viewCount: viewers.length,
    viewers: own ? viewers.map((v) => ({ user: lite(v.user), at: v.at })) : undefined,
  };
}

// status feed grouped by user (own first). Privacy and blocking are enforced here.
export const GET = route(async (req, { user }) => {
  const me = await User.findById(user._id).select('blocked');
  const blockedMe = await User.find({ blocked: user._id }).distinct('_id');
  const hide = [...me.blocked, ...blockedMe];
  const owners = await Contact.find({ contact: user._id }).distinct('owner'); // users who have me as a contact
  const docs = await Status.find({
    expiresAt: { $gt: new Date() },
    $or: [
      { user: user._id },
      { privacy: 'everyone', user: { $nin: hide } },
      { privacy: 'contacts', user: { $in: owners, $nin: hide } },
    ],
  })
    .sort({ createdAt: 1 })
    .populate('user', 'name avatar about isOnline lastSeen privacy')
    .populate('viewers.user', 'name avatar');

  const map = new Map();
  for (const s of docs) {
    if (!s.user) continue;
    const key = sid(s.user._id);
    if (!map.has(key)) map.set(key, { user: publicUser(s.user, user._id), statuses: [] });
    map.get(key).statuses.push(serialize(s, user._id));
  }
  const groups = [...map.values()].map((g) => ({
    ...g,
    hasUnviewed: g.statuses.some((s) => !s.viewed),
    latest: g.statuses[g.statuses.length - 1].createdAt,
  }));
  const mine = groups.find((g) => g.user._id === sid(user._id)) || null;
  const others = groups
    .filter((g) => g.user._id !== sid(user._id))
    .sort((a, b) => Number(b.hasUnviewed) - Number(a.hasUnviewed) || new Date(b.latest) - new Date(a.latest));
  return json({ mine, others });
});

const schema = z
  .object({
    type: z.enum(['text', 'image', 'video']),
    text: z.string().trim().max(700).optional().default(''),
    background: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().default('#00A884'),
    media: z.object({ url: z.string().min(1).max(600), mimeType: z.string().max(150).optional() }).optional(),
    caption: z.string().trim().max(300).optional().default(''),
    privacy: z.enum(['everyone', 'contacts', 'nobody']).optional(),
  })
  .refine((b) => (b.type === 'text' ? b.text.length > 0 : !!b.media?.url), { message: 'Status cannot be empty' });

export const POST = route(async (req, { user }) => {
  const b = await parseBody(req, schema);
  const status = await Status.create({
    user: user._id,
    type: b.type,
    text: b.type === 'text' ? b.text : '',
    background: b.background,
    media: b.type === 'text' ? undefined : b.media,
    caption: b.caption,
    privacy: b.privacy || user.privacy?.statusDefault || 'contacts',
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // auto-deleted by MongoDB TTL index after 24h
  });
  return json({ id: String(status._id) }, 201);
});

export const dynamic = 'force-dynamic';
