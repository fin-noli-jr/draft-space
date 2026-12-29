'use client';

import { useMemo, useState, type DragEvent } from 'react';
import {
  BoxSelect,
  DoorOpen,
  Layers,
  LayoutGrid,
  Maximize2,
  MousePointer2,
  PanelLeftClose,
  PenTool,
  Scissors,
  Search,
  Square,
  Sun,
  X,
} from 'lucide-react';
import { searchAssets, STARTER_TEMPLATES } from '@/assets';
import {
  ASSET_CATEGORY_META as CAT_META,
  OPENING_DEFAULTS as OPN_DEFAULTS,
  WALL_KIND_LABELS as WK_LABELS,
} from '@/core/constants';
import { formatLength } from '@/core/units';
import { createEntityId, useEditorStore, useProjectStore, useProjectTemporal } from '@/store';
import type { AssetCategory, AssetDefinition, OpeningKind, WallKind } from '@/types';
import { LengthInput } from './LengthInput';
import { MaterialPicker } from './MaterialPicker';

type VisualSidebarTab = 'assets' | 'draw' | 'templates' | 'lot';

interface AssetCatalogSidebarProps {
  onNotify: (message: string, tone?: 'info' | 'success' | 'error') => void;
  onProjectLoaded?: (levelId: string) => void;
}

function AssetThumb2D({ def }: { def: AssetDefinition }) {
  const pad = Math.max(def.defaultWidth, def.defaultDepth) * 0.14;
  const vbW = def.defaultWidth + pad * 2;
  const vbD = def.defaultDepth + pad * 2;
  const Render2D = def.render2D;

  return (
    <div className="h-16 w-full rounded-lg bg-[#F8FAFC] border border-slate-100 flex items-center justify-center p-1.5 overflow-hidden">
      <svg
        viewBox={`${-vbW / 2} ${-vbD / 2} ${vbW} ${vbD}`}
        className="h-full w-full max-w-[110px]"
        aria-hidden="true"
      >
        <Render2D
          width={def.defaultWidth}
          depth={def.defaultDepth}
          materials={def.defaultMaterials}
        />
      </svg>
    </div>
  );
}

const ORDERED_CATEGORIES = (
  Object.entries(CAT_META) as Array<[AssetCategory, (typeof CAT_META)[AssetCategory]]>
).sort((a, b) => a[1].order - b[1].order);

const WALL_TOOLS: Array<{ kind: WallKind; desc: string; swatch: string }> = [
  { kind: 'exterior', desc: '150 mm structural outer wall', swatch: 'bg-slate-800' },
  { kind: 'interior', desc: '100 mm room partition wall', swatch: 'bg-slate-500' },
  { kind: 'parapet', desc: '1050 mm low rooftop wall', swatch: 'bg-slate-400 border border-slate-600' },
  { kind: 'railing', desc: '60 mm glass & metal rail', swatch: 'bg-sky-200 border border-sky-500' },
];

const OPENING_TOOLS: OpeningKind[] = [
  'single-door',
  'double-door',
  'sliding-door',
  'archway',
  'casement-window',
  'picture-window',
];

