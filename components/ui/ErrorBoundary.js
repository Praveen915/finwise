'use client';

import { Component } from 'react';

/**
 * ErrorBoundary — catches any React render error and shows a
 * readable fallback instead of a blank white page.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary caught]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="bg-white border border-red-200 rounded-2xl p-8 max-w-lg w-full shadow-lg">
            <div className="text-4xl mb-4">⚠️</div>
            <h1 className="font-bold text-xl text-slate-800 mb-2">Something went wrong</h1>
            <p className="text-slate-500 text-sm mb-4">
              The page crashed. Check the browser console (F12) for the full error.
            </p>
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-5 font-mono text-xs text-red-700 break-all">
              {this.state.error?.message || 'Unknown error'}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => window.location.reload()}
                className="flex-1 py-2.5 bg-slate-800 text-white rounded-xl font-semibold text-sm hover:bg-slate-700 transition-colors"
              >
                Reload page
              </button>
              <button
                onClick={() => { window.location.href = '/login'; }}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl font-semibold text-sm hover:bg-slate-50 transition-colors"
              >
                Back to login
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
