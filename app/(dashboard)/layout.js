'use client';

import ErrorBoundary from '@/components/ui/ErrorBoundary';
import DashboardLayout from '@/components/layout/DashboardLayout';

/**
 * Dashboard group layout.
 * Wraps every /dashboard, /transactions, etc. page in:
 *   ErrorBoundary  →  catches silent crashes and shows readable error
 *   DashboardLayout →  sidebar + topbar shell
 */
export default function Layout({ children }) {
  return (
    <ErrorBoundary>
      <DashboardLayout>
        {children}
      </DashboardLayout>
    </ErrorBoundary>
  );
}
