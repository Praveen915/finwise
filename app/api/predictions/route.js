/**
 * GET /api/predictions
 * Forecasts next 3 months of expenses using simple linear regression
 * over the user's last 6 months of data — computed purely on the server.
 */

import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Transaction from '@/models/Transaction';
import { getAuthUser } from '@/lib/auth';
import { apiError, apiSuccess } from '@/lib/utils';

export async function GET(request) {
  try {
    const authUser = await getAuthUser(request);
    await connectDB();

    const userId = authUser.userId;
    const now    = new Date();

    // Pull last 6 months of totals
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const monthlyAgg = await Transaction.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(userId),
          date: { $gte: sixMonthsAgo },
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
    ]);

    // Build ordered 6-element arrays
    const historicalExpenses = [];
    const historicalIncome   = [];
    const labels             = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      labels.push(d.toLocaleString('default', { month: 'short', year: '2-digit' }));

      const expEntry = monthlyAgg.find(r => r._id.year === y && r._id.month === m && r._id.type === 'expense');
      const incEntry = monthlyAgg.find(r => r._id.year === y && r._id.month === m && r._id.type === 'income');
      historicalExpenses.push(expEntry?.total || 0);
      historicalIncome.push(incEntry?.total   || 0);
    }

    // ── Linear regression helper ──────────────────────────────
    function linearRegression(values) {
      const n     = values.length;
      const xMean = (n - 1) / 2;
      const yMean = values.reduce((a, b) => a + b, 0) / n;
      let num = 0, den = 0;
      values.forEach((y, x) => {
        num += (x - xMean) * (y - yMean);
        den += (x - xMean) ** 2;
      });
      const slope     = den !== 0 ? num / den : 0;
      const intercept = yMean - slope * xMean;
      return { slope, intercept };
    }

    function predict(regression, x) {
      return Math.max(0, Math.round(regression.intercept + regression.slope * x));
    }

    const expReg = linearRegression(historicalExpenses);
    const incReg = linearRegression(historicalIncome);

    // Predict next 3 months
    const n = historicalExpenses.length;
    const forecastLabels    = [];
    const forecastExpenses  = [];
    const forecastIncome    = [];

    for (let i = 1; i <= 3; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      forecastLabels.push(d.toLocaleString('default', { month: 'short', year: '2-digit' }) + '*');
      forecastExpenses.push(predict(expReg, n + i - 1));
      forecastIncome.push(predict(incReg, n + i - 1));
    }

    // Combine historical + forecast for the trend chart
    const fullLabels   = [...labels, ...forecastLabels];
    const fullExpenses = [...historicalExpenses.map(Math.round), ...forecastExpenses];
    const fullIncome   = [...historicalIncome.map(Math.round), ...forecastIncome];

    // Per-category forecast for next month
    const catAgg = await Transaction.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(userId),
          type: 'expense',
          date: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year:     { $year: '$date' },
            month:    { $month: '$date' },
            category: '$category',
          },
          total: { $sum: '$amount' },
        },
      },
    ]);

    // Get unique categories
    const categories = [...new Set(catAgg.map(r => r._id.category))];
    const categoryForecasts = categories.map(cat => {
      const monthlyTotals = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const entry = catAgg.find(r =>
          r._id.year === d.getFullYear() &&
          r._id.month === d.getMonth() + 1 &&
          r._id.category === cat
        );
        monthlyTotals.push(entry?.total || 0);
      }
      const reg = linearRegression(monthlyTotals);
      return {
        category: cat,
        predicted: predict(reg, n), // next month prediction
      };
    }).filter(c => c.predicted > 0).sort((a, b) => b.predicted - a.predicted);

    return apiSuccess({
      historical: {
        labels,
        expenses: historicalExpenses.map(Math.round),
        income:   historicalIncome.map(Math.round),
      },
      forecast: {
        labels: forecastLabels,
        expenses: forecastExpenses,
        income:   forecastIncome,
      },
      chart: {
        labels:   fullLabels,
        expenses: fullExpenses,
        income:   fullIncome,
      },
      summary: {
        lastMonthExpenses:    Math.round(historicalExpenses[n - 1]),
        nextMonthPrediction:  forecastExpenses[0],
        nextMonthIncome:      forecastIncome[0],
        trend:                expReg.slope > 50 ? 'increasing' : expReg.slope < -50 ? 'decreasing' : 'stable',
        percentageChange:     historicalExpenses[n - 1] > 0
          ? Math.round(((forecastExpenses[0] - historicalExpenses[n - 1]) / historicalExpenses[n - 1]) * 100)
          : 0,
      },
      categoryForecasts,
    });

  } catch (err) {
    console.error('[GET /api/predictions]', err);
    if (err.message === 'No authentication token') return apiError('Unauthorized', 401);
    return apiError('Failed to compute predictions', 500);
  }
}
