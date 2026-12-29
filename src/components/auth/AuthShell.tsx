import Link from 'next/link';
import { Home, Layers, Lock, Ruler, Sun } from 'lucide-react';
import { PendingShareHashCapture } from './PendingShareHashCapture';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-white text-slate-900">
      <PendingShareHashCapture />

      {/* Left: Crisp Form Column */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-slate-900"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
              <Home className="h-4 w-4" />
            </span>
            <span className="text-lg">
              Draft<span className="text-blue-600">Space</span>
            </span>
          </Link>
        </div>

        <div className="mx-auto w-full max-w-sm py-10">
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>DraftSpace · Personal Studio</span>
          <span className="inline-flex items-center gap-1">
            <Lock className="h-3 w-3" />
            Secured with Supabase Auth
          </span>
        </div>
      </div>

      {/* Right: Architectural Studio Preview Panel */}
      <div className="hidden lg:flex relative flex-col justify-between overflow-hidden border-l border-slate-200 bg-gradient-to-br from-[#F8FAFC] via-blue-50/60 to-amber-50/50 p-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        <div className="relative z-10 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-blue-600">
          <Sun className="h-4 w-4 text-amber-500" />
          Cloud Synced 2D &amp; 3D Studio
        </div>

        {/* Minimal Blueprint Card Preview */}
        <div className="relative z-10 my-auto">
          <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-[0_24px_70px_-24px_rgba(15,23,42,0.18)] backdrop-blur-sm space-y-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">Modern 2-Story + Rooftop</span>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                Cloud Synced
              </span>
            </div>

            <svg
              viewBox="0 0 360 190"
              className="w-full h-auto rounded-xl border border-slate-200 bg-[#F8FAFC]"
              aria-hidden="true"
            >
              <polygon
                points="180,168 48,118 180,68 312,118"
                fill="#A7C98A"
                stroke="#7FA663"
                strokeWidth="1.2"
              />
              <polygon points="180,142 104,112 104,76 180,106" fill="#F6F3EE" stroke="#CBD5E1" />
              <polygon points="180,142 256,112 256,76 180,106" fill="#E6E0D5" stroke="#CBD5E1" />
              <polygon points="180,106 100,74 180,42 260,74" fill="#C89E71" stroke="#8E6742" />
              <polygon
                points="100,74 180,106 180,92 100,60"
                fill="#BAE6FD"
                opacity="0.55"
                stroke="#1E293B"
                strokeWidth="1.2"
              />
              <polygon
                points="180,106 260,74 260,60 180,92"
                fill="#BAE6FD"
                opacity="0.45"
                stroke="#1E293B"
                strokeWidth="1.2"
              />
              <polygon
                points="160,68 118,52 142,42 184,58"
                fill="#92400E"
                opacity="0.22"
                stroke="#78350F"
                strokeWidth="1.2"
              />
              <circle cx="298" cy="34" r="14" fill="#FDE68A" opacity="0.85" />
            </svg>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                <Ruler className="h-3.5 w-3.5 text-blue-600 mb-1" />
                <div className="font-semibold text-slate-900">Exact mm</div>
                <div className="text-[10px] text-slate-500">m / cm / ft-in</div>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                <Layers className="h-3.5 w-3.5 text-amber-600 mb-1" />
                <div className="font-semibold text-slate-900">Multi-Story</div>
                <div className="text-[10px] text-slate-500">Open rooftops</div>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                <Lock className="h-3.5 w-3.5 text-emerald-600 mb-1" />
                <div className="font-semibold text-slate-900">Private</div>
                <div className="text-[10px] text-slate-500">Row-level RLS</div>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-600 max-w-sm">
          Access your saved floor plans across devices with instant local caching and encrypted
          cloud backup.
        </p>
      </div>
    </div>
  );
}
