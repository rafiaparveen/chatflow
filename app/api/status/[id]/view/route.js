import mongoose from 'mongoose';
import User from '@/models/User';
import Contact from '@/models/Contact';
import Status from '@/models/Status';
import { route, json, ApiError } from '@/lib/api';
import { emitToUsers } from '@/lib/socket';
import { lite } from '@/lib/serializers';

export const POST = route(async (req, { user, params }) => {
  if (!mongoose.isValidObjectId(params.id)) throw new ApiError(404, 'Status not found');
  const s = await Status.findOne({ _id: params.id, expiresAt: { $gt: new Date() } });
  if (!s) throw new ApiError(404, 'Status not found');
  if (String(s.user) === String(user._id)) return json({ ok: true });

  // privacy re-check on the server
  const owner = await User.findById(s.user).select('blocked');
  if (!owner || owner.blocked.some((b) => String(b) === String(user._id))) throw new ApiError(404, 'Status not found');
  if (s.privacy === 'nobody') throw new ApiError(403, 'Not allowed');
  if (s.privacy === 'contacts' && !(await Contact.exists({ owner: s.user, contact: user._id }))) throw new ApiError(403, 'Not allowed');

  const res = await Status.updateOne({ _id: s._id, 'viewers.user': { $ne: user._id } }, { $push: { viewers: { user: user._id, at: new Date() } } });
  if (res.modifiedCount) emitToUsers([s.user], 'status:viewed', { statusId: String(s._id), user: lite(user), at: new Date() });
  return json({ ok: true });
});

export const dynamic = 'force-dynamic';
