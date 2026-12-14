import Link from 'next/link';

function PhaseNotice({ title, phase, description }: { title: string; phase: string; description: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-8">
      <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded bg-blue-50 text-brand-700">
        Scheduled in {phase}
      </span>
      <h1 className="mt-3 text-2xl font-bold text-navy-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-600 max-w-2xl">{description}</p>
      <Link
        href="/dashboard"
        className="mt-6 inline-block px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}

export default function NewAnalysisPage() {
  return (
    <PhaseNotice
      title="New Document Analysis"
      phase="Phase 3 & Phase 4"
      description="Upload or select Old, New, and Related Internal documents and launch the clause comparison and Gemini AI change impact pipeline."
    />
  );
}
