import User from '@/models/User';
import Contact from '@/models/Contact';
import { route, json } from '@/lib/api';
import { publicUser } from '@/lib/serializers';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const GET = route(async (req, { user }) => {
  const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 50);
  const blockedMe = (await User.find({ blocked: user._id }).select('_id')).map((u) => u._id);
  let users;
  if (!q) {
    const contacts = await Contact.find({ owner: user._id }).populate('contact', 'name avatar about isOnline lastSeen privacy').limit(50);
    users = contacts.map((c) => c.contact).filter((u) => u && !blockedMe.some((b) => String(b) === String(u._id)));
  } else {
    const re = new RegExp(esc(q), 'i');
    users = await User.find({ _id: { $ne: user._id, $nin: blockedMe }, $or: [{ name: re }, { email: re }] })
      .select('name avatar about isOnline lastSeen privacy')
      .limit(20);
  }
  return json({ users: users.map((u) => publicUser(u, user._id)) });
});

export const dynamic = 'force-dynamic';
