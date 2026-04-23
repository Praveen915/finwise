'use client';

import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { useEffect } from 'react';

/* ── LoadingSpinner ──────────────────────────────────────── */
export function LoadingSpinner({ size = 'md', className }) {
  const sz = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-10 h-10' }[size];
  return (
    <div className={cn('animate-spin rounded-full border-2 border-slate-200 dark:border-slate-700 border-t-brand-500', sz, className)} />
  );
}

/* ── PageLoader ──────────────────────────────────────────── */
export function PageLoader({ text = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <LoadingSpinner size="lg" />
      <p className="text-slate-400 text-sm">{text}</p>
    </div>
  );
}

/* ── EmptyState ──────────────────────────────────────────── */
export function EmptyState({ icon = '📭', title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-4">
      <span className="text-4xl mb-3">{icon}</span>
      <h3 className="font-display font-bold text-slate-700 dark:text-slate-300 mb-1">{title}</h3>
      {description && <p className="text-slate-400 dark:text-slate-500 text-sm max-w-sm mb-5">{description}</p>}
      {action}
    </div>
  );
}

/* ── Modal ───────────────────────────────────────────────── */
export function Modal({ open, onClose, title, children, width = 'max-w-lg' }) {
  // Trap focus + close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* Panel */}
      <div className={cn(
        'relative w-full card p-6 shadow-2xl',
        'animate-slide-up',
        width
      )}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-bold text-lg">{title}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ── Toast (simple) ──────────────────────────────────────── */
export function Toast({ message, type = 'success', onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);

  const styles = {
    success: 'bg-emerald-600 text-white',
    error:   'bg-red-600 text-white',
    info:    'bg-blue-600 text-white',
  };

  return (
    <div className={cn(
      'fixed bottom-5 right-5 z-[100] flex items-center gap-3',
      'px-4 py-3 rounded-xl shadow-xl text-sm font-semibold',
      'animate-slide-up',
      styles[type]
    )}>
      {message}
      <button onClick={onClose} className="opacity-70 hover:opacity-100">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
