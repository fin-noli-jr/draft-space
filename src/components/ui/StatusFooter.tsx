'use client';

import { useMemo } from 'react';
import { Check, Cloud, Eye, Loader2, Maximize2, Ruler } from 'lucide-react';
import { detectRooms } from '@/core/geometry';
import { formatAreaPair } from '@/core/units';
import { useEditorStore, useProjectStore } from '@/store';
import type { ToolMode } from '@/types';

const TOOL_HINTS: Record<ToolMode, string> = {
  select: 'Click to select · Drag walls, nodes & assets · Space+Drag to pan',
  'draw-wall': 'Click to place wall points · Double-click or Esc to stop',
  'draw-rect-room': 'Click & drag to draw a 4-wall room with exact dimensions',
  'place-opening': 'Hover a wall and click to insert · Press F to flip swing',
  'draw-zone': 'Click polygon corners to draw zone · Double-click or Esc to finish',
  'place-asset': 'Click blueprint or 3D floor to place · Auto-snaps flush to walls',
};

export type SaveStatus = 'idle' | 'saving' | 'saved-cloud' | 'saved-local' | 'saved' | 'error';

interface StatusFooterProps {
  saveStatus: SaveStatus;
  lastSavedAt?: string | null;
}

export function StatusFooter({ saveStatus }: StatusFooterProps) {
  const doc = useProjectStore((s) => s.document);
  const toolMode = useEditorStore((s) => s.toolMode);
  const isCutoutZoneMode = useEditorStore((s) => s.isCutoutZoneMode);
  const showDimensions = useEditorStore((s) => s.showDimensions);
  const showLot = useEditorStore((s) => s.showLot);
  const showCeilings = useEditorStore((s) => s.showCeilings);
  const setShowDimensions = useEditorStore((s) => s.setShowDimensions);
  const setShowLot = useEditorStore((s) => s.setShowLot);
  const setShowCeilings = useEditorStore((s) => s.setShowCeilings);

  const areaTotals = useMemo(() => {
    let grossMm2 = 0;
    let netMm2 = 0;
    for (const level of doc.levels) {
      const rooms = detectRooms(level);
      for (const room of rooms) {
        grossMm2 += room.areaMm2;
        netMm2 += room.netAreaMm2;
      }
    }
    return {
      gross: formatAreaPair(grossMm2),
      net: formatAreaPair(netMm2),
      hasCutout: grossMm2 !== netMm2,
    };
  }, [doc.levels]);

  const hintText =
    toolMode === 'draw-zone' && isCutoutZoneMode
      ? 'Click corners to draw a Stairwell Void Cutout (cuts upper floor slab!)'
      : TOOL_HINTS[toolMode];

  return (
    <footer className="h-7 shrink-0 border-t border-slate-200 bg-white px-3 flex items-center justify-between gap-3 text-[11px] text-slate-600 select-none overflow-hidden">
      {/* Active Tool Hint */}
      <div className="flex items-center gap-2 min-w-0 truncate">
        <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
        <span className="truncate text-slate-500">{hintText}</span>
      </div>

      {/* Right Stats & Quick Toggles */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Floor Area Readout */}
        <div
          className="hidden sm:flex items-center gap-1.5 tabular-nums text-slate-700"
          title="Total interior floor area across all stories"
        >
          <span className="text-slate-400">Area:</span>
          {doc.settings.displayUnit === 'ft-in' ? (
            <>
              <span className="font-semibold">{areaTotals.net.imperial}</span>
              <span className="text-slate-400">({areaTotals.net.metric})</span>
              {areaTotals.hasCutout && (
                <span className="hidden md:inline text-[10px] text-slate-400">
                  · gross {areaTotals.gross.imperial}
                </span>
              )}
            </>
          ) : (
            <>
              <span className="font-semibold">{areaTotals.net.metric}</span>
              <span className="text-slate-400">({areaTotals.net.imperial})</span>
              {areaTotals.hasCutout && (
                <span className="hidden md:inline text-[10px] text-slate-400">
                  · gross {areaTotals.gross.metric}
                </span>
              )}
            </>
          )}
        </div>

        <span className="hidden sm:inline h-3.5 w-px bg-slate-200" />

        {/* Unit Badge */}
        <span className="hidden md:inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-600">
          {doc.settings.displayUnit}
        </span>

        {/* Quick Toggles */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowDimensions(!showDimensions)}
            title="Toggle architectural dimension lines"
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
              showDimensions
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            <Ruler className="h-3 w-3" />
            <span className="hidden lg:inline">Dims</span>
          </button>
          <button
            type="button"
            onClick={() => setShowLot(!showLot)}
            title="Toggle lot boundary & setbacks"
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
              showLot
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            <Maximize2 className="h-3 w-3" />
            <span className="hidden lg:inline">Lot</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCeilings(!showCeilings)}
            title="Toggle ceilings in 3D view"
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
              showCeilings
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            <Eye className="h-3 w-3" />
            <span className="hidden lg:inline">Ceilings</span>
          </button>
        </div>

        <span className="h-3.5 w-px bg-slate-200" />

        {/* Save Status */}
        <div className="flex items-center gap-1 text-[10px] font-medium min-w-[98px] justify-end whitespace-nowrap">
          {saveStatus === 'saving' ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin text-blue-500" />
              <span className="text-slate-500">Saving…</span>
            </>
          ) : saveStatus === 'error' ? (
            <span className="text-rose-600">Save failed</span>
          ) : saveStatus === 'saved-cloud' ? (
            <>
              <Cloud className="h-3 w-3 text-emerald-600" />
              <span className="text-slate-600">Synced to cloud</span>
            </>
          ) : saveStatus === 'saved-local' ? (
            <>
              <Check className="h-3 w-3 text-amber-600" />
              <span className="text-amber-700">Saved locally (offline)</span>
            </>
          ) : (
            <>
              <Check className="h-3 w-3 text-emerald-600" />
              <span className="text-slate-500">Saved locally</span>
            </>
          )}
        </div>
      </div>
    </footer>
  );
}
