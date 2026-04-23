'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard, CreditCard, BarChart2, MessageSquare,
  TrendingUp, PiggyBank, Target, Settings, LogOut,
  Menu, X, ChevronRight, Bell,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV = [
  { label: 'Dashboard',    href: '/dashboard',   icon: LayoutDashboard, section: 'main' },
  { label: 'Transactions', href: '/transactions', icon: CreditCard,      section: 'main' },
  { label: 'Analytics',    href: '/analytics',    icon: BarChart2,       section: 'main' },
  { label: 'AI Advisor',   href: '/advisor',      icon: MessageSquare,   section: 'ai', badge: 'AI' },
  { label: 'Predictions',  href: '/predictions',  icon: TrendingUp,      section: 'ai' },
  { label: 'Investments',  href: '/investments',  icon: PiggyBank,       section: 'ai' },
  { label: 'Goals',        href: '/goals',        icon: Target,          section: 'tools' },
  { label: 'Settings',     href: '/settings',     icon: Settings,        section: 'tools' },
];

const SECTION_LABELS = { main: 'Main', ai: 'AI Features', tools: 'Tools' };

// ── Full-page skeleton shown while auth restores ──────────────
function LoadingSkeleton() {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <aside className="hidden lg:flex w-64 flex-shrink-0 bg-slate-800" />
      <main className="flex-1 flex flex-col">
        <div className="h-16 bg-white border-b border-slate-100" />
        <div className="flex-1 p-6 space-y-4">
          <div className="grid grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="h-28 rounded-2xl bg-slate-200 animate-pulse" />)}
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[1,2].map(i => <div key={i} className="h-64 rounded-2xl bg-slate-200 animate-pulse" />)}
          </div>
        </div>
      </main>
    </div>
  );
}

function NavItem({ item, active, onClick }) {
  return (
    <Link
      href={item.href}
      onClick={onClick}
      className={cn(
        'group flex items-center gap-3 px-3.5 py-2.5 rounded-xl mx-2 my-0.5',
        'font-display text-sm font-medium transition-all',
        active
          ? 'bg-emerald-500/15 text-emerald-400'
          : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
      )}
    >
      <item.icon className={cn('w-4 h-4 flex-shrink-0', active ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300')} />
      <span className="flex-1">{item.label}</span>
      {item.badge && (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-900/40 text-emerald-400">
          {item.badge}
        </span>
      )}
      {active && <ChevronRight className="w-3 h-3 ml-auto text-emerald-400" />}
    </Link>
  );
}

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router   = useRouter();
  const { user, loading, logout } = useAuth();

  // Close sidebar on route change
  useEffect(() => { setSidebarOpen(false); }, [pathname]);

  // While auth is restoring, show skeleton — never render with null user
  if (loading) return <LoadingSkeleton />;

  // If auth finished but no user, redirect to login
  if (!user) {
    router.replace('/login');
    return <LoadingSkeleton />;
  }

  const initials = (user.name || 'U')
    .split(' ')
    .map(n => n[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const activeNav = NAV.find(n => n.href === pathname);

  function SidebarContent({ mobile = false }) {
    return (
      <div className="flex flex-col h-full bg-slate-800">
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-lg text-white tracking-tight">FinWise</span>
          {mobile && (
            <button onClick={() => setSidebarOpen(false)} className="ml-auto text-slate-400 hover:text-white p-1">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 scrollbar-hide">
          {['main', 'ai', 'tools'].map(section => (
            <div key={section} className="mb-1">
              <p className="px-5 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                {SECTION_LABELS[section]}
              </p>
              {NAV.filter(n => n.section === section).map(item => (
                <NavItem
                  key={item.href}
                  item={item}
                  active={pathname === item.href}
                  onClick={() => setSidebarOpen(false)}
                />
              ))}
            </div>
          ))}
        </nav>

        {/* User footer */}
        <div className="border-t border-white/5 p-3">
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-white/5 transition-colors">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white font-semibold truncate">{user.name}</p>
              <p className="text-xs text-slate-500 truncate">{user.email}</p>
            </div>
            <button
              onClick={logout}
              title="Logout"
              className="text-slate-500 hover:text-red-400 transition-colors p-1"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-900">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 flex-shrink-0 border-r border-slate-700">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 flex flex-col shadow-2xl">
            <SidebarContent mobile />
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center gap-4 px-6 py-4 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 sticky top-0 z-40">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-all"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex-1 min-w-0">
            <h1 className="font-display font-bold text-lg leading-tight">
              {activeNav?.label || 'FinWise'}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-all relative">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            </button>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center text-white font-bold text-xs">
              {initials}
            </div>
          </div>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
