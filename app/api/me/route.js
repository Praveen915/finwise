/**
 * GET /api/me
 * Return the currently authenticated user's profile.
 * Also used by the frontend AuthContext to restore sessions on reload.
 */

import connectDB from '@/lib/db';
import User from '@/models/User';
import { getAuthUser } from '@/lib/auth';
import { apiError, apiSuccess } from '@/lib/utils';

export async function GET(request) {
  try {
    const authUser = await getAuthUser(request);
    await connectDB();

    const user = await User.findById(authUser.userId);
    if (!user) {
      return apiError('User not found', 404);
    }

    return apiSuccess({
      user: {
        id:             user._id,
        name:           user.name,
        email:          user.email,
        currency:       user.currency,
        currencySymbol: user.currencySymbol,
        createdAt:      user.createdAt,
      },
    });
  } catch {
    return apiError('Unauthorized', 401);
  }
}

/**
 * PATCH /api/me
 * Update name or currency preference.
 */
export async function PATCH(request) {
  try {
    const authUser = await getAuthUser(request);
    await connectDB();

    const body = await request.json();
    const { name, currency, currencySymbol } = body;

    const updateFields = {};
    if (name?.trim()) updateFields.name = name.trim();
    if (currency) updateFields.currency = currency;
    if (currencySymbol) updateFields.currencySymbol = currencySymbol;

    const user = await User.findByIdAndUpdate(
      authUser.userId,
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    return apiSuccess({
      user: {
        id:             user._id,
        name:           user.name,
        email:          user.email,
        currency:       user.currency,
        currencySymbol: user.currencySymbol,
      },
    });
  } catch (err) {
    console.error('[PATCH /api/me]', err);
    return apiError(err.message || 'Failed to update profile', 400);
  }
}
