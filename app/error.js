'use client';

import { useEffect } from 'react';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error('App error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-6">
      <div className="text-center max-w-md">
        <div className="text-6xl mb-4">⚠️</div>
        <h2 className="font-display font-bold text-2xl text-slate-800 dark:text-slate-200 mb-2">
          Something went wrong
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mb-2">
          {error?.message || 'An unexpected error occurred'}
        </p>
        <p className="text-slate-400 text-xs mb-6">
          Check your browser console (F12) for more details.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="btn-primary"
          >
            Try Again
          </button>
          <button
            onClick={() => window.location.href = '/dashboard'}
            className="btn-secondary"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
