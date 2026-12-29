'use client';

import { useEffect, useMemo, useRef } from 'react';
import {
  Copy,
  FlipHorizontal2,
  Lock,
  PanelRightClose,
  PanelRightOpen,
  RotateCw,
  Scissors,
  Trash2,
  Unlock,
} from 'lucide-react';
import { getAssetDefinition } from '@/assets';
import { OPENING_DEFAULTS, WALL_KIND_LABELS, WALL_THICKNESS_BY_KIND } from '@/core/constants';
import {
  computeWallPolygons,
  detectRooms,
  getWallHeightMm,
  getWallLengthMm,
  resizeWallInteriorClearLength,
} from '@/core/geometry';
import { formatAreaPair, formatLength } from '@/core/units';
import { useEditorStore, useProjectStore } from '@/store';
import type { OpeningKind, WallKind } from '@/types';
import { LengthInput } from './LengthInput';
import { MaterialPicker } from './MaterialPicker';

const QUICK_ANGLES = [0, 45, 90, 180, 270] as const;

export function PropertiesInspector() {
  const doc = useProjectStore((s) => s.document);
  const updateLevel = useProjectStore((s) => s.updateLevel);
  const updateWall = useProjectStore((s) => s.updateWall);
  const deleteWall = useProjectStore((s) => s.deleteWall);
  const replaceLevelGraph = useProjectStore((s) => s.replaceLevelGraph);
  const updateOpening = useProjectStore((s) => s.updateOpening);
  const deleteOpening = useProjectStore((s) => s.deleteOpening);
  const setRoomMeta = useProjectStore((s) => s.setRoomMeta);
  const updateFloorZone = useProjectStore((s) => s.updateFloorZone);
  const deleteFloorZone = useProjectStore((s) => s.deleteFloorZone);
  const updateAsset = useProjectStore((s) => s.updateAsset);
  const duplicateAsset = useProjectStore((s) => s.duplicateAsset);
  const deleteAsset = useProjectStore((s) => s.deleteAsset);

  const selection = useEditorStore((s) => s.selection);
  const setSelection = useEditorStore((s) => s.setSelection);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const activeLevelId = useEditorStore((s) => s.activeLevelId);
  const inspectorOpen = useEditorStore((s) => s.inspectorOpen);
  const setInspectorOpen = useEditorStore((s) => s.setInspectorOpen);

  const preDragDocRef = useRef<ReturnType<typeof useProjectStore.getState>['document'] | null>(null);
  const pauseSliderHistory = () => {
    if (!preDragDocRef.current) {
      preDragDocRef.current = useProjectStore.getState().document;
      useProjectStore.temporal.getState().pause();
    }
  };
  const resumeSliderHistory = () => {
    const preDoc = preDragDocRef.current;
    if (!preDoc) return;
    preDragDocRef.current = null;
    const finalDoc = useProjectStore.getState().document;
    if (finalDoc !== preDoc) {
      // Silently restore pre-drag snapshot, resume tracking, then commit finalDoc as 1 undo step
      useProjectStore.setState({ document: preDoc });
      useProjectStore.temporal.getState().resume();
      useProjectStore.setState({ document: finalDoc });
    } else {
      useProjectStore.temporal.getState().resume();
    }
  };

  useEffect(() => {
    return () => {
      if (preDragDocRef.current) {
        resumeSliderHistory();
      }
    };
  }, []);

  const unit = doc.settings.displayUnit;
  const targetLevel =
    doc.levels.find((l) => l.id === (selection?.levelId ?? activeLevelId)) ?? doc.levels[0];

  const wallPolygons = useMemo(() => {
    if (!targetLevel || selection?.kind !== 'wall') return null;
    return computeWallPolygons(targetLevel);
  }, [targetLevel, selection?.kind]);

  const detectedRooms = useMemo(() => {
    if (!targetLevel) return [];
    return detectRooms(targetLevel);
  }, [targetLevel]);

  const totalProjectArea = useMemo(() => {
    let grossMm2 = 0;
    let netMm2 = 0;
    for (const lvl of doc.levels) {
      for (const room of detectRooms(lvl)) {
        grossMm2 += room.areaMm2;
        netMm2 += room.netAreaMm2;
      }
    }
    return {
      gross: formatAreaPair(grossMm2),
      net: formatAreaPair(netMm2),
    };
  }, [doc.levels]);

  if (!inspectorOpen) {
    return (
      <div className="w-10 shrink-0 border-l border-slate-200 bg-white flex flex-col items-center py-2.5">
        <button
          type="button"
          onClick={() => setInspectorOpen(true)}
          title="Open properties inspector"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition-colors"
        >
          <PanelRightOpen className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const renderBody = () => {
    if (!targetLevel) return null;

    // WALL SELECTED
    if (selection?.kind === 'wall') {
      const wall = targetLevel.walls[selection.id];
      if (!wall) return renderOverview();
      const poly = wallPolygons?.[wall.id];
      const centerlineMm = getWallLengthMm(targetLevel, wall);
      const clearMm = poly?.interiorClearLengthMm ?? centerlineMm;
      const effectiveHeight = getWallHeightMm(targetLevel, wall);

      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                Wall Segment
              </span>
              <h3 className="text-sm font-semibold text-slate-900">
                {WALL_KIND_LABELS[wall.kind]}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                deleteWall(targetLevel.id, wall.id);
                clearSelection();
              }}
              title="Delete wall"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-600">Wall Type</span>
            <select
              value={wall.kind}
              onChange={(e) => {
                const nextKind = e.target.value as WallKind;
                updateWall(targetLevel.id, wall.id, {
                  kind: nextKind,
                  thickness: WALL_THICKNESS_BY_KIND[nextKind],
                });
              }}
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
            >
              {(Object.keys(WALL_KIND_LABELS) as WallKind[]).map((k) => (
                <option key={k} value={k}>
                  {WALL_KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </label>

          {/* Interior Clear Length */}
          <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-2.5 space-y-2">
            <LengthInput
              label="Interior Clear Length"
              valueMm={Math.round(clearMm)}
              unit={unit}
              minMm={200}
              maxMm={50000}
              onCommit={(targetClearMm) => {
                const patch = resizeWallInteriorClearLength(
                  targetLevel,
                  wall.id,
                  targetClearMm,
                  'start',
                );
                if (patch) {
                  replaceLevelGraph(targetLevel.id, patch);
                }
              }}
            />
            <div className="flex items-center justify-between text-[10px] text-slate-500 tabular-nums">
              <span>Centerline span:</span>
              <span className="font-medium text-slate-700">
                {formatLength(centerlineMm, unit)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <LengthInput
              label="Thickness"
              valueMm={wall.thickness}
              unit={unit}
              minMm={40}
              maxMm={600}
              onCommit={(thickness) => updateWall(targetLevel.id, wall.id, { thickness })}
            />
            <LengthInput
              label={wall.heightOverride ? 'Height (Override)' : 'Height (Level)'}
              valueMm={effectiveHeight}
              unit={unit}
              minMm={300}
              maxMm={8000}
              onCommit={(heightOverride) =>
                updateWall(targetLevel.id, wall.id, { heightOverride })
              }
            />
          </div>

          {wall.heightOverride !== undefined && (
            <button
              type="button"
              onClick={() =>
                updateWall(targetLevel.id, wall.id, { heightOverride: undefined })
              }
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
            >
              Reset height to level default ({formatLength(targetLevel.wallHeight, unit)})
            </button>
          )}

          <div className="space-y-2 pt-1">
            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Surface Finishes
            </h4>
            <MaterialPicker
              label="Left Side Finish"
              value={wall.leftMaterial}
              onChange={(leftMaterial) => updateWall(targetLevel.id, wall.id, { leftMaterial })}
            />
            <MaterialPicker
              label="Right Side Finish"
              value={wall.rightMaterial}
              onChange={(rightMaterial) => updateWall(targetLevel.id, wall.id, { rightMaterial })}
            />
          </div>
        </div>
      );
    }

    // OPENING SELECTED
    if (selection?.kind === 'opening') {
      const opening = targetLevel.openings[selection.id];
      if (!opening) return renderOverview();
      const spec = OPENING_DEFAULTS[opening.kind];
      const hostWall = targetLevel.walls[opening.wallId];
      const hostLen = hostWall ? getWallLengthMm(targetLevel, hostWall) : 5000;

      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                Opening
              </span>
              <h3 className="text-sm font-semibold text-slate-900">{spec.label}</h3>
            </div>
            <button
              type="button"
              onClick={() => {
                deleteOpening(targetLevel.id, opening.id);
                clearSelection();
              }}
              title="Delete opening"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-600">Type</span>
            <select
              value={opening.kind}
              onChange={(e) => {
                const nextKind = e.target.value as OpeningKind;
                const d = OPENING_DEFAULTS[nextKind];
                updateOpening(targetLevel.id, opening.id, {
                  kind: nextKind,
                  width: d.width,
                  height: d.height,
                  sillHeight: d.sillHeight,
                  frameMaterial: { ...d.frameMaterial },
                  panelMaterial: { ...d.panelMaterial },
                });
              }}
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
            >
              {(Object.keys(OPENING_DEFAULTS) as OpeningKind[]).map((k) => (
                <option key={k} value={k}>
                  {OPENING_DEFAULTS[k].label}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <LengthInput
              label="Width"
              valueMm={opening.width}
              unit={unit}
              minMm={400}
              maxMm={Math.max(400, hostLen - 200)}
              onCommit={(width) => updateOpening(targetLevel.id, opening.id, { width })}
            />
            <LengthInput
              label="Height"
              valueMm={opening.height}
              unit={unit}
              minMm={400}
              maxMm={4000}
              onCommit={(height) => updateOpening(targetLevel.id, opening.id, { height })}
            />
            <LengthInput
              label="Sill Height"
              valueMm={opening.sillHeight}
              unit={unit}
              minMm={0}
              maxMm={3000}
              onCommit={(sillHeight) => updateOpening(targetLevel.id, opening.id, { sillHeight })}
            />
            <LengthInput
              label="Wall Offset"
              valueMm={opening.offsetMm}
              unit={unit}
              minMm={0}
              maxMm={hostLen}
              onCommit={(offsetMm) => updateOpening(targetLevel.id, opening.id, { offsetMm })}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                updateOpening(targetLevel.id, opening.id, {
                  swingSide: opening.swingSide === 'left' ? 'right' : 'left',
                })
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              Flip Swing
            </button>
            <button
              type="button"
              onClick={() =>
                updateOpening(targetLevel.id, opening.id, {
                  hingeEnd: opening.hingeEnd === 'start' ? 'end' : 'start',
                })
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Flip Hinge
            </button>
          </div>

          <div className="space-y-2">
            <MaterialPicker
              label="Frame Material"
              value={opening.frameMaterial}
              onChange={(frameMaterial) =>
                updateOpening(targetLevel.id, opening.id, { frameMaterial })
              }
            />
            <MaterialPicker
              label="Panel / Glass Material"
              value={opening.panelMaterial}
              onChange={(panelMaterial) =>
                updateOpening(targetLevel.id, opening.id, { panelMaterial })
              }
            />
          </div>
        </div>
      );
    }

    // ROOM SELECTED
    if (selection?.kind === 'room') {
      const room = detectedRooms.find((r) => r.cycleKey === selection.id);
      const meta = targetLevel.roomMetas[selection.id];
      if (!room) return renderOverview();

      const grossPair = formatAreaPair(room.areaMm2);
      const netPair = formatAreaPair(room.netAreaMm2);
      const cutoutPair = formatAreaPair(room.cutoutAreaMm2);

      return (
        <div className="space-y-4">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">
              Enclosed Room
            </span>
            <h3 className="text-sm font-semibold text-slate-900">{meta?.name ?? 'Room'}</h3>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-600">Room Name</span>
            <input
              type="text"
              value={meta?.name ?? ''}
              placeholder="e.g. Living Room, Master Bedroom"
              onChange={(e) => setRoomMeta(targetLevel.id, room.cycleKey, { name: e.target.value })}
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>

          {/* Area Readout */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 tabular-nums">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Interior Area</span>
              <span className="font-bold text-slate-900">
                {unit === 'ft-in' ? netPair.imperial : netPair.metric}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>{unit === 'ft-in' ? 'Metric' : 'Imperial'}</span>
              <span>{unit === 'ft-in' ? netPair.metric : netPair.imperial}</span>
            </div>
            {room.cutoutAreaMm2 > 0 && (
              <>
                <div className="my-1 h-px bg-slate-200" />
                <div className="flex items-center justify-between text-[10.5px] text-amber-700">
                  <span>Stairwell Cutout</span>
                  <span>−{unit === 'ft-in' ? cutoutPair.imperial : cutoutPair.metric}</span>
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-slate-400">
                  <span>Gross before cutout</span>
                  <span>{unit === 'ft-in' ? grossPair.imperial : grossPair.metric}</span>
                </div>
              </>
            )}
          </div>

          <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-700 cursor-pointer">
            <span>Show area label on blueprint</span>
            <input
              type="checkbox"
              checked={meta?.showAreaLabel ?? true}
              onChange={(e) =>
                setRoomMeta(targetLevel.id, room.cycleKey, { showAreaLabel: e.target.checked })
              }
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
          </label>

          <MaterialPicker
            label="Floor Material"
            value={
              meta?.floorMaterial ?? {
                preset: targetLevel.kind === 'rooftop' ? 'concrete' : 'wood',
                color: targetLevel.kind === 'rooftop' ? '#CBC8C2' : '#C8A37A',
              }
            }
            onChange={(floorMaterial) =>
              setRoomMeta(targetLevel.id, room.cycleKey, { floorMaterial })
            }
            defaultOpen
          />
        </div>
      );
    }

    // FLOOR ZONE SELECTED
    if (selection?.kind === 'zone') {
      const zone = targetLevel.floorZones[selection.id];
      if (!zone) return renderOverview();

      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-600">
                {zone.isCutout ? 'Stairwell Void Cutout' : 'Floor Zone'}
              </span>
              <h3 className="text-sm font-semibold text-slate-900">{zone.name}</h3>
            </div>
            <button
              type="button"
              onClick={() => {
                deleteFloorZone(targetLevel.id, zone.id);
                clearSelection();
              }}
              title="Delete floor zone"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-600">Zone Name</span>
            <input
              type="text"
              value={zone.name}
              onChange={(e) => updateFloorZone(targetLevel.id, zone.id, { name: e.target.value })}
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-blue-500"
            />
          </label>

          <label className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/60 px-2.5 py-2 text-xs text-amber-900 cursor-pointer">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Scissors className="h-3.5 w-3.5" />
              Cut hole through slab (Stairwell)
            </span>
            <input
              type="checkbox"
              checked={zone.isCutout}
              onChange={(e) =>
                updateFloorZone(targetLevel.id, zone.id, { isCutout: e.target.checked })
              }
              className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
            />
          </label>

          {!zone.isCutout && (
            <>
              <LengthInput
                label="Elevation Offset"
                valueMm={zone.elevationOffsetMm}
                unit={unit}
                minMm={-500}
                maxMm={1500}
                onCommit={(elevationOffsetMm) =>
                  updateFloorZone(targetLevel.id, zone.id, { elevationOffsetMm })
                }
              />
              <MaterialPicker
                label="Zone Surface"
                value={zone.material}
                onChange={(material) => updateFloorZone(targetLevel.id, zone.id, { material })}
                defaultOpen
              />
            </>
          )}
        </div>
      );
    }

    // ASSET SELECTED
    if (selection?.kind === 'asset') {
      const asset = targetLevel.assets[selection.id];
      if (!asset) return renderOverview();
      const def = getAssetDefinition(asset.assetTypeId);

      return (
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                Parametric Asset
              </span>
              <h3 className="truncate text-sm font-semibold text-slate-900">
                {asset.name ?? def?.name ?? asset.assetTypeId}
              </h3>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => updateAsset(targetLevel.id, asset.id, { locked: !asset.locked })}
                title={asset.locked ? 'Unlock item' : 'Lock item'}
                className={`rounded-lg p-1.5 transition-colors ${
                  asset.locked
                    ? 'bg-amber-100 text-amber-700'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                }`}
              >
                {asset.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  const newId = duplicateAsset(targetLevel.id, asset.id);
                  if (newId) setSelection({ kind: 'asset', id: newId, levelId: targetLevel.id });
                }}
                title="Duplicate item (Ctrl+D)"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteAsset(targetLevel.id, asset.id);
                  clearSelection();
                }}
                title="Delete item"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-600">Custom Label</span>
            <input
              type="text"
              value={asset.name ?? ''}
              placeholder={def?.name ?? 'Asset name'}
              onChange={(e) =>
                updateAsset(targetLevel.id, asset.id, {
                  name: e.target.value || undefined,
                })
              }
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
            />
          </label>

          {/* Preset Sizes */}
          {def && def.presets.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Quick Size Presets
              </span>
              <div className="flex flex-wrap gap-1.5">
                {def.presets.map((preset) => {
                  const isMatch =
                    asset.width === preset.width &&
                    asset.depth === preset.depth &&
                    asset.height === preset.height;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        updateAsset(targetLevel.id, asset.id, {
                          width: preset.width,
                          depth: preset.depth,
                          height: preset.height,
                          ...(preset.elevationMm !== undefined
                            ? { elevationMm: preset.elevationMm }
                            : {}),
                          ...(preset.params
                            ? { params: { ...(asset.params ?? {}), ...preset.params } }
                            : {}),
                          ...(preset.materials
                            ? { materials: { ...asset.materials, ...preset.materials } }
                            : {}),
                        })
                      }
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                        isMatch
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dimensions */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Dimensions &amp; Height
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              <LengthInput
                label="Width"
                valueMm={asset.width}
                unit={unit}
                minMm={def?.minWidth ?? 100}
                maxMm={def?.maxWidth ?? 20000}
                onCommit={(width) => updateAsset(targetLevel.id, asset.id, { width })}
              />
              <LengthInput
                label="Depth"
                valueMm={asset.depth}
                unit={unit}
                minMm={def?.minDepth ?? 100}
                maxMm={def?.maxDepth ?? 20000}
                onCommit={(depth) => updateAsset(targetLevel.id, asset.id, { depth })}
              />
              <LengthInput
                label="Height"
                valueMm={asset.height}
                unit={unit}
                minMm={def?.minHeight ?? 20}
                maxMm={def?.maxHeight ?? 10000}
                onCommit={(height) => updateAsset(targetLevel.id, asset.id, { height })}
              />
            </div>
            <LengthInput
              label="Elevation Above Floor"
              valueMm={asset.elevationMm}
              unit={unit}
              minMm={0}
              maxMm={6000}
              onCommit={(elevationMm) => updateAsset(targetLevel.id, asset.id, { elevationMm })}
            />
          </div>

          {/* Rotation */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-600">Rotation</span>
              <span className="font-semibold tabular-nums text-slate-900">
                {Math.round(asset.rotationDeg)}°
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={359}
              step={5}
              value={Math.round(asset.rotationDeg) % 360}
              onPointerDown={pauseSliderHistory}
              onPointerUp={resumeSliderHistory}
              onPointerCancel={resumeSliderHistory}
              onBlur={resumeSliderHistory}
              onChange={(e) =>
                updateAsset(targetLevel.id, asset.id, { rotationDeg: Number(e.target.value) })
              }
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="grid grid-cols-5 gap-1">
              {QUICK_ANGLES.map((deg) => (
                <button
                  key={deg}
                  type="button"
                  onClick={() => updateAsset(targetLevel.id, asset.id, { rotationDeg: deg })}
                  className={`rounded border py-1 text-[10px] font-medium tabular-nums transition-colors ${
                    Math.round(asset.rotationDeg) % 360 === deg
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {deg}°
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Parametric Controls */}
          {def && def.params.length > 0 && (
            <div className="space-y-2.5 border-t border-slate-100 pt-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Options
              </span>
              {def.params.map((param) => {
                const currentVal = asset.params?.[param.id] ?? param.default;
                if (param.type === 'number') {
                  const numVal = typeof currentVal === 'number' ? currentVal : param.default;
                  return (
                    <div key={param.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-slate-600">{param.label}</span>
                        <span className="font-semibold tabular-nums text-slate-800">
                          {numVal}
                          {param.unit ?? ''}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={param.min}
                        max={param.max}
                        step={param.step ?? 1}
                        value={numVal}
                        onPointerDown={() => {
                          pauseSliderHistory();
                        }}
                        onPointerUp={resumeSliderHistory}
                        onPointerCancel={resumeSliderHistory}
                        onBlur={resumeSliderHistory}
                        onChange={(e) =>
                          updateAsset(targetLevel.id, asset.id, {
                            params: {
                              ...(asset.params ?? {}),
                              [param.id]: Number.parseFloat(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  );
                }

                if (param.type === 'boolean') {
                  const boolVal = typeof currentVal === 'boolean' ? currentVal : param.default;
                  return (
                    <label
                      key={param.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 cursor-pointer"
                    >
                      <span>{param.label}</span>
                      <input
                        type="checkbox"
                        checked={boolVal}
                        onChange={(e) =>
                          updateAsset(targetLevel.id, asset.id, {
                            params: {
                              ...(asset.params ?? {}),
                              [param.id]: e.target.checked,
                            },
                          })
                        }
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </label>
                  );
                }

                const strVal = typeof currentVal === 'string' ? currentVal : param.default;
                return (
                  <label key={param.id} className="block space-y-1">
                    <span className="text-[11px] font-medium text-slate-600">{param.label}</span>
                    <select
                      value={strVal}
                      onChange={(e) =>
                        updateAsset(targetLevel.id, asset.id, {
                          params: {
                            ...(asset.params ?? {}),
                            [param.id]: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500"
                    >
                      {param.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
          )}

          {/* Material Slots */}
          {def && def.materialSlots.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Materials &amp; Colors
              </span>
              {def.materialSlots.map((slot) => (
                <MaterialPicker
                  key={slot.id}
                  label={slot.label}
                  allowedPresets={slot.allowedPresets}
                  value={asset.materials[slot.id] ?? slot.default}
                  onChange={(next) =>
                    updateAsset(targetLevel.id, asset.id, {
                      materials: {
                        ...asset.materials,
                        [slot.id]: next,
                      },
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    return renderOverview();
  };

  const renderOverview = () => {
    if (!targetLevel) return null;
    return (
      <div className="space-y-4">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Project Overview
          </span>
          <h3 className="text-sm font-semibold text-slate-900 truncate">{doc.name}</h3>
        </div>

        <div className="grid grid-cols-2 gap-2 tabular-nums">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] text-slate-500">Total Floor Area</div>
            <div className="mt-0.5 text-sm font-bold text-slate-900">
              {unit === 'ft-in' ? totalProjectArea.net.imperial : totalProjectArea.net.metric}
            </div>
            <div className="text-[10px] text-slate-400">
              {unit === 'ft-in' ? totalProjectArea.net.metric : totalProjectArea.net.imperial}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] text-slate-500">Levels</div>
            <div className="mt-0.5 text-sm font-bold text-slate-900">
              {doc.levels.length}
            </div>
            <div className="text-[10px] text-slate-400">
              {formatLength(doc.settings.lot.width, unit)} ×{' '}
              {formatLength(doc.settings.lot.depth, unit)}
            </div>
          </div>
        </div>

        {/* Active Level Settings */}
        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Active Level
          </div>
          <input
            type="text"
            value={targetLevel.name}
            onChange={(e) => updateLevel(targetLevel.id, { name: e.target.value })}
            className="w-full rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
          />
          <div className="grid grid-cols-2 gap-2">
            <LengthInput
              label={targetLevel.kind === 'rooftop' ? 'Parapet Height' : 'Wall Height'}
              valueMm={targetLevel.wallHeight}
              unit={unit}
              minMm={300}
              maxMm={6000}
              onCommit={(wallHeight) => updateLevel(targetLevel.id, { wallHeight })}
            />
            <LengthInput
              label="Slab Thickness"
              valueMm={targetLevel.slabThickness}
              unit={unit}
              minMm={80}
              maxMm={500}
              onCommit={(slabThickness) => updateLevel(targetLevel.id, { slabThickness })}
            />
          </div>
          <label className="flex items-center justify-between text-[11px] text-slate-600 cursor-pointer pt-0.5">
            <span>Has Ceiling / Roof Slab</span>
            <input
              type="checkbox"
              checked={targetLevel.hasCeiling}
              onChange={(e) => updateLevel(targetLevel.id, { hasCeiling: e.target.checked })}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
          </label>
        </div>

        {/* Shortcuts Cheat Sheet */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5 text-[11px]">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Keyboard Shortcuts
          </div>
          {[
            ['Ctrl + Z / Y', 'Undo / Redo'],
            ['Ctrl + D', 'Duplicate selected asset'],
            ['R / Shift + R', 'Rotate asset 90° / 15°'],
            ['F', 'Flip door swing'],
            ['Space + Drag', 'Pan 2D blueprint'],
            ['Esc', 'Cancel draw tool'],
            ['Delete', 'Delete selected item'],
            ['WASD', 'Walk in 3D eye-level'],
          ].map(([key, label]) => (
            <div key={key} className="flex items-center justify-between gap-2">
              <span className="text-slate-500">{label}</span>
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[9.5px] text-slate-700">
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <aside className="w-[280px] shrink-0 border-l border-slate-200 bg-white flex flex-col min-h-0 z-10">
      <div className="h-10 shrink-0 border-b border-slate-200 px-3 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
          Properties
        </span>
        <button
          type="button"
          onClick={() => setInspectorOpen(false)}
          title="Collapse properties panel"
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <PanelRightClose className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">{renderBody()}</div>
    </aside>
  );
}
