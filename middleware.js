/**
 * middleware.js (root level — Next.js Edge Middleware)
 *
 * Protects all /dashboard/** routes by verifying the JWT cookie.
 * Runs on the Edge Runtime — cannot use Node.js APIs.
 * Uses `jose` (edge-compatible JWT library).
 */

import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const PUBLIC_PATHS = [
  '/',
  '/login',
  '/signup',
  '/api/auth/login',
  '/api/auth/signup',
];

const PROTECTED_PREFIXES = ['/dashboard', '/transactions', '/analytics', '/advisor', '/predictions', '/investments', '/goals'];

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // Always allow public paths and static assets
  if (
    PUBLIC_PATHS.includes(pathname) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/public')
  ) {
    return NextResponse.next();
  }

  // Allow all /api/ routes to handle their own auth validation
  // except we still check protected API routes
  const isProtectedPage = PROTECTED_PREFIXES.some((p) =>
    pathname.startsWith(p)
  );

  if (!isProtectedPage) {
    return NextResponse.next();
  }

  // Check for JWT cookie
  const token = request.cookies.get('finwise_token')?.value;

  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    await jwtVerify(token, secret);
    return NextResponse.next();
  } catch {
    // Token is invalid or expired — clear cookie and redirect to login
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.set('finwise_token', '', { maxAge: 0, path: '/' });
    return response;
  }
}

export const config = {
  matcher: [
    /*
     * Match all paths EXCEPT:
     * - _next/static (static files)
     * - _next/image  (image optimization)
     * - favicon.ico
     * - files with extensions (.png, .jpg, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\..*$).*)',
  ],
};
