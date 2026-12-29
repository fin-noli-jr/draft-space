import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  Layers,
  LayoutGrid,
  Ruler,
  Share2,
  Sparkles,
  Sun,
  Box,
  CheckCircle2,
  Home,
  Utensils,
} from 'lucide-react';
import { STARTER_TEMPLATES } from '@/assets/templates';

const FEATURES = [
  {
    icon: Ruler,
    title: 'Real-World Millimeter Accuracy',
    description:
      'Every wall, room, and furniture piece is stored in exact integer millimeters. Switch seamlessly between m, cm, mm, and ft-in—with interior clear vs. centerline dimensions.',
    accent: 'text-blue-600 bg-blue-50 border-blue-100',
  },
  {
    icon: Box,
    title: 'Instant 2D ⇄ 3D Sync',
    description:
      'Draft walls on a crisp blueprint grid while watching your full architectural maquette update live side-by-side. Zero export step, zero lag.',
    accent: 'text-indigo-600 bg-indigo-50 border-indigo-100',
  },
  {
    icon: Layers,
    title: 'Multi-Story & Open Rooftop Decks',
    description:
      'Stack multiple stories with ghost floor guides below, cut stairwell voids straight through upper slabs, and design open-air rooftops with parapets, pergolas, BBQ & laundry nooks.',
    accent: 'text-amber-600 bg-amber-50 border-amber-100',
  },
  {
    icon: LayoutGrid,
    title: '40+ Smart Parametric Assets',
    description:
      'Resize sofas, beds (Single → King), kitchen counters, straight/L stairs, louvered pergolas, and washing machines without awkward stretching. Every part scales realistically.',
    accent: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  },
  {
    icon: Sun,
    title: 'Eye-Level Walkthrough & Sun Shade',
    description:
      'Step inside at 1.65 m eye height with smooth WASD navigation and scrub the sun from 6:00 AM to 6:30 PM to preview daylight across windows and rooftop louvers.',
    accent: 'text-orange-600 bg-orange-50 border-orange-100',
  },
  {
    icon: Share2,
    title: 'Local-First & Shareable Links',
    description:
      'No signup required. Plans auto-save privately in your browser (IndexedDB), compress into instant share URLs, and export cleanly to JSON, 2D SVG/PNG, and 3D PNG.',
    accent: 'text-slate-700 bg-slate-100 border-slate-200',
  },
] as const;

