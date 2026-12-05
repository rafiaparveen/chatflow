import Notification from '@/models/Notification';
import { route, json } from '@/lib/api';

export const GET = route(async (req, { user }) => {
  const [items, unread] = await Promise.all([
    Notification.find({ user: user._id }).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ user: user._id, read: false }),
  ]);
  return json({
    unread,
    notifications: items.map((n) => ({
      _id: String(n._id), type: n.type, title: n.title, body: n.body,
      conversation: n.conversation ? String(n.conversation) : null, read: n.read, createdAt: n.createdAt,
    })),
  });
});

// mark all as read
export const PATCH = route(async (req, { user }) => {
  await Notification.updateMany({ user: user._id, read: false }, { read: true });
  return json({ ok: true });
});

export const DELETE = route(async (req, { user }) => {
  await Notification.deleteMany({ user: user._id });
  return json({ ok: true });
});

export const dynamic = 'force-dynamic';
