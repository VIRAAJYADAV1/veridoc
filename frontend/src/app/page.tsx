import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  FileDiff,
  FileSearch,
  GitBranch,
  Lock,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Upload Old, New & Related Documents',
    description:
      'Upload PDF, DOCX, or TXT policy revisions alongside internal handbooks, SOPs, and agreements for direct text extraction.',
  },
  {
    step: '02',
    title: 'Clause Extraction & AI Comparison',
    description:
      'RuleChange normalizes text, splits clauses with page references, diffs revisions, and uses Gemini structured outputs to explain additions, removals, and edits.',
  },
  {
    step: '03',
    title: 'Cross-Document Impact & Conflict Detection',
    description:
      'Retrieval-based search scans your workspace clauses for passages affected by the change or containing contradictory rules.',
  },
  {
    step: '04',
    title: 'Human Review, Simulation & PDF Reports',
    description:
      'Assign findings to reviewers, test draft updates safely without overwriting originals, and export evidence-backed PDF impact reports.',
  },
];

const FEATURES = [
  {
    icon: FileDiff,
    title: 'Evidence-Grounded Comparison',
    description:
      'Added, removed, and modified clauses presented in plain language with source document names and real page numbers when available.',
  },
  {
    icon: FileSearch,
    title: 'Affected Document Detection',
    description:
      'Automatically searches handbooks, SOPs, and agreements in your workspace to surface passages that may require updates.',
  },
  {
    icon: Scale,
    title: 'Cross-Document Conflict Detector',
    description:
      'Places potentially conflicting passages side by side and lets human reviewers mark each as Confirmed Conflict, Not a Conflict, or Needs Review.',
  },
  {
    icon: GitBranch,
    title: 'Interactive Dependency Graph',
    description:
      'Visualizes relationships between policies and downstream documents backed strictly by extracted evidence or user-confirmed links.',
  },
  {
    icon: Sparkles,
    title: 'Draft-Only Change Simulator',
    description:
      'Preview potential downstream effects of a proposed clause replacement before accepting it—never silently overwriting source documents.',
  },
  {
    icon: Users,
    title: 'Review Workflow & Audit Trail',
    description:
      'Track findings through Pending, Under Review, Approved, Rejected, and Resolved states with comments, assignees, and timestamps.',
  },
];

const PRICING_TIERS = [
  {
    name: 'Starter',
    price: '$0',
    period: 'for direct local & evaluation workspaces',
    description: 'Explore document comparison and change impact tracking with instant workspace access.',
    limits: [
      'Direct upload & text extraction (no cloud storage needed)',
      'Up to 200 monthly AI analysis requests',
      '15 MB max file upload size',
      'PDF, DOCX & TXT extraction + PDF reports',
    ],
    cta: 'Open Workspace',
    href: '/dashboard',
    highlighted: false,
  },
  {
    name: 'Growth',
    price: '$79',
    period: 'per organization / month',
    description: 'For HR, compliance, and operations teams managing multi-document policy suites.',
    limits: [
      'Expanded monthly AI request capacity',
      'Multi-reviewer approval & comment threads',
      'Full dependency graph & conflict tracking',
      'Organization audit logs & workspace management',
    ],
    cta: 'Open Dashboard',
    href: '/dashboard',
    highlighted: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: 'tailored governance & quotas',
    description: 'Dedicated workspace limits, custom retention controls, and administrative oversight.',
    limits: [
      'Custom AI usage quotas & processing limits',
      'Dedicated onboarding & security review',
      'Workspace-scoped audit trails',
      'Configurable file size limits',
    ],
    cta: 'Launch Console',
    href: '/dashboard',
    highlighted: false,
  },
];