export function AssetCatalogSidebar({ onNotify, onProjectLoaded }: AssetCatalogSidebarProps) {
  const [tab, setTab] = useState<VisualSidebarTab>('assets');

  const doc = useProjectStore((s) => s.document);
  const updateLot = useProjectStore((s) => s.updateLot);
  const loadDocument = useProjectStore((s) => s.loadDocument);
  const { clear: clearHistory } = useProjectTemporal();

  const sidebarOpen = useEditorStore((s) => s.sidebarOpen);
  const setSidebarOpen = useEditorStore((s) => s.setSidebarOpen);
  const toolMode = useEditorStore((s) => s.toolMode);
  const setToolMode = useEditorStore((s) => s.setToolMode);
  const activeWallKind = useEditorStore((s) => s.activeWallKind);
  const setActiveWallKind = useEditorStore((s) => s.setActiveWallKind);
  const activeOpeningKind = useEditorStore((s) => s.activeOpeningKind);
  const startPlacingOpening = useEditorStore((s) => s.startPlacingOpening);
  const activeAssetTypeId = useEditorStore((s) => s.activeAssetTypeId);
  const startPlacingAsset = useEditorStore((s) => s.startPlacingAsset);
  const activeAssetCategory = useEditorStore((s) => s.activeAssetCategory);
  const setActiveAssetCategory = useEditorStore((s) => s.setActiveAssetCategory);
  const isCutoutZoneMode = useEditorStore((s) => s.isCutoutZoneMode);
  const setCutoutZoneMode = useEditorStore((s) => s.setCutoutZoneMode);
  const searchQuery = useEditorStore((s) => s.searchQuery);
  const setSearchQuery = useEditorStore((s) => s.setSearchQuery);
  const setActiveLevelId = useEditorStore((s) => s.setActiveLevelId);
  const clearSelection = useEditorStore((s) => s.clearSelection);

  const filteredAssets = useMemo(() => {
    const category = activeAssetCategory === 'all' ? undefined : activeAssetCategory;
    return searchAssets(searchQuery, category);
  }, [searchQuery, activeAssetCategory]);

  if (!sidebarOpen) {
    return (
      <div className="w-10 shrink-0 border-r border-slate-200 bg-white flex flex-col items-center py-2.5 gap-2">
        {(
          [
            { id: 'assets', label: 'Assets', icon: LayoutGrid },
            { id: 'draw', label: 'Draw', icon: PenTool },
            { id: 'templates', label: 'Templates', icon: Layers },
            { id: 'lot', label: 'Lot', icon: Maximize2 },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              onClick={() => {
                setTab(item.id);
                setSidebarOpen(true);
              }}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition-colors"
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>
    );
  }

  const handleDragStart = (e: DragEvent<HTMLButtonElement>, def: AssetDefinition) => {
    e.dataTransfer.setData('application/x-draftspace-asset', def.id);
    e.dataTransfer.setData('text/plain', def.id);
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <aside className="w-[272px] shrink-0 border-r border-slate-200 bg-white flex flex-col min-h-0 select-none z-10">
      {/* Tab Strip */}
      <div className="flex items-center justify-between border-b border-slate-200 px-2 pt-1.5">
        <div className="flex items-center gap-0.5 flex-1">
          {(
            [
              { id: 'assets', label: 'Assets' },
              { id: 'draw', label: 'Draw' },
              { id: 'templates', label: 'Templates' },
              { id: 'lot', label: 'Lot' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-2 py-2 text-[11px] font-semibold border-b-2 transition-colors ${
                  active
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          title="Collapse sidebar"
          className="mb-1 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <PanelLeftClose className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'assets' && (
          <div className="p-3 space-y-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sofa, bed, pergola, BBQ…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-7 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setActiveAssetCategory('all')}
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  activeAssetCategory === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All
              </button>
              {ORDERED_CATEGORIES.map(([catId, meta]) => {
                const active = activeAssetCategory === catId;
                const isRooftop = catId === 'rooftop-utility';
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => setActiveAssetCategory(catId)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
                      active
                        ? isRooftop
                          ? 'bg-amber-500 text-white'
                          : 'bg-blue-600 text-white'
                        : isRooftop
                          ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {meta.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Helper Tip */}
            <p className="text-[10px] text-slate-400 leading-tight">
              Drag onto 2D/3D canvas or click an item to place it with wall-snap.
            </p>

            {/* Draggable Asset Grid */}
            {filteredAssets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
                No assets match “{searchQuery}”.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {filteredAssets.map((def) => {
                  const isPlacing = toolMode === 'place-asset' && activeAssetTypeId === def.id;
                  return (
                    <button
                      key={def.id}
                      type="button"
                      draggable
                      onDragStart={(e) => handleDragStart(e, def)}
                      onClick={() => startPlacingAsset(def.id)}
                      title={`${def.name}${def.description ? ` — ${def.description}` : ''}`}
                      className={`group flex flex-col items-stretch rounded-xl border p-1.5 text-left transition-all cursor-grab active:cursor-grabbing ${
                        isPlacing
                          ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-100 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm'
                      }`}
                    >
                      <AssetThumb2D def={def} />
                      <div className="mt-1.5 px-0.5 space-y-0.5">
                        <div className="truncate text-[11px] font-medium text-slate-800 group-hover:text-blue-700">
                          {def.name}
                        </div>
                        <div className="text-[9.5px] tabular-nums text-slate-400">
                          {formatLength(def.defaultWidth, doc.settings.displayUnit)} ×{' '}
                          {formatLength(def.defaultDepth, doc.settings.displayUnit)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'draw' && (
          <div className="p-3 space-y-4">
            {/* Core Tools */}
            <section className="space-y-1.5">
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-1">
                Selection &amp; Rooms
              </h3>
              <button
                type="button"
                onClick={() => setToolMode('select')}
                className={`w-full flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                  toolMode === 'select'
                    ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <MousePointer2 className="h-4 w-4 shrink-0" />
                <div>
                  <div>Select &amp; Move</div>
                  <div className="text-[10px] font-normal text-slate-500">
                    Click, drag walls, nodes &amp; assets
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveWallKind('exterior');
                  setToolMode('draw-rect-room');
                }}
                className={`w-full flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                  toolMode === 'draw-rect-room'
                    ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Square className="h-4 w-4 shrink-0" />
                <div>
                  <div>Rectangular Room</div>
                  <div className="text-[10px] font-normal text-slate-500">
                    Drag 4 mitered walls in one gesture
                  </div>
                </div>
              </button>
            </section>

            {/* Walls */}
            <section className="space-y-1.5">
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-1">
                Walls &amp; Railings
              </h3>
              <div className="space-y-1">
                {WALL_TOOLS.map((wt) => {
                  const active = toolMode === 'draw-wall' && activeWallKind === wt.kind;
                  return (
                    <button
                      key={wt.kind}
                      type="button"
                      onClick={() => {
                        setActiveWallKind(wt.kind);
                        setToolMode('draw-wall');
                      }}
                      className={`w-full flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                        active
                          ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`h-3 w-5 shrink-0 rounded-sm ${wt.swatch}`} />
                      <div className="min-w-0">
                        <div className="truncate">{WK_LABELS[wt.kind]}</div>
                        <div className="text-[10px] font-normal text-slate-500">{wt.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Doors & Windows */}
            <section className="space-y-1.5">
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-1">
                Doors &amp; Windows
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {OPENING_TOOLS.map((kind) => {
                  const spec = OPN_DEFAULTS[kind];
                  const active = toolMode === 'place-opening' && activeOpeningKind === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => startPlacingOpening(kind)}
                      className={`flex flex-col items-start gap-0.5 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <DoorOpen className="h-3.5 w-3.5 opacity-75" />
                      <span className="text-[11px] leading-tight">{spec.shortLabel}</span>
                      <span className="text-[9.5px] font-normal tabular-nums text-slate-400">
                        {formatLength(spec.width, doc.settings.displayUnit)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Zones & Cutouts */}
            <section className="space-y-1.5">
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-1">
                Floor Zones &amp; Cutouts
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCutoutZoneMode(false);
                  setToolMode('draw-zone');
                }}
                className={`w-full flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                  toolMode === 'draw-zone' && !isCutoutZoneMode
                    ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <BoxSelect className="h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <div>Floor Zone / Patio</div>
                  <div className="text-[10px] font-normal text-slate-500">
                    Carport pad, deck, or tile inlay
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCutoutZoneMode(true);
                  setToolMode('draw-zone');
                }}
                className={`w-full flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                  toolMode === 'draw-zone' && isCutoutZoneMode
                    ? 'border-amber-500 bg-amber-50 text-amber-800 font-semibold'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Scissors className="h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <div>Stairwell Void Cutout</div>
                  <div className="text-[10px] font-normal text-slate-500">
                    Cuts hole through upper/rooftop slab
                  </div>
                </div>
              </button>
            </section>
          </div>
        )}

        {tab === 'templates' && (
          <div className="p-3 space-y-2.5">
            <p className="text-[11px] text-slate-500 leading-snug">
              Load a starter plan to explore or start fresh from a blank lot.
            </p>
            {STARTER_TEMPLATES.map((tpl) => {
              const isRooftop = tpl.id === 'modern-2story-rooftop';
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    const next = tpl.createProject();
                    next.id = createEntityId('proj');
                    next.updatedAt = new Date().toISOString();
                    loadDocument(next);
                    clearHistory();
                    clearSelection();
                    const firstLevelId = next.levels[0]?.id ?? 'level-ground';
                    setActiveLevelId(firstLevelId);
                    onProjectLoaded?.(firstLevelId);
                    onNotify(`Loaded "${tpl.name}".`, 'success');
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition-all hover:shadow-sm ${
                    isRooftop
                      ? 'border-amber-200 bg-amber-50/40 hover:border-amber-300'
                      : 'border-slate-200 bg-white hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${
                        isRooftop ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isRooftop && <Sun className="h-2.5 w-2.5" />}
                      {tpl.badge}
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-slate-900">{tpl.name}</div>
                  <div className="mt-0.5 text-[10.5px] text-slate-500 leading-snug">
                    {tpl.tagline}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {tpl.stats.map((s) => (
                      <span
                        key={s}
                        className="rounded bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-medium tabular-nums text-slate-600"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'lot' && (
          <div className="p-3 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold text-slate-900">Property Lot</h3>
                <p className="text-[10px] text-slate-500">Define parcel size &amp; setbacks</p>
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={doc.settings.lot.visible}
                  onChange={(e) => updateLot({ visible: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Visible
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <LengthInput
                label="Lot Width"
                valueMm={doc.settings.lot.width}
                unit={doc.settings.displayUnit}
                minMm={2000}
                maxMm={100000}
                onCommit={(width) => updateLot({ width })}
              />
              <LengthInput
                label="Lot Depth"
                valueMm={doc.settings.lot.depth}
                unit={doc.settings.displayUnit}
                minMm={2000}
                maxMm={100000}
                onCommit={(depth) => updateLot({ depth })}
              />
            </div>

            <div className="space-y-2">
              <h4 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Setback Clearances
              </h4>
              <div className="grid grid-cols-3 gap-1.5">
                <LengthInput
                  label="Front"
                  valueMm={doc.settings.lot.setbackFront}
                  unit={doc.settings.displayUnit}
                  minMm={0}
                  maxMm={20000}
                  onCommit={(setbackFront) => updateLot({ setbackFront })}
                />
                <LengthInput
                  label="Sides"
                  valueMm={doc.settings.lot.setbackSides}
                  unit={doc.settings.displayUnit}
                  minMm={0}
                  maxMm={20000}
                  onCommit={(setbackSides) => updateLot({ setbackSides })}
                />
                <LengthInput
                  label="Rear"
                  valueMm={doc.settings.lot.setbackRear}
                  unit={doc.settings.displayUnit}
                  minMm={0}
                  maxMm={20000}
                  onCommit={(setbackRear) => updateLot({ setbackRear })}
                />
              </div>
            </div>

            <MaterialPicker
              label="Ground Surface"
              value={doc.settings.lot.groundMaterial}
              onChange={(groundMaterial) => updateLot({ groundMaterial })}
              defaultOpen
            />
          </div>
        )}
      </div>
    </aside>
  );
}
