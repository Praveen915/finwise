/**
 * GET /api/investments
 * Returns rule-based investment suggestions personalised
 * to the user's real savings rate and financial health.
 */

import connectDB from '@/lib/db';
import Transaction from '@/models/Transaction';
import { getAuthUser } from '@/lib/auth';
import { apiError, apiSuccess } from '@/lib/utils';

// Master list of investment products
const INVESTMENT_PRODUCTS = [
  {
    id: 'emergency_fund',
    risk: 'low',
    title: 'Emergency Fund',
    description: 'Build 3–6 months of living expenses in a high-yield savings account. This is your financial safety net — the foundation before any other investment.',
    expectedReturns: '3–5% APY',
    timeHorizon: 'Ongoing',
    minSavingsRate: 0,
    priority: 1,
    tags: ['foundation', 'beginner'],
    steps: [
      'Open a high-yield savings account (online banks offer the best rates)',
      'Set a monthly auto-transfer from your checking account',
      'Target 3 months of expenses first, then build to 6',
    ],
  },
  {
    id: 'fixed_deposits',
    risk: 'low',
    title: 'Fixed Deposits / CDs',
    description: 'Lock money for 1–5 years for guaranteed returns. FDIC insured, predictable income, and perfect for short-term goals like a vacation or down payment.',
    expectedReturns: '5–7% APY',
    timeHorizon: '1–5 years',
    minSavingsRate: 5,
    priority: 2,
    tags: ['guaranteed', 'beginner'],
    steps: [
      'Compare CD rates at bankrate.com or nerdwallet.com',
      'Choose a term that matches your goal timeline',
      'Ladder multiple CDs for flexibility (3-month, 6-month, 1-year)',
    ],
  },
  {
    id: 'government_bonds',
    risk: 'low',
    title: 'Government Bonds (I-Bonds)',
    description: 'US Treasury I-Bonds are inflation-protected and government-backed. Currently offering competitive rates. Maximum $10,000/year per person.',
    expectedReturns: '4–6% (inflation-linked)',
    timeHorizon: '1–30 years',
    minSavingsRate: 5,
    priority: 3,
    tags: ['inflation-protected', 'safe'],
    steps: [
      'Purchase directly at TreasuryDirect.gov (no broker needed)',
      'Start with I-Bonds for inflation protection',
      'Note: 1-year lock-in period, 3-month interest penalty if redeemed before 5 years',
    ],
  },
  {
    id: 'index_funds_sip',
    risk: 'medium',
    title: 'Index Fund SIP (S&P 500)',
    description: 'Invest a fixed amount monthly in a broad market index fund like the S&P 500. Low fees, automatic diversification, and historically the best long-term strategy for most people.',
    expectedReturns: '8–12% avg annually',
    timeHorizon: '5–10+ years',
    minSavingsRate: 10,
    priority: 4,
    tags: ['diversified', 'passive', 'long-term'],
    steps: [
      'Open a brokerage account (Fidelity, Vanguard, or Schwab)',
      'Choose a total market or S&P 500 index fund (VTI, VOO, FXAIX)',
      'Set a monthly automatic investment — consistency beats timing',
    ],
  },
  {
    id: 'roth_ira',
    risk: 'medium',
    title: 'Roth IRA',
    description: 'A Roth IRA lets your investments grow tax-free. You can invest in index funds, ETFs, and stocks inside it. $7,000/year limit (2024). Perfect for long-term wealth building.',
    expectedReturns: 'Tax-free growth',
    timeHorizon: '10–30+ years',
    minSavingsRate: 10,
    priority: 5,
    tags: ['tax-advantaged', 'retirement'],
    steps: [
      'Open a Roth IRA at Fidelity, Vanguard, or Schwab',
      'Invest in index funds or target-date funds inside it',
      'Max out contributions annually if possible',
    ],
  },
  {
    id: 'balanced_mutual_funds',
    risk: 'medium',
    title: 'Balanced Mutual Funds',
    description: 'Professionally managed funds with a mix of stocks and bonds. Good for hands-off investors who want moderate growth with lower volatility than pure equity funds.',
    expectedReturns: '7–10% avg annually',
    timeHorizon: '3–7 years',
    minSavingsRate: 15,
    priority: 6,
    tags: ['managed', 'balanced'],
    steps: [
      'Look for funds with expense ratios under 0.5%',
      'Target-date funds (e.g., "2050 Fund") auto-rebalance as you age',
      'Invest monthly via SIP to average your cost',
    ],
  },
  {
    id: 'reits',
    risk: 'medium',
    title: 'REITs (Real Estate)',
    description: 'Real Estate Investment Trusts let you invest in real estate without buying property. They pay dividends and provide exposure to the real estate market.',
    expectedReturns: '8–12% avg annually',
    timeHorizon: '5+ years',
    minSavingsRate: 20,
    priority: 7,
    tags: ['real-estate', 'dividends'],
    steps: [
      'Buy REIT ETFs like VNQ (Vanguard Real Estate) for diversification',
      'Hold in a tax-advantaged account to defer dividend taxes',
      'Treat as a diversifier — not your core holding',
    ],
  },
  {
    id: 'individual_stocks',
    risk: 'high',
    title: 'Individual Stocks',
    description: 'Buying shares of specific companies. High potential returns but significant volatility. Only invest in companies you understand, and only with money you can afford to lose.',
    expectedReturns: 'Variable (high risk)',
    timeHorizon: '5–10+ years',
    minSavingsRate: 25,
    priority: 8,
    tags: ['high-risk', 'active'],
    steps: [
      'Start with companies in industries you understand',
      'Never put more than 5–10% of portfolio in a single stock',
      'Read annual reports and understand the business model before buying',
    ],
  },
  {
    id: 'crypto',
    risk: 'high',
    title: 'Cryptocurrency',
    description: 'Digital assets with extreme price volatility. Massive gains and losses are both possible. Only allocate 1–5% of your portfolio. Do thorough research — this is speculation, not investing.',
    expectedReturns: 'Highly variable',
    timeHorizon: 'Long-term hold',
    minSavingsRate: 30,
    priority: 9,
    tags: ['speculative', 'high-risk'],
    steps: [
      'Limit to 1–5% of total portfolio maximum',
      'Stick to established assets (BTC, ETH) for lower risk within this category',
      'Use a secure hardware wallet for significant holdings',
    ],
  },
];

