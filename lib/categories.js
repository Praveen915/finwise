/**
 * lib/categories.js
 * CLIENT-SAFE category constants — no Mongoose, no server imports.
 * Import this in any component (client or server).
 * The models/Transaction.js file re-exports these for API routes.
 */

export const EXPENSE_CATEGORIES = [
  'food', 'rent', 'transport', 'shopping', 'health',
  'entertainment', 'education', 'utilities', 'travel',
  'subscriptions', 'personal', 'other',
];

export const INCOME_CATEGORIES = [
  'salary', 'freelance', 'investment', 'gift',
  'rental', 'business', 'other_income',
];

export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export const CATEGORY_META = {
  // Expenses
  food:           { label: 'Food & Dining',      icon: '🍔', color: '#EF4444' },
  rent:           { label: 'Rent & Housing',      icon: '🏠', color: '#8B5CF6' },
  transport:      { label: 'Transport',           icon: '🚗', color: '#3B82F6' },
  shopping:       { label: 'Shopping',            icon: '🛍️', color: '#EC4899' },
  health:         { label: 'Health',              icon: '💊', color: '#10B981' },
  entertainment:  { label: 'Entertainment',       icon: '🎮', color: '#F59E0B' },
  education:      { label: 'Education',           icon: '📚', color: '#06B6D4' },
  utilities:      { label: 'Utilities',           icon: '💡', color: '#6366F1' },
  travel:         { label: 'Travel',              icon: '✈️', color: '#14B8A6' },
  subscriptions:  { label: 'Subscriptions',       icon: '📱', color: '#F97316' },
  personal:       { label: 'Personal Care',       icon: '🪥', color: '#A78BFA' },
  other:          { label: 'Other',               icon: '📦', color: '#94A3B8' },
  // Income
  salary:         { label: 'Salary',              icon: '💼', color: '#10B981' },
  freelance:      { label: 'Freelance',           icon: '💻', color: '#3B82F6' },
  investment:     { label: 'Investment Returns',  icon: '📈', color: '#F59E0B' },
  gift:           { label: 'Gift / Bonus',        icon: '🎁', color: '#EC4899' },
  rental:         { label: 'Rental Income',       icon: '🏘️', color: '#8B5CF6' },
  business:       { label: 'Business',            icon: '🏢', color: '#06B6D4' },
  other_income:   { label: 'Other Income',        icon: '💰', color: '#94A3B8' },
};