const FAQS = [
  {
    q: 'Does RuleChange provide legal advice or replace legal review?',
    a: 'No. RuleChange is an analytical decision-support tool. Every detected change, affected passage, and potential conflict is presented with source evidence so qualified human reviewers can verify and approve actions.',
  },
  {
    q: 'How does RuleChange prevent fabricated citations?',
    a: 'All comparison and impact findings are validated against strict JSON schemas and linked to extracted text chunks stored in your workspace. If a page number is unavailable (such as in DOCX or TXT files), it is left blank rather than guessed.',
  },
  {
    q: 'Do I need to sign up or configure external file storage to use RuleChange?',
    a: 'No. RuleChange opens directly into your workspace without login gates and extracts uploaded PDF, DOCX, and TXT files directly without external cloud storage buckets.',
  },
  {
    q: 'Will the Change Impact Simulator overwrite our original documents?',
    a: 'Never. Simulations generate draft previews only and preserve all uploaded document versions immutably.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-lg text-navy-900 whitespace-nowrap">
            <ShieldCheck className="h-6 w-6 text-brand-600" />
            <span>RuleChange</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 whitespace-nowrap">
            <a href="#how-it-works" className="hover:text-slate-900">How It Works</a>
            <a href="#features" className="hover:text-slate-900">Features</a>
            <a href="#example" className="hover:text-slate-900">Example</a>
            <a href="#security" className="hover:text-slate-900">Security</a>
            <a href="#pricing" className="hover:text-slate-900">Pricing</a>
            <a href="#faq" className="hover:text-slate-900">FAQ</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/analyses/new"
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 rounded-lg hover:bg-slate-100 whitespace-nowrap"
            >
              New Analysis
            </Link>
            <Link
              href="/dashboard"
              className="px-4 py-2 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg shadow-sm whitespace-nowrap"
            >
              Open Workspace
            </Link>
          </div>
        </div>
      </header>

      {/* 1. Hero Section */}
      <section className="pt-16 pb-20 px-4 sm:px-6 bg-gradient-to-b from-slate-50 to-white border-b border-slate-100">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-xs font-medium mb-6">
            <ShieldCheck className="h-3.5 w-3.5" />
            AI-Powered Document Intelligence & Change Impact Management
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-navy-900 leading-tight">
            Understand What Changed.{' '}
            <span className="text-brand-600">Discover What It Affects.</span>
          </h1>
          <p className="mt-6 text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Compare old and new policy documents clause by clause, surface affected handbooks,
            SOPs, and agreements with document and page evidence, and guide every change through
            structured human review.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-brand-600 text-white font-medium hover:bg-brand-700 shadow-sm"
            >
              Open Workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/analyses/new"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 font-medium hover:bg-slate-50"
            >
              Start New Analysis
            </Link>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Supports PDF, DOCX, and TXT · Direct extraction (no cloud storage setup) · Requires human review
          </p>
        </div>
      </section>

      {/* 2. How RuleChange Works */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="max-w-2xl mb-12">
          <h2 className="text-3xl font-bold text-navy-900">How RuleChange Works</h2>
          <p className="mt-3 text-slate-600">
            A transparent pipeline from direct document upload to verified impact reporting.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="p-6 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-colors"
            >
              <span className="inline-block text-xs font-semibold text-brand-600 bg-brand-50 px-2.5 py-1 rounded-md">
                Step {item.step}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-navy-900">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Key Features */}
      <section id="features" className="py-20 px-4 sm:px-6 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl font-bold text-navy-900">Key Features</h2>
            <p className="mt-3 text-slate-600">
              Built for accuracy, traceability, and collaborative governance—without hidden AI guesswork.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="p-6 rounded-xl bg-white border border-slate-200">
                  <div className="h-10 w-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-navy-900">{feat.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Example Document Comparison */}
      <section id="example" className="py-20 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="max-w-2xl mb-10">
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Illustrative Example
          </span>
          <h2 className="mt-2 text-3xl font-bold text-navy-900">
            See How a Policy Revision Maps to Downstream Documents
          </h2>
          <p className="mt-3 text-slate-600">
            Sample workflow illustrating how a change between{' '}
            <code className="text-sm bg-slate-100 px-1.5 py-0.5 rounded">Old HR Policy.pdf</code> and{' '}
            <code className="text-sm bg-slate-100 px-1.5 py-0.5 rounded">New HR Policy.pdf</code> surfaces internal review items.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <div className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-medium">
              Comparison Preview: HR Policy v1 → HR Policy v2 (Illustrative Sample)
            </div>
            <span className="text-xs px-2.5 py-1 rounded bg-amber-500/20 text-amber-200 border border-amber-400/30">
              Requires Human Review · Not Legal Advice
            </span>
          </div>
          <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Detected Clause Change
              </div>
              <div className="rounded-lg border border-red-200 bg-red-50/70 p-4">
                <div className="text-xs font-semibold text-red-700 mb-1">
                  Old HR Policy.pdf · Page 4, Section 3.2
                </div>
                <p className="text-sm text-slate-800">
                  &ldquo;Full-time employees accrue 15 days of paid annual leave per calendar year,
                  with up to 5 unused days carried forward.&rdquo;
                </p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="text-xs font-semibold text-emerald-700 mb-1">
                  New HR Policy.pdf · Page 4, Section 3.2
                </div>
                <p className="text-sm text-slate-800">
                  &ldquo;Full-time employees accrue 18 days of paid annual leave per calendar year,
                  with up to 5 unused days carried forward.&rdquo;
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <strong>Plain-Language Summary:</strong> Annual paid leave entitlement increased from
                15 days to 18 days; carryover cap (5 days) remains unchanged.
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Potentially Affected Internal Documents
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-navy-900">Employee Handbook.pdf</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">
                    Potential Conflict · Page 11
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">
                  States &ldquo;employees receive 15 days annual leave&rdquo; — conflicts with the new
                  18-day allowance. Recommended action: Review Section 4.1 for alignment.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-navy-900">Leave Management SOP.pdf</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-medium">
                    Affected · Page 2
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">
                  References monthly accrual rate of 1.25 days/month (based on 15 days/year).
                  Recommended action: Update accrual calculation table after approval.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-navy-900">Employee Agreement.pdf</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                    Verify Template · Page 3
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">
                  Schedule A references standard annual leave entitlement under HR Policy Section 3.2.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Benefits */}
      <section className="py-20 px-4 sm:px-6 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold text-navy-900">Why Teams Use RuleChange</h2>
            <p className="mt-3 text-slate-600">
              Policy updates rarely live in a single PDF. RuleChange connects every revision to the
              operational documents that depend on it.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              'Catch outdated handbooks and SOPs before rollout',
              'Surface numeric and rule contradictions early',
              'Keep complete evidence trails with page citations',
              'Coordinate legal, HR, and ops reviews in one queue',
            ].map((benefit) => (
              <div key={benefit} className="p-4 rounded-xl bg-white border border-slate-200 flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-brand-600 shrink-0 mt-0.5" />
                <span className="text-sm font-medium text-slate-800">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Security & Privacy */}
      <section id="security" className="py-20 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="rounded-2xl border border-slate-200 bg-navy-900 text-white p-8 sm:p-12">
          <div className="flex items-center gap-2 text-brand-400 text-sm font-medium">
            <Lock className="h-4 w-4" />
            Security & Privacy Architecture
          </div>
          <h2 className="mt-3 text-3xl font-bold">Direct Local Extraction & Workspace Isolation</h2>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-300">
            <div className="p-5 rounded-xl bg-white/5 border border-white/10">
              <h3 className="font-semibold text-white mb-2">No External File Storage</h3>
              <p>
                Uploaded PDF, DOCX, and TXT files are validated and extracted directly on the backend
                into structured workspace sections without external storage buckets.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white/5 border border-white/10">
              <h3 className="font-semibold text-white mb-2">Server-Side AI Keys</h3>
              <p>
                Gemini API keys stay strictly on the Python FastAPI server and are never exposed to
                browser code.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white/5 border border-white/10">
              <h3 className="font-semibold text-white mb-2">Version & Audit Integrity</h3>
              <p>
                Document versions are immutable, simulations are draft-only, and audit logs track
                actions without logging sensitive clause contents.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Pricing */}
      <section id="pricing" className="py-20 px-4 sm:px-6 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-navy-900">Simple Workspace Plans</h2>
            <p className="mt-3 text-slate-600">
              Start directly in a workspace with zero setup friction and scale quotas as needed.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`p-6 rounded-xl bg-white border flex flex-col justify-between ${
                  tier.highlighted ? 'border-brand-600 ring-1 ring-brand-600 shadow-sm' : 'border-slate-200'
                }`}
              >
                <div>
                  <h3 className="text-lg font-semibold text-navy-900">{tier.name}</h3>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-navy-900">{tier.price}</span>
                    <span className="text-xs text-slate-500">{tier.period}</span>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">{tier.description}</p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    {tier.limits.map((lim) => (
                      <li key={lim} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={tier.href}
                  className={`mt-8 block text-center py-2.5 px-4 rounded-lg text-sm font-medium ${
                    tier.highlighted
                      ? 'bg-brand-600 text-white hover:bg-brand-700'
                      : 'border border-slate-300 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {tier.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FAQ */}
      <section id="faq" className="py-20 px-4 sm:px-6 max-w-4xl mx-auto">
        <h2 className="text-3xl font-bold text-navy-900 text-center mb-10">
          Frequently Asked Questions
        </h2>
        <div className="space-y-4">
          {FAQS.map((item) => (
            <div key={item.q} className="p-6 rounded-xl border border-slate-200 bg-white">
              <h3 className="font-semibold text-navy-900">{item.q}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Footer */}
      <footer className="border-t border-slate-200 bg-white py-10 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-navy-900">
            <ShieldCheck className="h-5 w-5 text-brand-600" />
            <span>RuleChange</span>
            <span className="font-normal text-slate-500">
              — Understand What Changed. Discover What It Affects.
            </span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="hover:text-slate-900">Workspace</Link>
            <Link href="/documents" className="hover:text-slate-900">Document Library</Link>
            <Link href="/analyses/new" className="hover:text-slate-900">New Analysis</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
