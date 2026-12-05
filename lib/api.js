import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import connectDB from './db';
import { getAuthUser, clearAuthCookie } from './auth';
import { ApiError } from './errors';

export { ApiError };
export const json = (data, status = 200) => NextResponse.json(data, { status });
export const parseBody = async (req, schema) => schema.parse(await req.json().catch(() => ({})));

// very small in-memory rate limiter (per IP + key)
const hits = globalThis.__hits || (globalThis.__hits = new Map());
export function rateLimit(req, key, max = 10, windowMs = 15 * 60 * 1000) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const k = `${key}:${ip}`;
  const now = Date.now();
  const rec = hits.get(k);
  if (!rec || rec.reset < now) return void hits.set(k, { count: 1, reset: now + windowMs });
  rec.count += 1;
  if (rec.count > max) throw new ApiError(429, 'Too many attempts. Please try again later.');
}

/** Wraps a route handler: DB connection, auth check, validation + error handling. */
export function route(fn, { auth = true } = {}) {
  return async (req, ctx) => {
    try {
      await connectDB();
      let user = null;
      if (auth) {
        user = await getAuthUser(req);
        if (!user) {
          const res = json({ error: 'Unauthorized' }, 401);
          clearAuthCookie(res);
          return res;
        }
      }
      const params = ctx?.params ? await ctx.params : {};
      return await fn(req, { user, params });
    } catch (e) {
      if (e instanceof ApiError) return json({ error: e.message }, e.status);
      if (e instanceof ZodError) return json({ error: e.issues[0]?.message || 'Invalid request' }, 400);
      if (e?.name === 'CastError') return json({ error: 'Invalid id' }, 400);
      if (e?.code === 11000) return json({ error: 'Already exists' }, 409);
      console.error('[API ERROR]', e);
      if (e?.message?.includes('MONGODB_URI is not set')) return json({ error: 'MONGODB_URI is missing on the server' }, 500);
      if (e?.message?.includes('JWT_SECRET is not set')) return json({ error: 'JWT_SECRET is missing on the server' }, 500);
      if (e?.name === 'MongoParseError' || e?.name === 'MongooseServerSelectionError') return json({ error: 'MongoDB connection failed' }, 500);
      return json({ error: 'Server error' }, 500);
    }
  };
}
