/**
 * POST /api/auth/login
 * Authenticate user with email + password.
 */

import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { signToken, setTokenCookie } from '@/lib/auth';
import { apiError } from '@/lib/utils';

export async function POST(request) {
  try {
    await connectDB();

    const body = await request.json();
    const { email, password } = body;

    // ── Validate inputs ───────────────────────────────────────
    if (!email || !password) {
      return apiError('Email and password are required');
    }

    // ── Find user — explicitly select password field ──────────
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      // Use same message for both missing email and wrong password (prevent enumeration)
      return apiError('Invalid email or password', 401);
    }

    // ── Verify password ───────────────────────────────────────
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return apiError('Invalid email or password', 401);
    }

    // ── Sign JWT ──────────────────────────────────────────────
    const token = await signToken({
      userId: user._id.toString(),
      email:  user.email,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id:    user._id,
        name:  user.name,
        email: user.email,
        currency: user.currency,
        currencySymbol: user.currencySymbol,
      },
    });

    setTokenCookie(response, token);
    return response;

  } catch (err) {
    console.error('[POST /api/auth/login]', err);
    return apiError('Server error. Please try again.', 500);
  }
}
