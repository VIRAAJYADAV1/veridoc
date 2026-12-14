import type { Metadata } from 'next';
import './globals.css';
import { WorkspaceProvider } from '@/lib/workspace-context';

export const metadata: Metadata = {
  title: 'RuleChange — Understand What Changed. Discover What It Affects.',
  description:
    'AI-powered document intelligence and change impact management platform for compliance, HR, legal, and operations teams.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <WorkspaceProvider>{children}</WorkspaceProvider>
      </body>
    </html>
  );
}
