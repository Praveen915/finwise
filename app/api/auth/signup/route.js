/**
 * POST /api/auth/signup
 * Create a new user account.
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
    const { name, email, password } = body;

    // ── Input validation ──────────────────────────────────────
    if (!name || !email || !password) {
      return apiError('Name, email, and password are required');
    }
    if (name.trim().length < 2) {
      return apiError('Name must be at least 2 characters');
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return apiError('Please enter a valid email address');
    }
    if (password.length < 6) {
      return apiError('Password must be at least 6 characters');
    }

    // ── Duplicate email check ────────────────────────────────
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return apiError('An account with this email already exists', 409);
    }

    // ── Create user (password hashed by pre-save hook) ────────
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
    });

    // ── Sign JWT ──────────────────────────────────────────────
    const token = await signToken({
      userId: user._id.toString(),
      email:  user.email,
    });

    // ── Set httpOnly cookie ───────────────────────────────────
    const response = NextResponse.json(
      {
        success: true,
        user: {
          id:    user._id,
          name:  user.name,
          email: user.email,
          currency: user.currency,
          currencySymbol: user.currencySymbol,
        },
      },
      { status: 201 }
    );

    setTokenCookie(response, token);
    return response;

  } catch (err) {
    console.error('[POST /api/auth/signup]', err);

    // Mongoose duplicate key error
    if (err.code === 11000) {
      return apiError('An account with this email already exists', 409);
    }

    // Mongoose validation errors
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return apiError(messages.join('. '));
    }

    return apiError('Server error. Please try again.', 500);
  }
}