export async function GET(request) {
  try {
    const authUser = await getAuthUser(request);
    await connectDB();

    const userId = authUser.userId;
    const now    = new Date();

    // Compute savings rate from last 3 months
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);

    const recentTxs = await Transaction.find({
      user: authUser.userId,
      date: { $gte: threeMonthsAgo },
    }).lean();

    const income   = recentTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = recentTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const savings  = income - expenses;
    const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;

    // Monthly averages
    const monthlyIncome   = Math.round(income / 3);
    const monthlyExpenses = Math.round(expenses / 3);
    const monthlySavings  = Math.round(savings / 3);

    // Filter and annotate products based on savings rate
    const suggestions = INVESTMENT_PRODUCTS
      .filter(p => savingsRate >= p.minSavingsRate)
      .map(p => ({
        ...p,
        recommended: p.minSavingsRate <= savingsRate && p.minSavingsRate >= savingsRate - 10,
        monthlyAmount: p.risk === 'low'
          ? Math.round(monthlySavings * 0.3)
          : p.risk === 'medium'
          ? Math.round(monthlySavings * 0.5)
          : Math.round(monthlySavings * 0.2),
      }));

    // Investor profile
    const profile =
      savingsRate >= 25 ? { label: 'Growth Investor',       color: 'danger',  description: 'Your savings rate supports higher-risk, higher-reward investments. Diversify across index funds, REITs, and some growth stocks.' }
      : savingsRate >= 15 ? { label: 'Balanced Investor',   color: 'warning', description: 'Good savings! Build your core in index funds and bonds, with a small allocation to growth assets.' }
      : savingsRate >= 5  ? { label: 'Conservative Investor', color: 'success', description: 'Focus on your emergency fund and low-risk products first. Once that\'s secure, gradually move to index funds.' }
      : { label: 'Getting Started',                         color: 'info',    description: 'Prioritise reducing expenses and building savings before investing. Even $50/month in an index fund builds great habits.' };

    return apiSuccess({
      suggestions,
      profile: {
        ...profile,
        savingsRate,
        monthlyIncome,
        monthlyExpenses,
        monthlySavings,
        investableAmount: Math.max(0, Math.round(monthlySavings * 0.6)),
      },
    });

  } catch (err) {
    console.error('[GET /api/investments]', err);
    if (err.message === 'No authentication token') return apiError('Unauthorized', 401);
    return apiError('Failed to load investment suggestions', 500);
  }
}
