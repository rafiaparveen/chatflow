import mongoose from 'mongoose';
import Status from '@/models/Status';
import { route, json, ApiError } from '@/lib/api';

export const DELETE = route(async (req, { user, params }) => {
  if (!mongoose.isValidObjectId(params.id)) throw new ApiError(404, 'Status not found');
  const res = await Status.deleteOne({ _id: params.id, user: user._id }); // owner only
  if (!res.deletedCount) throw new ApiError(404, 'Status not found');
  return json({ ok: true });
});

export const dynamic = 'force-dynamic';
