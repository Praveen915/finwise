/**
 * /api/transactions/[id]
 *
 * GET    — Get single transaction
 * PUT    — Update transaction
 * DELETE — Delete transaction
 */

import connectDB from '@/lib/db';
import Transaction from '@/models/Transaction';
import { getAuthUser } from '@/lib/auth';
import { apiError, apiSuccess } from '@/lib/utils';

// ── Shared ownership check helper ─────────────────────────────
async function getOwnedTransaction(id, userId) {
  const tx = await Transaction.findById(id);
  if (!tx) return null;
  if (tx.user.toString() !== userId) return null; // not owner
  return tx;
}

// ── GET /api/transactions/:id ──────────────────────────────────
export async function GET(request, { params }) {
  try {
    const authUser = await getAuthUser(request);
    await connectDB();

    const tx = await getOwnedTransaction(params.id, authUser.userId);
    if (!tx) return apiError('Transaction not found', 404);

    return apiSuccess({ transaction: tx });
  } catch (err) {
    if (err.message === 'No authentication token') return apiError('Unauthorized', 401);
    return apiError('Failed to fetch transaction', 500);
  }
}

// ── PUT /api/transactions/:id ──────────────────────────────────
export async function PUT(request, { params }) {
  try {
    const authUser = await getAuthUser(request);
    await connectDB();

    const tx = await getOwnedTransaction(params.id, authUser.userId);
    if (!tx) return apiError('Transaction not found', 404);

    const body = await request.json();
    const { type, amount, category, description, date, notes } = body;

    // Apply updates only for provided fields
    if (type)        tx.type        = type;
    if (amount)      tx.amount      = parseFloat(amount);
    if (category)    tx.category    = category;
    if (description) tx.description = description.trim();
    if (date)        tx.date        = new Date(date);
    if (notes !== undefined) tx.notes = notes?.trim() || undefined;

    await tx.save(); // runs validators

    return apiSuccess({ transaction: tx });
  } catch (err) {
    console.error('[PUT /api/transactions/:id]', err);
    if (err.message === 'No authentication token') return apiError('Unauthorized', 401);
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return apiError(messages.join('. '));
    }
    return apiError('Failed to update transaction', 500);
  }
}

// ── DELETE /api/transactions/:id ───────────────────────────────
export async function DELETE(request, { params }) {
  try {
    const authUser = await getAuthUser(request);
    await connectDB();

    const tx = await getOwnedTransaction(params.id, authUser.userId);
    if (!tx) return apiError('Transaction not found', 404);

    await tx.deleteOne();
    return apiSuccess({ message: 'Transaction deleted' });
  } catch (err) {
    if (err.message === 'No authentication token') return apiError('Unauthorized', 401);
    return apiError('Failed to delete transaction', 500);
  }
}
