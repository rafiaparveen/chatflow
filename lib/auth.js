import jwt from 'jsonwebtoken';
import User from '@/models/User';

export const COOKIE = 'chatflow_token';

function secret() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  return process.env.JWT_SECRET;
}

export const signToken = (id) => jwt.sign({ id: String(id) }, secret(), { expiresIn: '7d' });

export function setAuthCookie(res, token) {
  res.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && (process.env.APP_URL || '').startsWith('https'),
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
}

export function clearAuthCookie(res) {
  res.cookies.set(COOKIE, '', { path: '/', maxAge: 0 });
}

export async function getAuthUser(req) {
  const token = req.cookies.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { id } = jwt.verify(token, secret());
    return await User.findById(id);
  } catch {
    return null;
  }
}
