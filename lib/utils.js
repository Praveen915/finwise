/**
 * lib/utils.js
 * Shared utility helpers used by API routes and frontend.
 */

import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Tailwind className helper */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Standard API error response helper.
 * Always returns JSON with a consistent shape.
 */
export function apiError(message, status = 400) {
  return Response.json({ success: false, error: message }, { status });
}

/**
 * Standard API success response.
 */
export function apiSuccess(data, status = 200) {
  return Response.json({ success: true, ...data }, { status });
}

/**
 * Calculate the start and end of the current calendar month.
 * @returns {{ startOfMonth: Date, endOfMonth: Date }}
 */
export function currentMonthRange() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  return { startOfMonth, endOfMonth };
}

/**
 * Get start/end of a month offset from current month.
 * offset=0 → current month, offset=-1 → last month, etc.
 */
export function monthRange(offset = 0) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + offset;
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

/**
 * Short month label for a given offset from now.
 * e.g. offset=0 → "Jan", offset=-1 → "Dec"
 */
export function monthLabel(offset = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() + offset);
  return d.toLocaleString('default', { month: 'short', year: '2-digit' });
}

/** Format a number as currency string */
export function formatCurrency(amount, currency = '$') {
  return `${currency}${Math.abs(amount).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}
