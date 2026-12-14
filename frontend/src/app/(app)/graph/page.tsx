import Link from 'next/link';

export default function DependencyGraphPage() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-8">
      <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded bg-blue-50 text-brand-700">
        Scheduled in Phase 4
      </span>
      <h1 className="mt-3 text-2xl font-bold text-navy-900">Document Dependency Graph</h1>
      <p className="mt-2 text-sm text-slate-600 max-w-2xl">
        Interactive visualization of evidence-backed and user-confirmed relationships between policies, handbooks, SOPs, and agreements.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-block px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
