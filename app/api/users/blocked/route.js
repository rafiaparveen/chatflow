import User from '@/models/User';
import { route, json } from '@/lib/api';
import { publicUser } from '@/lib/serializers';

export const GET = route(async (req, { user }) => {
  const me = await User.findById(user._id).populate('blocked', 'name avatar about privacy isOnline lastSeen');
  return json({ users: me.blocked.map((u) => publicUser(u, user._id)) });
});

export const dynamic = 'force-dynamic';
