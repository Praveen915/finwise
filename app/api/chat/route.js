import Groq from 'groq-sdk';
import connectDB from '@/lib/db';
import Transaction from '@/models/Transaction';
import { getAuthUser } from '@/lib/auth';
import { apiError } from '@/lib/utils';
import { CATEGORY_META } from '@/lib/categories';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function POST(request) {
  try {
    const authUser = await getAuthUser(request);
    await connectDB();

    const body = await request.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return apiError('messages array is required');
    }

    const validMessages = messages
      .filter(m => m.role && m.content && typeof m.content === 'string')
      .map(m => ({
        role:    m.role === 'user' ? 'user' : 'assistant',
        content: m.content.slice(0, 2000),
      }))
      .slice(-20);

    if (validMessages.length === 0) {
      return apiError('No valid messages provided');
    }

    // Build real financial context from DB
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOf3MonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);

    const [currentMonthTxs, recentTxs] = await Promise.all([
      Transaction.find({ user: authUser.userId, date: { $gte: startOfMonth } }).lean(),
      Transaction.find({ user: authUser.userId, date: { $gte: startOf3MonthsAgo } }).lean(),
    ]);

    const currIncome   = currentMonthTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const currExpenses = currentMonthTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const currSavings  = currIncome - currExpenses;
    const savingsRate  = currIncome > 0 ? Math.round((currSavings / currIncome) * 100) : 0;

    const catMap = {};
    currentMonthTxs
      .filter(t => t.type === 'expense')
      .forEach(t => { catMap[t.category] = (catMap[t.category] || 0) + t.amount; });

    const topCategories = Object.entries(catMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cat, amt]) => `${CATEGORY_META[cat]?.label || cat}: $${Math.round(amt)}`)
      .join(', ');

    const financialContext = `
== User Financial Summary (Live Data) ==
This month income:    $${Math.round(currIncome)}
This month expenses:  $${Math.round(currExpenses)}
This month savings:   $${Math.round(currSavings)}
Savings rate:         ${savingsRate}%
Transactions logged:  ${currentMonthTxs.length}
Top expense categories: ${topCategories || 'none yet'}
Budget health: ${
  currExpenses > currIncome ? 'Overspending' :
  savingsRate >= 20 ? 'Healthy' :
  savingsRate >= 10 ? 'Moderate' : 'Low savings'
}`.trim();

    const systemPrompt = `You are FinWise, a friendly and expert personal finance advisor.
You have access to the user's REAL financial data shown below.
Use this data to give specific, personalized, actionable advice.

${financialContext}

Rules:
- Always reference their actual numbers when giving advice
- Be warm, encouraging, and practical
- Keep responses to 2-4 short paragraphs
- Use simple language suitable for beginners
- For investments, always mention risk and note you are not a licensed advisor
- If asked about non-finance topics, politely redirect`;

    const response = await groq.chat.completions.create({
      model:       'llama-3.3-70b-versatile',
      max_tokens:  800,
      temperature: 0.7,
      messages: [
        { role: 'system', content: systemPrompt },
        ...validMessages,
      ],
    });

    const reply = response.choices[0]?.message?.content
      || 'I had trouble generating a response. Please try again.';

    return Response.json({ success: true, reply });

  } catch (err) {
    console.error('[POST /api/chat]', err);
    if (err.message === 'No authentication token') return apiError('Unauthorized', 401);
    if (err.status === 401) return apiError('Invalid Groq API key. Check GROQ_API_KEY in .env.local', 500);
    if (err.status === 429) return apiError('Rate limit reached. Please wait a moment.', 429);
    return apiError('Failed to get AI response. Please try again.', 500);
  }
}