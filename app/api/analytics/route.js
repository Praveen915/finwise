/**
 * GET /api/analytics
 * Returns computed analytics from MongoDB aggregation pipelines.
 * All calculations are done server-side — no client-side math.
 *
 * Response shape:
 * {
 *   monthlyTrend: [ { month, income, expenses, savings } × 12 ],
 *   categoryBreakdown: [ { category, total, percentage } ],
 *   currentMonth: { income, expenses, savings, savingsRate },
 *   previousMonth: { income, expenses, savings },
 *   topExpenseCategory: { category, total },
 *   insights: string[]
 * }
 */

import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Transaction from '@/models/Transaction';
import { getAuthUser } from '@/lib/auth';
import { apiError, apiSuccess } from '@/lib/utils';
import { CATEGORY_META } from '@/models/Transaction';

export async function GET(request) {
  try {
    const authUser = await getAuthUser(request);
    await connectDB();

    const userId = authUser.userId;
    const now    = new Date();

    // ── Monthly trend for last 12 months ──────────────────────
    const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);

    const monthlyRaw = await Transaction.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(userId),
          date: { $gte: twelveMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year:  { $year: '$date' },
            month: { $month: '$date' },
            type:  '$type',
          },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Build a complete 12-month array (fill gaps with 0)
    const monthlyTrend = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;

      const incomeEntry  = monthlyRaw.find(r => r._id.year === y && r._id.month === m && r._id.type === 'income');
      const expenseEntry = monthlyRaw.find(r => r._id.year === y && r._id.month === m && r._id.type === 'expense');

      const income   = incomeEntry?.total  || 0;
      const expenses = expenseEntry?.total || 0;

      monthlyTrend.push({
        month:    d.toLocaleString('default', { month: 'short', year: '2-digit' }),
        income:   Math.round(income),
        expenses: Math.round(expenses),
        savings:  Math.round(income - expenses),
      });
    }

    // ── Current month summary ─────────────────────────────────
    const startOfCurrMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfCurrMonth   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const currMonthAgg = await Transaction.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(userId),
          date: { $gte: startOfCurrMonth, $lte: endOfCurrMonth },
        },
      },
      {
        $group: {
          _id:   '$type',
          total: { $sum: '$amount' },
        },
      },
    ]);

    const currIncome   = currMonthAgg.find(r => r._id === 'income')?.total  || 0;
    const currExpenses = currMonthAgg.find(r => r._id === 'expense')?.total || 0;
    const currSavings  = currIncome - currExpenses;

    // ── Previous month summary ────────────────────────────────
    const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfPrevMonth   = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    const prevMonthAgg = await Transaction.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(userId),
          date: { $gte: startOfPrevMonth, $lte: endOfPrevMonth },
        },
      },
      {
        $group: {
          _id:   '$type',
          total: { $sum: '$amount' },
        },
      },
    ]);

    const prevIncome   = prevMonthAgg.find(r => r._id === 'income')?.total  || 0;
    const prevExpenses = prevMonthAgg.find(r => r._id === 'expense')?.total || 0;

    // ── Category breakdown (current month expenses) ───────────
    const catAgg = await Transaction.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(userId),
          type: 'expense',
          date: { $gte: startOfCurrMonth, $lte: endOfCurrMonth },
        },
      },
      {
        $group: {
          _id:   '$category',
          total: { $sum: '$amount' },
        },
      },
      { $sort: { total: -1 } },
    ]);

    const catTotal = catAgg.reduce((s, r) => s + r.total, 0) || 1;
    const categoryBreakdown = catAgg.map(r => ({
      category:   r._id,
      label:      CATEGORY_META[r._id]?.label  || r._id,
      icon:       CATEGORY_META[r._id]?.icon   || '📦',
      color:      CATEGORY_META[r._id]?.color  || '#94A3B8',
      total:      Math.round(r.total),
      percentage: Math.round((r.total / catTotal) * 100),
    }));

    // ── AI-style insights (rule-based, fast) ──────────────────
    const insights = [];
    const savingsRate = currIncome > 0 ? Math.round((currSavings / currIncome) * 100) : 0;

    if (currExpenses > currIncome && currIncome > 0)
      insights.push({ type: 'danger', title: 'Overspending Alert', text: `You're spending $${Math.round(currExpenses - currIncome)} more than you earn this month.` });

    if (savingsRate >= 20)
      insights.push({ type: 'success', title: 'Strong Savings Rate', text: `You're saving ${savingsRate}% of your income — excellent! Experts recommend 20%+.` });
    else if (savingsRate > 0 && savingsRate < 10)
      insights.push({ type: 'warning', title: 'Low Savings Rate', text: `Only ${savingsRate}% saved this month. Try to cut 1-2 expense categories.` });

    if (prevExpenses > 0) {
      const expDiff = Math.round(((currExpenses - prevExpenses) / prevExpenses) * 100);
      if (expDiff > 20)
        insights.push({ type: 'warning', title: 'Expenses Increased', text: `Your expenses are up ${expDiff}% vs last month.` });
      else if (expDiff < -10)
        insights.push({ type: 'success', title: 'Expenses Down', text: `Great — expenses dropped ${Math.abs(expDiff)}% compared to last month!` });
    }

    const topCat = categoryBreakdown[0];
    if (topCat && topCat.percentage > 40)
      insights.push({ type: 'info', title: `High ${topCat.label} Spend`, text: `${topCat.label} accounts for ${topCat.percentage}% of expenses this month ($${topCat.total}).` });

    return apiSuccess({
      monthlyTrend,
      categoryBreakdown,
      currentMonth: {
        income:      Math.round(currIncome),
        expenses:    Math.round(currExpenses),
        savings:     Math.round(currSavings),
        savingsRate,
      },
      previousMonth: {
        income:   Math.round(prevIncome),
        expenses: Math.round(prevExpenses),
        savings:  Math.round(prevIncome - prevExpenses),
      },
      topExpenseCategory: topCat || null,
      insights,
    });

  } catch (err) {
    console.error('[GET /api/analytics]', err);
    if (err.message === 'No authentication token') return apiError('Unauthorized', 401);
    return apiError('Failed to compute analytics', 500);
  }
}
