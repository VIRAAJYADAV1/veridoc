'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AlertTriangle,
  Building2,
  CheckSquare,
  FileDiff,
  FileText,
  GitBranch,
  LayoutDashboard,
  Menu,
  PlusCircle,
  ScrollText,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/analyses/new', label: 'New Analysis', icon: PlusCircle },
  { href: '/documents', label: 'Document Library', icon: FileText },
  { href: '/graph', label: 'Dependency Graph', icon: GitBranch },
  { href: '/reviews', label: 'Review & Approval', icon: CheckSquare },
  { href: '/reports', label: 'Reports', icon: ScrollText },
  { href: '/settings', label: 'Workspace Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { loading, organizations, activeOrgId, setActiveOrgId, health, backendError } =
    useWorkspace();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-full max-w-md space-y-4 p-6">
          <div className="h-6 w-40 rounded bg-slate-200 animate-pulse" />
          <div className="h-24 rounded-lg bg-slate-200 animate-pulse" />
          <div className="h-24 rounded-lg bg-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 flex items-center gap-2.5 px-6 border-b border-slate-200">
          <ShieldCheck className="h-6 w-6 text-brand-600" />
          <Link href="/" className="font-semibold text-lg tracking-tight text-navy-900">
            RuleChange
          </Link>
        </div>

        <div className="px-4 py-4 border-b border-slate-100">
          <label className="block text-xs font-medium uppercase tracking-wider text-slate-500 mb-1.5">
            Active Workspace
          </label>
          {organizations.length > 0 ? (
            <select
              value={activeOrgId || ''}
              onChange={(e) => setActiveOrgId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          ) : (
            <Link
              href="/settings"
              className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:border-brand-500 hover:text-brand-600"
            >
              <Building2 className="h-4 w-4" />
              Create Workspace
            </Link>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500">
          Direct Workspace Mode
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="lg:hidden h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold text-navy-900">
            <ShieldCheck className="h-5 w-5 text-brand-600" />
            RuleChange
          </Link>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {mobileOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${
                    active ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}

        {backendError && (
          <div className="bg-red-50 border-b border-red-200 px-6 py-3 text-sm text-red-900 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <span>{backendError}</span>
          </div>
        )}

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children}</main>

        <footer className="border-t border-slate-200 bg-white px-6 py-3 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            RuleChange provides AI-assisted change impact intelligence for human review — not verified legal advice.
          </span>
          <span className="flex items-center gap-3">
            <FileDiff className="h-3.5 w-3.5" />
            <span>
              {health
                ? `Backend: DB ${health.services.database} · Gemini AI ${health.services.ai_gemini}`
                : 'Backend: Offline'}
            </span>
          </span>
        </footer>
      </div>
    </div>
  );
}
