/**
 * lib/auth.js
 * JWT utilities using the `jose` library.
 * jose works in both Node.js and the Next.js Edge runtime,
 * which is required for middleware.js.
 */

import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET;
const COOKIE_NAME = 'finwise_token';
const TOKEN_EXPIRY = '7d'; // 7 days

if (!JWT_SECRET) {
  throw new Error('Please define JWT_SECRET in your environment variables');
}

// Encode the secret as a Uint8Array (required by jose)
function getSecret() {
  return new TextEncoder().encode(JWT_SECRET);
}

/**
 * Sign a JWT token with a user payload.
 * @param {Object} payload - e.g. { userId, email }
 * @returns {string} signed JWT string
 */
export async function signToken(payload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(getSecret());
}

/**
 * Verify and decode a JWT token.
 * @param {string} token
 * @returns {Object} decoded payload
 * @throws if invalid or expired
 */
export async function verifyToken(token) {
  const { payload } = await jwtVerify(token, getSecret());
  return payload;
}

/**
 * Set the JWT as an httpOnly cookie on the response.
 * @param {Response} response - Next.js Response object (from NextResponse)
 * @param {string} token - signed JWT
 */
export function setTokenCookie(response, token) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days in seconds
    path: '/',
  });
}

/**
 * Delete the auth cookie (logout).
 * @param {Response} response
 */
export function clearTokenCookie(response) {
  response.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  });
}

/**
 * Get and verify the JWT from the incoming request's cookies.
 * Used inside API route handlers.
 * @param {Request} request
 * @returns {Object} decoded payload with userId
 * @throws {Error} if no token or invalid
 */
export async function getAuthUser(request) {
  const cookieHeader = request.headers.get('cookie') || '';
  const token = parseCookieValue(cookieHeader, COOKIE_NAME);

  if (!token) {
    throw new Error('No authentication token');
  }

  const payload = await verifyToken(token);
  return payload; // { userId, email, iat, exp }
}

/**
 * Parse a specific cookie value from a raw Cookie header string.
 */
function parseCookieValue(cookieHeader, name) {
  const match = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : null;
}

export { COOKIE_NAME };
