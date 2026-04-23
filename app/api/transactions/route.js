/**
 * /api/transactions
 *
 * GET  — List transactions (with optional filters & pagination)
 * POST — Create a new transaction
 */

import connectDB from '@/lib/db';
import Transaction from '@/models/Transaction';
import { getAuthUser } from '@/lib/auth';
import { apiError, apiSuccess } from '@/lib/utils';

// ──────────────────────────────────────────────────────────────
// GET /api/transactions
// Query params:
//   ?type=income|expense
//   ?category=food
//   ?startDate=2024-01-01
//   ?endDate=2024-12-31
//   ?search=starbucks
//   ?page=1&limit=50
// ──────────────────────────────────────────────────────────────
export async function GET(request) {
  try {
    const authUser = await getAuthUser(request);
    await connectDB();

    const { searchParams } = new URL(request.url);
    const type       = searchParams.get('type');
    const category   = searchParams.get('category');
    const startDate  = searchParams.get('startDate');
    const endDate    = searchParams.get('endDate');
    const search     = searchParams.get('search');
    const page       = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit      = Math.min(200, parseInt(searchParams.get('limit') || '100', 10));

    // Build Mongoose filter
    const filter = { user: authUser.userId };

    if (type && ['income', 'expense'].includes(type)) {
      filter.type = type;
    }
    if (category) {
      filter.category = category;
    }
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate)   filter.date.$lte = new Date(endDate + 'T23:59:59.999Z');
    }
    if (search) {
      // Case-insensitive text search on description
      filter.description = { $regex: search, $options: 'i' };
    }

    const skip = (page - 1) * limit;
    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Transaction.countDocuments(filter),
    ]);

    return apiSuccess({
      transactions,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('[GET /api/transactions]', err);
    if (err.message === 'No authentication token') return apiError('Unauthorized', 401);
    return apiError('Failed to fetch transactions', 500);
  }
}

// ──────────────────────────────────────────────────────────────
// POST /api/transactions
// Body: { type, amount, category, description, date, notes? }
// ──────────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const authUser = await getAuthUser(request);
    await connectDB();

    const body = await request.json();
    const { type, amount, category, description, date, notes } = body;

    // Validate
    if (!type || !amount || !category || !description || !date) {
      return apiError('type, amount, category, description, and date are required');
    }
    if (!['income', 'expense'].includes(type)) {
      return apiError('type must be "income" or "expense"');
    }
    if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return apiError('amount must be a positive number');
    }
    if (!Date.parse(date)) {
      return apiError('Invalid date format');
    }

    const transaction = await Transaction.create({
      user:        authUser.userId,
      type,
      amount:      parseFloat(amount),
      category,
      description: description.trim(),
      date:        new Date(date),
      notes:       notes?.trim() || undefined,
    });

    return apiSuccess({ transaction }, 201);
  } catch (err) {
    console.error('[POST /api/transactions]', err);
    if (err.message === 'No authentication token') return apiError('Unauthorized', 401);
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return apiError(messages.join('. '));
    }
    return apiError('Failed to create transaction', 500);
  }
}
