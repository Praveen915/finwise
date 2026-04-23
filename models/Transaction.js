/**
 * models/Transaction.js
 * SERVER-ONLY Mongoose schema. Never import this in client components.
 * Category constants live in lib/categories.js (client-safe).
 */

import mongoose from 'mongoose';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  ALL_CATEGORIES,
  CATEGORY_META,
} from '@/lib/categories';

// Re-export so API routes can use one import
export { EXPENSE_CATEGORIES, INCOME_CATEGORIES, ALL_CATEGORIES, CATEGORY_META };

const TransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Transaction type is required'],
      enum: { values: ['income', 'expense'], message: 'Type must be income or expense' },
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: ALL_CATEGORIES, message: 'Invalid category' },
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [200, 'Description must be under 200 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes must be under 500 characters'],
    },
  },
  { timestamps: true }
);

TransactionSchema.index({ user: 1, date: -1 });
TransactionSchema.index({ user: 1, type: 1, date: -1 });
TransactionSchema.index({ user: 1, category: 1, date: -1 });

TransactionSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

const Transaction =
  mongoose.models.Transaction ||
  mongoose.model('Transaction', TransactionSchema);

export default Transaction;