function HeroBlueprintPreview() {
  return (
    <div className="relative mx-auto w-full max-w-5xl rounded-2xl border border-slate-200/90 bg-white shadow-[0_24px_70px_-24px_rgba(15,23,42,0.18)] overflow-hidden">
      {/* Mock Studio Chrome */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="ml-3 font-medium text-slate-700">Modern 2-Story + Open Rooftop</span>
        </div>
        <div className="hidden sm:flex items-center gap-1 rounded-md border border-slate-200 bg-white p-0.5 text-[11px] font-medium text-slate-500">
          <span className="px-2 py-0.5">2D Plan</span>
          <span className="rounded bg-blue-600 px-2 py-0.5 text-white">Split</span>
          <span className="px-2 py-0.5">3D</span>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-medium tabular-nums text-slate-500">
          <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700 border border-amber-200">
            <Sun className="h-3 w-3" />
            10:30 AM
          </span>
          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-700">
            12.0 × 20.0 m
          </span>
        </div>
      </div>

      {/* Split 2D Blueprint + Stylized 3D Isometric Preview */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        {/* Left: Crisp 2D Architectural Plan */}
        <div className="relative bg-[#F8FAFC] p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span className="uppercase tracking-wider">2D Floor Plan · Ground</span>
            <span className="tabular-nums text-blue-600">Clear Dim · mm</span>
          </div>
          <svg
            viewBox="0 0 420 270"
            className="w-full h-auto rounded-lg border border-slate-200/80 bg-white"
            role="img"
            aria-label="DraftSpace 2D architectural blueprint preview"
          >
            <defs>
              <pattern id="hero-grid-sm" width="16" height="16" patternUnits="userSpaceOnUse">
                <path
                  d="M 16 0 L 0 0 0 16"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="0.6"
                />
              </pattern>
              <pattern id="hero-grid-lg" width="80" height="80" patternUnits="userSpaceOnUse">
                <rect width="80" height="80" fill="url(#hero-grid-sm)" />
                <path
                  d="M 80 0 L 0 0 0 80"
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="0.9"
                />
              </pattern>
            </defs>
            <rect width="420" height="270" fill="url(#hero-grid-lg)" />

            {/* Dimension line top */}
            <g stroke="#2563EB" strokeWidth="1" fill="#2563EB">
              <line x1="56" y1="28" x2="364" y2="28" />
              <line x1="56" y1="22" x2="56" y2="34" />
              <line x1="364" y1="22" x2="364" y2="34" />
              <rect x="178" y="17" width="64" height="16" rx="3" fill="#EFF6FF" stroke="none" />
              <text x="210" y="29" textAnchor="middle" fontSize="10" fontWeight="600" stroke="none">
                8.40 m
              </text>
            </g>

            {/* Dimension line left */}
            <g stroke="#2563EB" strokeWidth="1" fill="#2563EB">
              <line x1="34" y1="48" x2="34" y2="224" />
              <line x1="28" y1="48" x2="40" y2="48" />
              <line x1="28" y1="224" x2="40" y2="224" />
              <rect x="10" y="126" width="48" height="18" rx="3" fill="#EFF6FF" stroke="none" />
              <text x="34" y="138" textAnchor="middle" fontSize="9.5" fontWeight="600" stroke="none">
                5.60 m
              </text>
            </g>

            {/* Room floor fills */}
            <rect x="56" y="48" width="184" height="176" fill="#F1F5F9" opacity="0.65" />
            <rect x="240" y="48" width="124" height="104" fill="#FEF3C7" opacity="0.32" />
            <rect x="240" y="152" width="124" height="72" fill="#E0F2FE" opacity="0.35" />

            {/* Exterior walls */}
            <path
              d="M 56 48 H 364 V 224 H 56 Z"
              fill="none"
              stroke="#1E293B"
              strokeWidth="7"
              strokeLinejoin="miter"
            />
            {/* Interior partitions */}
            <line x1="240" y1="48" x2="240" y2="224" stroke="#334155" strokeWidth="4.5" />
            <line x1="240" y1="152" x2="364" y2="152" stroke="#334155" strokeWidth="4.5" />

            {/* Sliding glass patio door opening */}
            <line x1="94" y1="224" x2="180" y2="224" stroke="#FFFFFF" strokeWidth="8" />
            <line x1="94" y1="222" x2="142" y2="222" stroke="#0EA5E9" strokeWidth="2.5" />
            <line x1="132" y1="226" x2="180" y2="226" stroke="#0EA5E9" strokeWidth="2.5" />

            {/* Hinged bedroom door */}
            <line x1="240" y1="170" x2="240" y2="202" stroke="#FFFFFF" strokeWidth="6" />
            <line x1="240" y1="170" x2="272" y2="170" stroke="#1E293B" strokeWidth="2" />
            <path d="M 272 170 A 32 32 0 0 1 240 202" fill="none" stroke="#64748B" strokeWidth="1" strokeDasharray="3 2" />

            {/* Windows */}
            <line x1="112" y1="48" x2="178" y2="48" stroke="#FFFFFF" strokeWidth="7" />
            <line x1="112" y1="46" x2="178" y2="46" stroke="#2563EB" strokeWidth="1.5" />
            <line x1="112" y1="50" x2="178" y2="50" stroke="#2563EB" strokeWidth="1.5" />

            {/* L-Sectional Sofa */}
            <g transform="translate(86, 86)">
              <rect x="0" y="0" width="96" height="32" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
              <rect x="0" y="32" width="32" height="44" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
              <rect x="44" y="46" width="44" height="22" rx="2" fill="#E2C7A2" stroke="#785A3A" strokeWidth="1" />
            </g>

            {/* Kitchen Counter */}
            <rect x="256" y="58" width="98" height="26" rx="2" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
            <rect x="272" y="64" width="24" height="14" rx="1" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.9" />
            <circle cx="326" cy="71" r="3" fill="#475569" />
            <circle cx="338" cy="71" r="3" fill="#475569" />

            {/* Dining Set */}
            <rect x="266" y="102" width="66" height="30" rx="2" fill="#DEC7A4" stroke="#7D5A40" strokeWidth="1.2" />

            {/* Stairwell Indicator */}
            <g transform="translate(274, 166)">
              <rect x="0" y="0" width="76" height="42" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
              <line x1="12" y1="0" x2="12" y2="42" stroke="#94A3B8" strokeWidth="1" />
              <line x1="24" y1="0" x2="24" y2="42" stroke="#94A3B8" strokeWidth="1" />
              <line x1="36" y1="0" x2="36" y2="42" stroke="#94A3B8" strokeWidth="1" />
              <line x1="48" y1="0" x2="48" y2="42" stroke="#94A3B8" strokeWidth="1" />
              <line x1="60" y1="0" x2="60" y2="42" stroke="#94A3B8" strokeWidth="1" />
              <line x1="6" y1="21" x2="70" y2="21" stroke="#2563EB" strokeWidth="1.2" />
              <polygon points="70,21 64,17 64,25" fill="#2563EB" />
            </g>

            {/* Room Labels */}
            <text x="148" y="190" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1E293B">
              Living Room
            </text>
            <text x="148" y="203" textAnchor="middle" fontSize="9" fill="#64748B">
              26.4 m²
            </text>
            <text x="302" y="145" textAnchor="middle" fontSize="9" fontWeight="600" fill="#92400E">
              Kitchen &amp; Dining
            </text>
            <text x="302" y="218" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#0369A1">
              Stairwell Core
            </text>

            {/* Selection Highlight */}
            <rect
              x="82"
              y="82"
              width="104"
              height="84"
              fill="none"
              stroke="#2563EB"
              strokeWidth="1.5"
              strokeDasharray="4 3"
              rx="3"
            />
          </svg>
        </div>

        {/* Right: Stylized 3D Architectural Maquette */}
        <div className="relative bg-gradient-to-b from-sky-100/80 via-slate-50 to-emerald-50/60 p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between text-[11px] font-medium text-slate-600">
            <span className="uppercase tracking-wider">Live 3D Maquette · Rooftop Deck</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-amber-700 border border-amber-200/80">
              <Compass className="h-3 w-3" />
              Orbit / Walkthrough
            </span>
          </div>
          <svg
            viewBox="0 0 420 270"
            className="w-full h-auto rounded-lg border border-sky-200/70 bg-gradient-to-b from-[#DBEAFE] via-[#EFF6FF] to-[#E2E8F0]"
            role="img"
            aria-label="DraftSpace 3D isometric house and open rooftop deck preview"
          >
            {/* Soft sun halo */}
            <circle cx="348" cy="48" r="24" fill="#FDE68A" opacity="0.55" />
            <circle cx="348" cy="48" r="14" fill="#FCD34D" opacity="0.85" />

            {/* Lawn lot base */}
            <polygon points="210,256 38,186 210,116 382,186" fill="#A7C98A" stroke="#7FA663" strokeWidth="1.5" />
            {/* Cast shadow */}
            <polygon points="210,226 98,182 232,126 322,166" fill="#475569" opacity="0.16" />

            {/* Ground floor box */}
            <polygon points="210,214 114,174 114,132 210,172" fill="#F6F3EE" stroke="#CBD5E1" strokeWidth="0.9" />
            <polygon points="210,214 306,174 306,132 210,172" fill="#E6E0D5" stroke="#CBD5E1" strokeWidth="0.9" />
            {/* Ground sliding door */}
            <polygon points="140,185 186,204 186,170 140,151" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.6" />
            <line x1="163" y1="161" x2="163" y2="195" stroke="#1E293B" strokeWidth="1.2" />

            {/* 2nd floor overhang slab */}
            <polygon points="210,172 108,130 210,88 312,130" fill="#DDD9D0" stroke="#94A3B8" strokeWidth="0.8" />
            {/* 2nd floor box */}
            <polygon points="210,168 114,128 114,88 210,128" fill="#FAF8F4" stroke="#CBD5E1" strokeWidth="0.9" />
            <polygon points="210,168 306,128 306,88 210,128" fill="#E4DACB" stroke="#CBD5E1" strokeWidth="0.9" />
            {/* 2nd floor windows */}
            <polygon points="130,118 168,134 168,112 130,96" fill="#93C5FD" stroke="#334155" strokeWidth="1.4" />
            <polygon points="236,140 280,122 280,100 236,118" fill="#93C5FD" stroke="#334155" strokeWidth="1.4" />

            {/* Open Rooftop Deck floor */}
            <polygon points="210,128 110,86 210,44 310,86" fill="#C89E71" stroke="#8E6742" strokeWidth="1" />

            {/* Parapet / glass railings around Open Rooftop */}
            <polygon points="110,86 210,128 210,114 110,72" fill="#BAE6FD" opacity="0.52" stroke="#1E293B" strokeWidth="1.4" />
            <polygon points="210,128 310,86 310,72 210,114" fill="#BAE6FD" opacity="0.45" stroke="#1E293B" strokeWidth="1.4" />

            {/* Enclosed Laundry / Stair Bulkhead on rooftop */}
            <polygon points="216,80 264,60 264,34 216,54" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.8" />
            <polygon points="216,80 184,66 184,40 216,54" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.8" />
            <polygon points="216,54 184,40 232,20 264,34" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.8" />

            {/* Stylized Rooftop Pergola Louvers */}
            <g stroke="#475569" strokeWidth="1.5">
              <line x1="130" y1="86" x2="130" y2="54" />
              <line x1="184" y1="108" x2="184" y2="76" />
              <line x1="158" y1="68" x2="158" y2="42" />
              <line x1="210" y1="90" x2="210" y2="62" />
            </g>
            <polygon points="184,76 130,54 158,42 212,64" fill="#92400E" opacity="0.18" stroke="#78350F" strokeWidth="1.4" />
            <g stroke="#92400E" strokeWidth="1.5" opacity="0.85">
              <line x1="140" y1="58" x2="168" y2="46" />
              <line x1="151" y1="62.5" x2="179" y2="50.5" />
              <line x1="162" y1="67" x2="190" y2="55" />
              <line x1="173" y1="71.5" x2="201" y2="59.5" />
            </g>

            {/* Rooftop Planter Trees */}
            <circle cx="282" cy="84" r="7" fill="#5E7C4B" />
            <circle cx="122" cy="79" r="6" fill="#4E6B3E" />

            {/* Ground Trees */}
            <g transform="translate(66, 152)">
              <rect x="-2" y="8" width="4" height="16" fill="#6D4C3D" />
              <circle cx="0" cy="4" r="14" fill="#5E7C4B" />
              <circle cx="-5" cy="0" r="8" fill="#73955C" />
            </g>
            <g transform="translate(344, 146)">
              <rect x="-2" y="10" width="4" height="18" fill="#6D4C3D" />
              <circle cx="0" cy="5" r="16" fill="#4E6B3E" />
              <circle cx="6" cy="0" r="9" fill="#6D8F56" />
            </g>

            {/* Floating callout chip */}
            <g transform="translate(18, 20)">
              <rect width="144" height="24" rx="12" fill="#FFFFFF" opacity="0.92" stroke="#E2E8F0" />
              <circle cx="14" cy="12" r="4" fill="#F59E0B" />
              <text x="24" y="16" fontSize="10" fontWeight="600" fill="#1E293B">
                Pergola + BBQ + Laundry
              </text>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}

interface LandingPageProps {
  isAuthenticated?: boolean;
}

export function LandingPage({ isAuthenticated = false }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-slate-900 flex flex-col">
      {/* Sticky Crisp Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
              <Home className="h-4 w-4" />
            </span>
            <span className="text-lg">
              Draft<span className="text-blue-600">Space</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#features" className="transition-colors hover:text-slate-900">
              Features
            </a>
            <a href="#templates" className="transition-colors hover:text-slate-900">
              Templates
            </a>
            <a href="#workflow" className="transition-colors hover:text-slate-900">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700"
              >
                Open Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700"
                >
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-[radial-gradient(ellipse_80%_60%_at_50%_-15%,rgba(37,99,235,0.10),transparent)] pt-16 pb-20 sm:pt-20 sm:pb-24">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-medium text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                Free in-browser 2D &amp; 3D house designer · No account required
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-950 leading-[1.08]">
                Design your real house in 2D &amp; 3D—
                <span className="text-blue-600">zero CAD learning curve.</span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
                Combine exact millimeter architectural accuracy with drag-and-drop simplicity. Plan
                multi-story layouts, open rooftop decks with pergolas and laundry nooks, and walk
                through your future home in live sunlight.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <Link
                  href="/studio"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition-all hover:bg-blue-700 hover:shadow-lg"
                >
                  Launch Free Studio
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#templates"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-7 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                >
                  Explore Templates
                </a>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Instant local auto-save
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Exact mm / m / cm / ft-in
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  SVG, PNG &amp; JSON export
                </span>
              </div>
            </div>

            <div className="mt-12 sm:mt-16">
              <HeroBlueprintPreview />
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section id="features" className="py-20 bg-[#F8FAFC] border-b border-slate-200/80">
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
                Built for Homeowners &amp; Planners
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-950">
                Everything you need to test a real floor plan
              </h2>
              <p className="mt-3 text-base text-slate-600">
                No confusing engineering toolbars—just clear dimensions, mitered walls, smart
                furniture, and crisp live 3D views.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${feature.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-slate-900">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Starter Templates Section */}
        <section id="templates" className="py-20 bg-white border-b border-slate-200/80">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-600">
                  Start Fast
                </p>
                <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-950">
                  Interactive Starter Templates
                </h2>
                <p className="mt-3 text-base text-slate-600">
                  Jump straight into a blank lot or customize a complete multi-story house with an
                  open rooftop party &amp; laundry deck.
                </p>
              </div>
              <Link
                href="/studio?template=modern-2story-rooftop"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Open flagship plan
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {STARTER_TEMPLATES.map((template) => {
                const isRooftop = template.id === 'modern-2story-rooftop';
                const isBlank = template.id === 'blank-lot';
                return (
                  <Link
                    key={template.id}
                    href={`/studio?template=${encodeURIComponent(template.id)}`}
                    className={`group flex flex-col rounded-2xl border p-6 transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                      isRooftop
                        ? 'border-blue-300 bg-gradient-to-b from-blue-50/50 to-white shadow-sm'
                        : 'border-slate-200 bg-white shadow-sm hover:border-slate-300'
                    }`}
                  >
                    {/* Visual header card */}
                    <div
                      className={`mb-5 flex h-32 items-center justify-center rounded-xl border ${
                        isRooftop
                          ? 'border-amber-200/80 bg-gradient-to-br from-sky-50 via-blue-50 to-amber-50'
                          : isBlank
                            ? 'border-slate-200 bg-[#F8FAFC]'
                            : 'border-emerald-200/80 bg-gradient-to-br from-slate-50 to-emerald-50/60'
                      }`}
                    >
                      {isRooftop ? (
                        <div className="flex flex-col items-center gap-1.5 text-amber-700">
                          <div className="flex items-center gap-2">
                            <Sun className="h-6 w-6 text-amber-500" />
                            <Layers className="h-6 w-6 text-blue-600" />
                            <Utensils className="h-5 w-5 text-slate-600" />
                          </div>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                            2 Stories + Open Rooftop
                          </span>
                        </div>
                      ) : isBlank ? (
                        <div className="flex flex-col items-center gap-1.5 text-slate-500">
                          <Ruler className="h-7 w-7 text-blue-600" />
                          <span className="text-[11px] font-semibold uppercase tracking-wider">
                            12 × 20 m Blueprint Grid
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-emerald-700">
                          <Home className="h-7 w-7 text-emerald-600" />
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                            Single-Level Modern Home
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isRooftop
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {template.badge}
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-600" />
                    </div>

                    <h3 className="mt-3 text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {template.name}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-blue-600">{template.tagline}</p>
                    <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600">
                      {template.description}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
                      {template.stats.map((stat) => (
                        <span
                          key={stat}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600"
                        >
                          {stat}
                        </span>
                      ))}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Simple 3-Step Workflow */}
        <section id="workflow" className="py-20 bg-[#F8FAFC]">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-slate-950">
                From empty lot to sunlit walkthrough in minutes
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  step: '01',
                  title: 'Draw Walls with Exact Measurements',
                  text: 'Click-drag rooms or sketch chained walls with automatic T-junction splits, angle detents, and interior clear lengths.',
                },
                {
                  step: '02',
                  title: 'Furnish & Stack Rooftop Decks',
                  text: 'Drop parametric beds, kitchen counters, stairs, louvered pergolas, BBQ stations, and laundry gear that snap flush against walls.',
                },
                {
                  step: '03',
                  title: 'Walk Through & Share a Link',
                  text: 'Switch to 3D Eye-Level mode, scrub the sun angle to check shade, and share a compressed URL or export crisp SVG/PNG blueprints.',
                },
              ].map((item) => (
                <div key={item.step} className="relative pl-12">
                  <span className="absolute left-0 top-0 flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold tabular-nums text-white">
                    {item.step}
                  </span>
                  <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
                </div>
              ))}
            </div>

            <div className="mt-14 rounded-2xl border border-blue-200 bg-blue-600 px-8 py-10 text-center text-white shadow-lg shadow-blue-600/15">
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Ready to sketch your space?
              </h3>
              <p className="mt-2 text-sm sm:text-base text-blue-100 max-w-xl mx-auto">
                Open the DraftSpace Studio directly in your browser—fast, private, and completely
                free to try.
              </p>
              <Link
                href="/studio"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-blue-700 shadow-sm transition-colors hover:bg-blue-50"
              >
                Launch Free Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Clean SaaS Footer */}
      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="mx-auto flex flex-col sm:flex-row max-w-7xl items-center justify-between gap-4 px-6 text-xs text-slate-500">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <span className="flex h-6 w-6 items-center justify-center rounded bg-blue-600 text-white">
                <Home className="h-3.5 w-3.5" />
              </span>
              DraftSpace
              <span className="font-normal text-slate-400">· Architectural Space Planner</span>
            </div>
            <span className="text-[11px] text-slate-400">
              Private cloud save · Local-first backup · Row-level security.
            </span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/studio" className="hover:text-slate-800">
              Studio
            </Link>
            <a href="#templates" className="hover:text-slate-800">
              Templates
            </a>
            <span className="text-slate-400" title="Coming soon">
              Cloud Save (Soon)
            </span>
            <span className="text-slate-400" title="Coming soon">
              Pricing (Free Beta)
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
