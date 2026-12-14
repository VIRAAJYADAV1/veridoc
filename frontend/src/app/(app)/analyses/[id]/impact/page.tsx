import Link from 'next/link';

export default function ImpactAnalysisPage() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-8">
      <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded bg-blue-50 text-brand-700">
        Scheduled in Phase 4
      </span>
      <h1 className="mt-3 text-2xl font-bold text-navy-900">Impact Analysis, Conflicts & Simulator</h1>
      <p className="mt-2 text-sm text-slate-600 max-w-2xl">
        Review affected internal documents, cross-document conflicts, and draft-only change simulations.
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
