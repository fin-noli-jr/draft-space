'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import type { CloudProjectUser } from '@/services/cloudStorage';

function StudioLoadingSkeleton() {
  return (
    <div className="h-screen w-screen flex flex-col bg-[#F8FAFC] text-slate-900 overflow-hidden select-none">
      {/* Top Toolbar skeleton */}
      <div className="h-12 border-b border-slate-200 bg-white px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-7 w-7 rounded-lg bg-blue-100 animate-pulse" />
          <div className="h-4 w-44 rounded bg-slate-200 animate-pulse" />
        </div>
        <div className="h-7 w-48 rounded-lg bg-slate-100 animate-pulse" />
        <div className="flex items-center gap-2">
          <div className="h-7 w-20 rounded-md bg-slate-100 animate-pulse" />
          <div className="h-7 w-20 rounded-md bg-blue-100 animate-pulse" />
        </div>
      </div>

      {/* Level Manager Bar skeleton */}
      <div className="h-10 border-b border-slate-200 bg-slate-50 px-4 flex items-center gap-2">
        <div className="h-6 w-28 rounded-full bg-white border border-slate-200 animate-pulse" />
        <div className="h-6 w-24 rounded-full bg-slate-200/70 animate-pulse" />
        <div className="h-6 w-32 rounded-full bg-amber-100/70 animate-pulse" />
      </div>

      {/* Main 3-pane workspace skeleton */}
      <div className="flex-1 flex min-h-0">
        <div className="w-72 border-r border-slate-200 bg-white p-4 space-y-3 hidden md:block">
          <div className="h-8 w-full rounded-lg bg-slate-100 animate-pulse" />
          <div className="grid grid-cols-2 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center bg-[#F8FAFC] relative">
          <div className="flex flex-col items-center gap-3 text-slate-500">
            <div className="h-8 w-8 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />
            <p className="text-sm font-medium text-slate-700">Loading DraftSpace Studio…</p>
            <p className="text-xs text-slate-400">Preparing 2D blueprint &amp; live 3D workspace</p>
          </div>
        </div>

        <div className="w-72 border-l border-slate-200 bg-white p-4 space-y-4 hidden lg:block">
          <div className="h-5 w-32 rounded bg-slate-200 animate-pulse" />
          <div className="h-20 w-full rounded-xl bg-slate-100 animate-pulse" />
          <div className="h-28 w-full rounded-xl bg-slate-100 animate-pulse" />
        </div>
      </div>

      {/* Footer skeleton */}
      <div className="h-7 border-t border-slate-200 bg-white px-4 flex items-center justify-between">
        <div className="h-3 w-48 rounded bg-slate-200 animate-pulse" />
        <div className="h-3 w-32 rounded bg-slate-200 animate-pulse" />
      </div>
    </div>
  );
}

const StudioShell = dynamic(() => import('./StudioShell'), {
  ssr: false,
  loading: () => <StudioLoadingSkeleton />,
});

interface StudioClientLoaderProps {
  user: CloudProjectUser;
}

export function StudioClientLoader({ user }: StudioClientLoaderProps) {
  return (
    <Suspense fallback={<StudioLoadingSkeleton />}>
      <StudioShell user={user} />
    </Suspense>
  );
}
