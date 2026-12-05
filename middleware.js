import { NextResponse } from 'next/server';

const PUBLIC = ['/login', '/register', '/forgot-password', '/reset-password'];

// Light check: no cookie => login page. The real JWT verification happens in /api/auth/me and every API route.
export function middleware(req) {
  const { pathname } = req.nextUrl;
  const isPublic = PUBLIC.some((p) => pathname === p || pathname.startsWith(p + '/'));
  if (!req.cookies.has('chatflow_token') && !isPublic) return NextResponse.redirect(new URL('/login', req.url));
  return NextResponse.next();
}

export const config = { matcher: ['/((?!api|_next|socket.io|favicon.ico|.*\\..*).*)'] };
