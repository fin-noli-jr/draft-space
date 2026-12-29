'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { getAssetDefinition } from '@/assets';
import {
  MAGNETIC_ANGLE_DETENTS,
  OPENING_DEFAULTS,
  WALL_THICKNESS_BY_KIND,
} from '@/core/constants';
import {
  clampOpeningOffset,
  computeWallPolygons,
  createRectRoomPatch,
  createWallBetweenPoints,
  detectRooms,
  distanceBetween,
  findOpeningPositionOnWall,
  getWallLengthMm,
  getWallNormal,
  pointToSegmentDistance,
  polygonBounds,
  snapAngleDeg,
  snapAssetToWalls,
  snapPointToGrid,
  snapPointToWallGraph,
} from '@/core/geometry';
import { formatLength, roundMm } from '@/core/units';
import { useEditorStore } from '@/store/useEditorStore';
import { createEntityId, useProjectStore } from '@/store/useProjectStore';
import type {
  Level,
  PlacedAsset,
  Point2D,
  WallOpening,
  WallSegment,
} from '@/types/project';
import { Assets2DLayer } from './Assets2DLayer';
import { DimensionGuidesLayer } from './DimensionGuidesLayer';
import { DrawingPreviewLayer } from './DrawingPreviewLayer';
import { GhostLevelLayer } from './GhostLevelLayer';
import { GridAndLotLayer } from './GridAndLotLayer';
import { RoomsAndZonesLayer } from './RoomsAndZonesLayer';
import { WallsAndOpeningsLayer } from './WallsAndOpeningsLayer';
import {
  getScreenToMmScale,
  type DrawWallPreview,
  type PendingAssetPreview,
  type PendingOpeningPreview,
  type RectRoomPreview,
  type SnapIndicator,
  type ViewBoxState,
  type ZoneDrawPreview,
} from './types';

export interface BlueprintCanvasProps {
  className?: string;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

type ActiveDrag =
  | {
      kind: 'pan';
      startClientX: number;
      startClientY: number;
      startViewBox: ViewBoxState;
    }
  | {
      kind: 'node';
      nodeId: string;
      didStartUndo: boolean;
    }
  | {
      kind: 'wall';
      wallId: string;
      startNodeId: string;
      endNodeId: string;
      origStart: Point2D;
      origEnd: Point2D;
      normal: { nx: number; nz: number };
      startWorld: Point2D;
      didStartUndo: boolean;
    }
  | {
      kind: 'opening';
      openingId: string;
      wallId: string;
      openingWidth: number;
      didStartUndo: boolean;
    }
  | {
      kind: 'asset';
      assetId: string;
      offsetX: number;
      offsetZ: number;
      didStartUndo: boolean;
    }
  | {
      kind: 'rotate-asset';
      assetId: string;
      centerX: number;
      centerZ: number;
      didStartUndo: boolean;
    }
  | {
      kind: 'rect-room';
      cornerA: Point2D;
    };

const MIN_VIEW_WIDTH_MM = 1500;
const MAX_VIEW_WIDTH_MM = 80000;

function computeFitViewBox(
  level: Level | undefined,
  lotWidth: number,
  lotDepth: number,
  showLot: boolean,
  aspect: number,
): ViewBoxState {
  const safeAspect = Number.isFinite(aspect) && aspect > 0.1 ? aspect : 1.35;
  let minX = showLot ? -lotWidth / 2 : -6000;
  let maxX = showLot ? lotWidth / 2 : 6000;
  let minZ = showLot ? -lotDepth / 2 : -5000;
  let maxZ = showLot ? lotDepth / 2 : 5000;

  if (level) {
    const pts: Point2D[] = [];
    for (const n of Object.values(level.nodes)) pts.push({ x: n.x, z: n.z });
    for (const z of Object.values(level.floorZones)) pts.push(...z.points);
    for (const a of Object.values(level.assets)) {
      pts.push({ x: a.x - a.width / 2, z: a.z - a.depth / 2 });
      pts.push({ x: a.x + a.width / 2, z: a.z + a.depth / 2 });
    }
    if (pts.length > 0) {
      const b = polygonBounds(pts);
      if (showLot) {
        minX = Math.min(minX, b.minX);
        maxX = Math.max(maxX, b.maxX);
        minZ = Math.min(minZ, b.minZ);
        maxZ = Math.max(maxZ, b.maxZ);
      } else {
        minX = b.minX;
        maxX = b.maxX;
        minZ = b.minZ;
        maxZ = b.maxZ;
      }
    }
  }

  const pad = Math.max(1800, Math.max(maxX - minX, maxZ - minZ) * 0.16);
  const contentW = Math.max(4000, maxX - minX + pad * 2);
  const contentH = Math.max(4000, maxZ - minZ + pad * 2);
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  let width = contentW;
  let height = width / safeAspect;
  if (height < contentH) {
    height = contentH;
    width = height * safeAspect;
  }

  return {
    minX: cx - width / 2,
    minZ: cz - height / 2,
    width,
    height,
  };
}

function findNearestWall(
  level: Level,
  point: Point2D,
  maxDistMm: number,
): { wall: WallSegment; distance: number } | null {
  let best: { wall: WallSegment; distance: number } | null = null;
  for (const wall of Object.values(level.walls)) {
    const s = level.nodes[wall.startNodeId];
    const e = level.nodes[wall.endNodeId];
    if (!s || !e) continue;
    const hit = pointToSegmentDistance(point, s, e);
    if (hit.distance <= maxDistMm + wall.thickness / 2) {
      if (!best || hit.distance < best.distance) {
        best = { wall, distance: hit.distance };
      }
    }
  }
  return best;
}

export function BlueprintCanvas({ className = '', svgRef: externalSvgRef }: BlueprintCanvasProps) {
  const internalSvgRef = useRef<SVGSVGElement | null>(null);
  const svgRef = externalSvgRef ?? internalSvgRef;
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Stores
  const document = useProjectStore((s) => s.document);
  const moveNode = useProjectStore((s) => s.moveNode);
  const moveNodes = useProjectStore((s) => s.moveNodes);
  const updateOpening = useProjectStore((s) => s.updateOpening);
  const addOpening = useProjectStore((s) => s.addOpening);
  const addFloorZone = useProjectStore((s) => s.addFloorZone);
  const addAsset = useProjectStore((s) => s.addAsset);
  const updateAsset = useProjectStore((s) => s.updateAsset);
  const duplicateAsset = useProjectStore((s) => s.duplicateAsset);
  const replaceLevelGraph = useProjectStore((s) => s.replaceLevelGraph);
  const deleteSelection = useProjectStore((s) => s.deleteSelection);

  const toolMode = useEditorStore((s) => s.toolMode);
  const activeLevelId = useEditorStore((s) => s.activeLevelId);
  const selection = useEditorStore((s) => s.selection);
  const setSelection = useEditorStore((s) => s.setSelection);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const ghostFloorBelow = useEditorStore((s) => s.ghostFloorBelow);
  const activeWallKind = useEditorStore((s) => s.activeWallKind);
  const activeOpeningKind = useEditorStore((s) => s.activeOpeningKind);
  const activeAssetTypeId = useEditorStore((s) => s.activeAssetTypeId);
  const pendingOpeningSwing = useEditorStore((s) => s.pendingOpeningSwing);
  const pendingOpeningHinge = useEditorStore((s) => s.pendingOpeningHinge);
  const togglePendingOpeningSwing = useEditorStore((s) => s.togglePendingOpeningSwing);
  const isCutoutZoneMode = useEditorStore((s) => s.isCutoutZoneMode);
  const showDimensions = useEditorStore((s) => s.showDimensions);
  const showLot = useEditorStore((s) => s.showLot);
  const resetTool = useEditorStore((s) => s.resetTool);

  const activeLevel = useMemo(
    () => document.levels.find((l) => l.id === activeLevelId) ?? document.levels[0],
    [document.levels, activeLevelId],
  );

  const levelBelow = useMemo(() => {
    if (!ghostFloorBelow || !activeLevel || activeLevel.index <= 0) return null;
    return document.levels.find((l) => l.index === activeLevel.index - 1) ?? null;
  }, [ghostFloorBelow, activeLevel, document.levels]);

  const { settings } = document;

  // Derived geometry
  const wallPolygons = useMemo(
    () => (activeLevel ? computeWallPolygons(activeLevel) : {}),
    [activeLevel],
  );
  const detectedRooms = useMemo(
    () => (activeLevel ? detectRooms(activeLevel) : []),
    [activeLevel],
  );

  // Viewport state
  const [viewBox, setViewBox] = useState<ViewBoxState>({
    minX: -9000,
    minZ: -12000,
    width: 18000,
    height: 24000,
  });
  const [containerSize, setContainerSize] = useState({ width: 900, height: 640 });
  const hasAutoFittedRef = useRef<string | null>(null);

  // Tool & hover state
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredWallId, setHoveredWallId] = useState<string | null>(null);
  const [hoveredOpeningId, setHoveredOpeningId] = useState<string | null>(null);
  const [cursorWorld, setCursorWorld] = useState<Point2D | null>(null);
  const [snapIndicator, setSnapIndicator] = useState<SnapIndicator | null>(null);
  const [wallChainStart, setWallChainStart] = useState<Point2D | null>(null);
  const [wallPreview, setWallPreview] = useState<DrawWallPreview | null>(null);
  const [rectRoomPreview, setRectRoomPreview] = useState<RectRoomPreview | null>(null);
  const [zonePoints, setZonePoints] = useState<Point2D[]>([]);
  const [openingPreview, setOpeningPreview] = useState<PendingOpeningPreview | null>(null);
  const [assetPreview, setAssetPreview] = useState<PendingAssetPreview | null>(null);
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const activeDragRef = useRef<ActiveDrag | null>(null);
  const temporalPausedRef = useRef(false);

  const pauseTemporalOnce = useCallback(() => {
    if (!temporalPausedRef.current) {
      useProjectStore.temporal.getState().pause();
      temporalPausedRef.current = true;
    }
  }, []);

  const resumeTemporalIfNeeded = useCallback(() => {
    if (temporalPausedRef.current) {
      useProjectStore.temporal.getState().resume();
      temporalPausedRef.current = false;
    }
  }, []);

  useEffect(() => {
    return () => {
      resumeTemporalIfNeeded();
    };
  }, [resumeTemporalIfNeeded]);

  // Measure container & keep aspect ratio crisp on resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width <= 10 || rect.height <= 10) return;
      setContainerSize((prev) => {
        if (Math.abs(prev.width - rect.width) < 1 && Math.abs(prev.height - rect.height) < 1) {
          return prev;
        }
        return { width: rect.width, height: rect.height };
      });
      setViewBox((vb) => {
        const nextAspect = rect.width / rect.height;
        const cx = vb.minX + vb.width / 2;
        const cz = vb.minZ + vb.height / 2;
        const nextHeight = vb.width / nextAspect;
        return {
          minX: cx - vb.width / 2,
          minZ: cz - nextHeight / 2,
          width: vb.width,
          height: nextHeight,
        };
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fitToPlan = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    const aspect = rect && rect.height > 0 ? rect.width / rect.height : containerSize.width / Math.max(containerSize.height, 1);
    setViewBox(
      computeFitViewBox(
        activeLevel,
        settings.lot.width,
        settings.lot.depth,
        showLot && settings.lot.visible,
        aspect,
      ),
    );
  }, [activeLevel, settings.lot.width, settings.lot.depth, settings.lot.visible, showLot, containerSize]);

  // Auto-fit when switching to a brand new project document
  useEffect(() => {
    if (hasAutoFittedRef.current !== document.id) {
      hasAutoFittedRef.current = document.id;
      fitToPlan();
    }
  }, [document.id, fitToPlan]);

  // Clear transient draw states when tool or active level changes
  useEffect(() => {
    setWallChainStart(null);
    setWallPreview(null);
    setRectRoomPreview(null);
    setZonePoints([]);
    setOpeningPreview(null);
    setAssetPreview(null);
    setSnapIndicator(null);
  }, [toolMode, activeLevelId]);

  const mmPerPx = useMemo(() => {
    const w = Math.max(containerSize.width, 1);
    const h = Math.max(containerSize.height, 1);
    return Math.max(viewBox.width / w, viewBox.height / h);
  }, [viewBox.width, viewBox.height, containerSize]);

  // Convert client pointer position to exact world (x, z) mm
  const clientToWorld = useCallback(
    (clientX: number, clientY: number): Point2D => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, z: 0 };
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return { x: 0, z: 0 };
      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;
      return {
        x: roundMm(viewBox.minX + nx * viewBox.width),
        z: roundMm(viewBox.minZ + ny * viewBox.height),
      };
    },
    [svgRef, viewBox],
  );

  // Zoom around a given screen anchor
  const zoomAtClientPoint = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      const svg = svgRef.current;
      const rect = svg?.getBoundingClientRect();
      const fx =
        rect && rect.width > 0 && clientX !== undefined
          ? (clientX - rect.left) / rect.width
          : 0.5;
      const fy =
        rect && rect.height > 0 && clientY !== undefined
          ? (clientY - rect.top) / rect.height
          : 0.5;

      setViewBox((vb) => {
        const aspect = vb.width / Math.max(vb.height, 1);
        const targetW = Math.max(MIN_VIEW_WIDTH_MM, Math.min(MAX_VIEW_WIDTH_MM, vb.width * factor));
        const targetH = targetW / aspect;
        const anchorX = vb.minX + fx * vb.width;
        const anchorZ = vb.minZ + fy * vb.height;
        return {
          minX: anchorX - fx * targetW,
          minZ: anchorZ - fy * targetH,
          width: targetW,
          height: targetH,
        };
      });
    },
    [svgRef],
  );

  // Snap helper for draw-wall chained segment with magnetic angle snap
  const computeDrawWallTarget = useCallback(
    (rawWorld: Point2D, start: Point2D | null, freeAngle: boolean) => {
      if (!activeLevel) return { pt: rawWorld, snap: null as SnapIndicator | null, angleDeg: 0, lengthMm: 0 };
      const nodeSnapTol = Math.max(180, 14 * mmPerPx);
      const wallSnapTol = Math.max(140, 10 * mmPerPx);
      const alignSnapTol = Math.max(140, 10 * mmPerPx);

      const snapped = snapPointToWallGraph(activeLevel, rawWorld, settings.gridSnapMm, {
        nodeSnapMm: nodeSnapTol,
        wallSnapMm: wallSnapTol,
        alignSnapMm: alignSnapTol,
      });

      let target: Point2D = { x: snapped.x, z: snapped.z };
      let angleDeg = 0;

      if (start) {
        const dx = target.x - start.x;
        const dz = target.z - start.z;
        const rawLen = Math.hypot(dx, dz);
        const rawAngle = (Math.atan2(dz, dx) * 180) / Math.PI;
        if (
          !freeAngle &&
          settings.angleSnapDeg > 0 &&
          snapped.snappedTo !== 'node' &&
          snapped.snappedTo !== 'wall' &&
          rawLen > 50
        ) {
          const snappedAngle = snapAngleDeg(
            rawAngle,
            settings.angleSnapDeg,
            [...MAGNETIC_ANGLE_DETENTS],
          );
          const rad = (snappedAngle * Math.PI) / 180;
          const snappedLen =
            Math.round(rawLen / Math.max(settings.gridSnapMm, 10)) *
            Math.max(settings.gridSnapMm, 10);
          target = {
            x: roundMm(start.x + Math.cos(rad) * snappedLen),
            z: roundMm(start.z + Math.sin(rad) * snappedLen),
          };
          angleDeg = ((snappedAngle % 360) + 360) % 360;
        } else {
          angleDeg = ((rawAngle % 360) + 360) % 360;
        }
      }

      const lengthMm = start ? Math.round(distanceBetween(start, target)) : 0;
      return { pt: target, snap: snapped, angleDeg, lengthMm };
    },
    [activeLevel, mmPerPx, settings.gridSnapMm, settings.angleSnapDeg],
  );

  // Close current floor zone polygon
  const commitZonePolygon = useCallback(
    (pts: Point2D[]) => {
      if (!activeLevel || pts.length < 3) {
        setZonePoints([]);
        return;
      }
      addFloorZone(activeLevel.id, {
        id: createEntityId('zone'),
        name: isCutoutZoneMode ? 'Stairwell Void' : 'Floor Zone',
        points: pts,
        isCutout: isCutoutZoneMode,
        elevationOffsetMm: 0,
        material: isCutoutZoneMode
          ? { preset: 'concrete', color: '#E2E8F0' }
          : { preset: 'wood', color: '#C8A37A' },
      });
      setZonePoints([]);
    },
    [activeLevel, addFloorZone, isCutoutZoneMode],
  );

  // Place an asset helper (shared by click-place & drag-and-drop)
  const placeNewAssetAt = useCallback(
    (assetTypeId: string, worldPt: Point2D) => {
      if (!activeLevel) return;
      const def = getAssetDefinition(assetTypeId);
      if (!def) return;
      const gridPt = snapPointToGrid(worldPt, settings.gridSnapMm);
      const wallSnap = def.wallSnap ?? 'none';
      const snapped = snapAssetToWalls(
        activeLevel,
        gridPt,
        def.defaultDepth,
        wallSnap,
        0,
        Math.max(450, def.defaultDepth * 0.8),
      );
      const newId = createEntityId('asset');
      const newAsset: PlacedAsset = {
        id: newId,
        assetTypeId: def.id,
        x: roundMm(snapped.x),
        z: roundMm(snapped.z),
        elevationMm: def.defaultElevationMm,
        rotationDeg: snapped.rotationDeg,
        width: def.defaultWidth,
        depth: def.defaultDepth,
        height: def.defaultHeight,
        materials: Object.fromEntries(
          Object.entries(def.defaultMaterials).map(([k, v]) => [k, { ...v }]),
        ),
        params:
          def.params.length > 0
            ? Object.fromEntries(def.params.map((p) => [p.id, p.default]))
            : undefined,
      };
      addAsset(activeLevel.id, newAsset);
      setSelection({ kind: 'asset', id: newId, levelId: activeLevel.id });
    },
    [activeLevel, settings.gridSnapMm, addAsset, setSelection],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const isEditable = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isEditable(e.target)) {
        setIsSpaceHeld(true);
      }

      if (isEditable(e.target)) return;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          useProjectStore.temporal.getState().redo();
        } else {
          useProjectStore.temporal.getState().undo();
        }
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        useProjectStore.temporal.getState().redo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'd') {
        if (selection?.kind === 'asset') {
          e.preventDefault();
          const newId = duplicateAsset(selection.levelId, selection.id);
          if (newId) setSelection({ kind: 'asset', id: newId, levelId: selection.levelId });
        }
        return;
      }

      if (e.key === 'Escape') {
        if (wallChainStart) {
          setWallChainStart(null);
          setWallPreview(null);
        } else if (zonePoints.length > 0) {
          setZonePoints([]);
        } else if (toolMode !== 'select') {
          resetTool();
        } else {
          clearSelection();
        }
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selection) {
        e.preventDefault();
        deleteSelection(selection);
        clearSelection();
        return;
      }

      if (e.key.toLowerCase() === 'f') {
        if (toolMode === 'place-opening') {
          togglePendingOpeningSwing();
        } else if (selection?.kind === 'opening' && activeLevel) {
          const op = activeLevel.openings[selection.id];
          if (op) {
            updateOpening(activeLevel.id, op.id, {
              swingSide: op.swingSide === 'left' ? 'right' : 'left',
            });
          }
        }
        return;
      }

      if (e.key.toLowerCase() === 'r' && selection?.kind === 'asset' && activeLevel) {
        const asset = activeLevel.assets[selection.id];
        if (asset && !asset.locked) {
          const step = e.shiftKey ? 15 : 90;
          updateAsset(activeLevel.id, asset.id, {
            rotationDeg: (asset.rotationDeg + step) % 360,
          });
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setIsSpaceHeld(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    selection,
    toolMode,
    wallChainStart,
    zonePoints.length,
    activeLevel,
    duplicateAsset,
    setSelection,
    resetTool,
    clearSelection,
    deleteSelection,
    togglePendingOpeningSwing,
    updateOpening,
    updateAsset,
  ]);

  // Pointer wheel zoom (non-passive so we can preventDefault cleanly)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.12 : 1 / 1.12;
      zoomAtClientPoint(factor, e.clientX, e.clientY);
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [svgRef, zoomAtClientPoint]);

  // Pointer down on background SVG
  const handleBackgroundPointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!activeLevel) return;

      // Middle-mouse, right-mouse, or Space+left -> pan
      if (e.button === 1 || e.button === 2 || (isSpaceHeld && e.button === 0)) {
        e.preventDefault();
        activeDragRef.current = {
          kind: 'pan',
          startClientX: e.clientX,
          startClientY: e.clientY,
          startViewBox: viewBox,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }

      if (e.button !== 0) return;

      const rawWorld = clientToWorld(e.clientX, e.clientY);

      if (toolMode === 'select') {
        clearSelection();
        return;
      }

      if (toolMode === 'draw-wall') {
        const { pt } = computeDrawWallTarget(rawWorld, wallChainStart, e.altKey);
        if (!wallChainStart) {
          setWallChainStart(pt);
          setWallPreview(null);
        } else if (distanceBetween(wallChainStart, pt) >= 100) {
          const patch = createWallBetweenPoints(activeLevel, wallChainStart, pt, activeWallKind, {
            thickness: WALL_THICKNESS_BY_KIND[activeWallKind],
            snapNodeDistMm: Math.max(180, 12 * mmPerPx),
          });
          replaceLevelGraph(activeLevel.id, patch);
          setWallChainStart(pt);
          setWallPreview(null);
        }
        return;
      }

      if (toolMode === 'draw-rect-room') {
        const snapped = snapPointToWallGraph(activeLevel, rawWorld, settings.gridSnapMm, {
          nodeSnapMm: Math.max(180, 12 * mmPerPx),
        });
        const cornerA = { x: snapped.x, z: snapped.z };
        activeDragRef.current = { kind: 'rect-room', cornerA };
        setRectRoomPreview({ cornerA, cornerB: cornerA, wallKind: activeWallKind });
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }

      if (toolMode === 'place-opening' && openingPreview) {
        const spec = OPENING_DEFAULTS[activeOpeningKind];
        const newId = createEntityId('opn');
        const opening: WallOpening = {
          id: newId,
          wallId: openingPreview.wallId,
          kind: activeOpeningKind,
          offsetMm: openingPreview.offsetMm,
          width: openingPreview.width,
          height: spec.height,
          sillHeight: spec.sillHeight,
          swingSide: pendingOpeningSwing,
          hingeEnd: pendingOpeningHinge,
          frameMaterial: { ...spec.frameMaterial },
          panelMaterial: { ...spec.panelMaterial },
        };
        addOpening(activeLevel.id, opening);
        setSelection({ kind: 'opening', id: newId, levelId: activeLevel.id });
        return;
      }

      if (toolMode === 'draw-zone') {
        const pt = snapPointToGrid(rawWorld, settings.gridSnapMm);
        if (zonePoints.length >= 3 && distanceBetween(pt, zonePoints[0]) < Math.max(250, 16 * mmPerPx)) {
          commitZonePolygon(zonePoints);
        } else {
          setZonePoints((prev) => {
            const last = prev[prev.length - 1];
            if (last && distanceBetween(last, pt) < 20) return prev;
            return [...prev, pt];
          });
        }
        return;
      }

      if (toolMode === 'place-asset' && activeAssetTypeId) {
        placeNewAssetAt(activeAssetTypeId, rawWorld);
      }
    },
    [
      activeLevel,
      isSpaceHeld,
      viewBox,
      clientToWorld,
      toolMode,
      clearSelection,
      computeDrawWallTarget,
      wallChainStart,
      activeWallKind,
      mmPerPx,
      replaceLevelGraph,
      settings.gridSnapMm,
      openingPreview,
      activeOpeningKind,
      pendingOpeningSwing,
      pendingOpeningHinge,
      addOpening,
      setSelection,
      zonePoints,
      commitZonePolygon,
      activeAssetTypeId,
      placeNewAssetAt,
    ],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!activeLevel) return;
      const drag = activeDragRef.current;

      if (drag?.kind === 'pan') {
        const scale = getScreenToMmScale(svgRef.current, drag.startViewBox);
        const dx = (e.clientX - drag.startClientX) * scale;
        const dz = (e.clientY - drag.startClientY) * scale;
        setViewBox({
          ...drag.startViewBox,
          minX: drag.startViewBox.minX - dx,
          minZ: drag.startViewBox.minZ - dz,
        });
        return;
      }

      const rawWorld = clientToWorld(e.clientX, e.clientY);
      setCursorWorld(rawWorld);

      if (drag?.kind === 'node') {
        const snapped = snapPointToWallGraph(activeLevel, rawWorld, settings.gridSnapMm, {
          nodeSnapMm: Math.max(160, 12 * mmPerPx),
          alignSnapMm: Math.max(140, 10 * mmPerPx),
          excludeNodeIds: [drag.nodeId],
        });
        setSnapIndicator(snapped);
        if (drag.didStartUndo) {
          pauseTemporalOnce();
        } else {
          drag.didStartUndo = true;
        }
        moveNode(activeLevel.id, drag.nodeId, snapped.x, snapped.z);
        return;
      }

      if (drag?.kind === 'wall') {
        // Project displacement onto wall normal to resize adjacent rooms smoothly
        const vx = rawWorld.x - drag.startWorld.x;
        const vz = rawWorld.z - drag.startWorld.z;
        const proj = vx * drag.normal.nx + vz * drag.normal.nz;
        const step = Math.max(settings.gridSnapMm, 10);
        const snappedProj = e.altKey ? Math.round(proj) : Math.round(proj / step) * step;
        if (drag.didStartUndo) {
          pauseTemporalOnce();
        } else {
          drag.didStartUndo = true;
        }
        moveNodes(activeLevel.id, [
          {
            id: drag.startNodeId,
            x: roundMm(drag.origStart.x + drag.normal.nx * snappedProj),
            z: roundMm(drag.origStart.z + drag.normal.nz * snappedProj),
          },
          {
            id: drag.endNodeId,
            x: roundMm(drag.origEnd.x + drag.normal.nx * snappedProj),
            z: roundMm(drag.origEnd.z + drag.normal.nz * snappedProj),
          },
        ]);
        return;
      }

      if (drag?.kind === 'opening') {
        const pos = findOpeningPositionOnWall(activeLevel, drag.wallId, rawWorld, drag.openingWidth);
        if (pos !== null) {
          if (drag.didStartUndo) {
            pauseTemporalOnce();
          } else {
            drag.didStartUndo = true;
          }
          updateOpening(activeLevel.id, drag.openingId, { offsetMm: pos });
        }
        return;
      }

      if (drag?.kind === 'asset') {
        const asset = activeLevel.assets[drag.assetId];
        if (!asset || asset.locked) return;
        const def = getAssetDefinition(asset.assetTypeId);
        const basePt = { x: rawWorld.x - drag.offsetX, z: rawWorld.z - drag.offsetZ };
        const gridPt = e.altKey ? basePt : snapPointToGrid(basePt, settings.gridSnapMm);
        const snapped =
          !e.altKey && def?.wallSnap && def.wallSnap !== 'none'
            ? snapAssetToWalls(
                activeLevel,
                gridPt,
                asset.depth,
                def.wallSnap,
                asset.rotationDeg,
                Math.max(380, asset.depth * 0.65),
              )
            : { x: gridPt.x, z: gridPt.z, rotationDeg: asset.rotationDeg };
        if (drag.didStartUndo) {
          pauseTemporalOnce();
        } else {
          drag.didStartUndo = true;
        }
        updateAsset(activeLevel.id, asset.id, {
          x: roundMm(snapped.x),
          z: roundMm(snapped.z),
          rotationDeg: snapped.rotationDeg,
        });
        return;
      }

      if (drag?.kind === 'rotate-asset') {
        const asset = activeLevel.assets[drag.assetId];
        if (!asset || asset.locked) return;
        // Handle sits on local +Z front face; Three.js +Y rotation maps (0,0,1) -> (sin θ, 0, cos θ).
        const rawDeg = (Math.atan2(rawWorld.x - drag.centerX, rawWorld.z - drag.centerZ) * 180) / Math.PI;
        const finalDeg = e.altKey
          ? ((rawDeg % 360) + 360) % 360
          : ((snapAngleDeg(rawDeg, 15, [0, 45, 90, 135, 180, 225, 270, 315]) % 360) + 360) % 360;
        if (drag.didStartUndo) {
          pauseTemporalOnce();
        } else {
          drag.didStartUndo = true;
        }
        updateAsset(activeLevel.id, asset.id, { rotationDeg: Math.round(finalDeg) });
        return;
      }

      if (drag?.kind === 'rect-room') {
        const snapped = snapPointToWallGraph(activeLevel, rawWorld, settings.gridSnapMm, {
          nodeSnapMm: Math.max(180, 12 * mmPerPx),
        });
        setSnapIndicator(snapped);
        setRectRoomPreview({
          cornerA: drag.cornerA,
          cornerB: { x: snapped.x, z: snapped.z },
          wallKind: activeWallKind,
        });
        return;
      }

      // Hover previews for active drawing/placement tools
      if (toolMode === 'draw-wall') {
        const { pt, snap, angleDeg, lengthMm } = computeDrawWallTarget(
          rawWorld,
          wallChainStart,
          e.altKey,
        );
        setSnapIndicator(snap);
        if (wallChainStart) {
          setWallPreview({
            start: wallChainStart,
            end: pt,
            lengthMm,
            angleDeg,
            wallKind: activeWallKind,
          });
        }
        return;
      }

      if (toolMode === 'draw-rect-room') {
        const snapped = snapPointToWallGraph(activeLevel, rawWorld, settings.gridSnapMm, {
          nodeSnapMm: Math.max(180, 12 * mmPerPx),
        });
        setSnapIndicator(snapped);
        return;
      }

      if (toolMode === 'place-opening') {
        const nearest = findNearestWall(activeLevel, rawWorld, Math.max(350, 18 * mmPerPx));
        if (!nearest) {
          setOpeningPreview(null);
          return;
        }
        const spec = OPENING_DEFAULTS[activeOpeningKind];
        const wallLen = getWallLengthMm(activeLevel, nearest.wall);
        const clampedWidth = Math.min(spec.width, Math.max(400, wallLen - 200));
        const pos = findOpeningPositionOnWall(activeLevel, nearest.wall.id, rawWorld, clampedWidth);
        if (pos === null) {
          setOpeningPreview(null);
          return;
        }
        const offsetMm = clampOpeningOffset(wallLen, clampedWidth, pos);
        setOpeningPreview({
          wallId: nearest.wall.id,
          offsetMm,
          width: clampedWidth,
          leftClearanceMm: Math.round(offsetMm),
          rightClearanceMm: Math.round(wallLen - (offsetMm + clampedWidth)),
          swingSide: pendingOpeningSwing,
          hingeEnd: pendingOpeningHinge,
        });
        return;
      }

      if (toolMode === 'place-asset' && activeAssetTypeId) {
        const def = getAssetDefinition(activeAssetTypeId);
        if (!def) {
          setAssetPreview(null);
          return;
        }
        const gridPt = snapPointToGrid(rawWorld, settings.gridSnapMm);
        const snapped = snapAssetToWalls(
          activeLevel,
          gridPt,
          def.defaultDepth,
          def.wallSnap ?? 'none',
          0,
          Math.max(450, def.defaultDepth * 0.8),
        );
        setAssetPreview({
          assetTypeId: def.id,
          x: snapped.x,
          z: snapped.z,
          rotationDeg: snapped.rotationDeg,
          width: def.defaultWidth,
          depth: def.defaultDepth,
          snappedWallId: snapped.snappedWallId,
        });
      }
    },
    [
      activeLevel,
      svgRef,
      clientToWorld,
      settings.gridSnapMm,
      mmPerPx,
      pauseTemporalOnce,
      moveNode,
      moveNodes,
      updateOpening,
      updateAsset,
      activeWallKind,
      toolMode,
      computeDrawWallTarget,
      wallChainStart,
      activeOpeningKind,
      pendingOpeningSwing,
      pendingOpeningHinge,
      activeAssetTypeId,
    ],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const drag = activeDragRef.current;
      activeDragRef.current = null;
      resumeTemporalIfNeeded();

      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      if (drag?.kind === 'rect-room' && activeLevel && rectRoomPreview) {
        const w = Math.abs(rectRoomPreview.cornerB.x - rectRoomPreview.cornerA.x);
        const d = Math.abs(rectRoomPreview.cornerB.z - rectRoomPreview.cornerA.z);
        if (w >= 400 && d >= 400) {
          const patch = createRectRoomPatch(
            activeLevel,
            rectRoomPreview.cornerA,
            rectRoomPreview.cornerB,
            activeWallKind,
            { thickness: WALL_THICKNESS_BY_KIND[activeWallKind] },
          );
          replaceLevelGraph(activeLevel.id, patch);
        }
        setRectRoomPreview(null);
      }
      setSnapIndicator(null);
    },
    [activeLevel, rectRoomPreview, activeWallKind, replaceLevelGraph, resumeTemporalIfNeeded],
  );

  const handleDoubleClick = useCallback(() => {
    if (toolMode === 'draw-wall') {
      setWallChainStart(null);
      setWallPreview(null);
    } else if (toolMode === 'draw-zone' && zonePoints.length >= 3) {
      commitZonePolygon(zonePoints);
    }
  }, [toolMode, zonePoints, commitZonePolygon]);

  // Drag-and-drop from Asset Catalog Sidebar
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.types.includes('application/x-draftspace-asset')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      setIsDragOver(true);
    }
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      setIsDragOver(false);
      const assetTypeId = e.dataTransfer.getData('application/x-draftspace-asset');
      if (!assetTypeId) return;
      e.preventDefault();
      const worldPt = clientToWorld(e.clientX, e.clientY);
      placeNewAssetAt(assetTypeId, worldPt);
    },
    [clientToWorld, placeNewAssetAt],
  );

  // Layer pointer handlers
  const handleWallPointerDown = useCallback(
    (e: React.PointerEvent, wall: WallSegment) => {
      if (!activeLevel) return;
      setSelection({ kind: 'wall', id: wall.id, levelId: activeLevel.id });
      const s = activeLevel.nodes[wall.startNodeId];
      const end = activeLevel.nodes[wall.endNodeId];
      if (!s || !end) return;
      activeDragRef.current = {
        kind: 'wall',
        wallId: wall.id,
        startNodeId: wall.startNodeId,
        endNodeId: wall.endNodeId,
        origStart: { x: s.x, z: s.z },
        origEnd: { x: end.x, z: end.z },
        normal: getWallNormal(activeLevel, wall),
        startWorld: clientToWorld(e.clientX, e.clientY),
        didStartUndo: false,
      };
      svgRef.current?.setPointerCapture(e.pointerId);
    },
    [activeLevel, setSelection, clientToWorld, svgRef],
  );

  const handleNodePointerDown = useCallback(
    (e: React.PointerEvent, nodeId: string) => {
      if (!activeLevel) return;
      setSelection({ kind: 'node', id: nodeId, levelId: activeLevel.id });
      activeDragRef.current = { kind: 'node', nodeId, didStartUndo: false };
      svgRef.current?.setPointerCapture(e.pointerId);
    },
    [activeLevel, setSelection, svgRef],
  );

  const handleOpeningPointerDown = useCallback(
    (e: React.PointerEvent, opening: WallOpening) => {
      if (!activeLevel) return;
      setSelection({ kind: 'opening', id: opening.id, levelId: activeLevel.id });
      activeDragRef.current = {
        kind: 'opening',
        openingId: opening.id,
        wallId: opening.wallId,
        openingWidth: opening.width,
        didStartUndo: false,
      };
      svgRef.current?.setPointerCapture(e.pointerId);
    },
    [activeLevel, setSelection, svgRef],
  );

  const handleAssetPointerDown = useCallback(
    (e: React.PointerEvent, asset: PlacedAsset) => {
      if (!activeLevel) return;
      setSelection({ kind: 'asset', id: asset.id, levelId: activeLevel.id });
      if (asset.locked) return;
      const worldPt = clientToWorld(e.clientX, e.clientY);
      activeDragRef.current = {
        kind: 'asset',
        assetId: asset.id,
        offsetX: worldPt.x - asset.x,
        offsetZ: worldPt.z - asset.z,
        didStartUndo: false,
      };
      svgRef.current?.setPointerCapture(e.pointerId);
    },
    [activeLevel, setSelection, clientToWorld, svgRef],
  );

  const handleAssetRotateStart = useCallback(
    (e: React.PointerEvent, asset: PlacedAsset) => {
      if (!activeLevel || asset.locked) return;
      setSelection({ kind: 'asset', id: asset.id, levelId: activeLevel.id });
      activeDragRef.current = {
        kind: 'rotate-asset',
        assetId: asset.id,
        centerX: asset.x,
        centerZ: asset.z,
        didStartUndo: false,
      };
      svgRef.current?.setPointerCapture(e.pointerId);
    },
    [activeLevel, setSelection, svgRef],
  );

  const cursorClass = isSpaceHeld
    ? 'cursor-grab active:cursor-grabbing'
    : toolMode === 'select'
      ? 'cursor-default'
      : 'cursor-crosshair';

  const zonePreview: ZoneDrawPreview | null =
    toolMode === 'draw-zone' && zonePoints.length > 0
      ? {
          points: zonePoints,
          cursor: cursorWorld ? snapPointToGrid(cursorWorld, settings.gridSnapMm) : null,
          isCutout: isCutoutZoneMode,
        }
      : null;

  if (!activeLevel) return null;

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden bg-slate-50 select-none ${
        isDragOver ? 'ring-2 ring-inset ring-blue-500' : ''
      } ${className}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <svg
        ref={svgRef}
        data-draftspace-blueprint="true"
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`${Math.round(viewBox.minX)} ${Math.round(viewBox.minZ)} ${Math.round(viewBox.width)} ${Math.round(viewBox.height)}`}
        className={`block h-full w-full touch-none ${cursorClass}`}
        onPointerDown={handleBackgroundPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onContextMenu={(e) => e.preventDefault()}
      >
        <GridAndLotLayer
          viewBox={viewBox}
          displayUnit={settings.displayUnit}
          gridSnapMm={settings.gridSnapMm}
          lot={settings.lot}
          showLot={showLot}
          mmPerPx={mmPerPx}
        />

        {levelBelow && <GhostLevelLayer levelBelow={levelBelow} mmPerPx={mmPerPx} />}

        <RoomsAndZonesLayer
          level={activeLevel}
          rooms={detectedRooms}
          displayUnit={settings.displayUnit}
          selection={selection}
          toolMode={toolMode}
          mmPerPx={mmPerPx}
          onSelectRoom={(cycleKey) =>
            setSelection({ kind: 'room', id: cycleKey, levelId: activeLevel.id })
          }
          onSelectZone={(zoneId) =>
            setSelection({ kind: 'zone', id: zoneId, levelId: activeLevel.id })
          }
        />

        <Assets2DLayer
          level={activeLevel}
          selection={selection}
          toolMode={toolMode}
          mmPerPx={mmPerPx}
          onAssetPointerDown={handleAssetPointerDown}
          onAssetRotateStart={handleAssetRotateStart}
        />

        <WallsAndOpeningsLayer
          level={activeLevel}
          wallPolygons={wallPolygons}
          selection={selection}
          toolMode={toolMode}
          mmPerPx={mmPerPx}
          hoveredNodeId={hoveredNodeId}
          hoveredWallId={hoveredWallId}
          hoveredOpeningId={hoveredOpeningId}
          onWallPointerDown={handleWallPointerDown}
          onNodePointerDown={handleNodePointerDown}
          onOpeningPointerDown={handleOpeningPointerDown}
          onHoverWall={setHoveredWallId}
          onHoverNode={setHoveredNodeId}
          onHoverOpening={setHoveredOpeningId}
        />

        {showDimensions && (
          <DimensionGuidesLayer
            level={activeLevel}
            wallPolygons={wallPolygons}
            displayUnit={settings.displayUnit}
            dimensionRef={settings.dimensionRef}
            selection={selection}
            hoveredOpeningId={hoveredOpeningId}
            mmPerPx={mmPerPx}
          />
        )}

        <DrawingPreviewLayer
          level={activeLevel}
          viewBox={viewBox}
          displayUnit={settings.displayUnit}
          mmPerPx={mmPerPx}
          snap={snapIndicator}
          wallPreview={wallPreview}
          rectRoomPreview={rectRoomPreview}
          zonePreview={zonePreview}
          openingPreview={openingPreview}
          activeOpeningKind={activeOpeningKind}
          assetPreview={assetPreview}
        />
      </svg>

      {/* Active level subtle pill badge (top-left) */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
        <span className="rounded-md border border-slate-200/90 bg-white/90 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-slate-700 shadow-sm backdrop-blur-sm">
          {activeLevel.name}
          {activeLevel.kind === 'rooftop' ? ' • Open Deck' : ''}
        </span>
        {levelBelow && (
          <span className="rounded-md border border-sky-200 bg-sky-50/90 px-2 py-1 text-[10px] font-medium text-sky-700 backdrop-blur-sm">
            Ghost: {levelBelow.name}
          </span>
        )}
      </div>

      {/* Opening clearance hint while hovering in place-opening mode */}
      {toolMode === 'place-opening' && openingPreview && (
        <div className="pointer-events-none absolute right-3 top-3 rounded-md border border-blue-200 bg-white/95 px-2.5 py-1 font-mono text-[11px] text-slate-700 shadow-sm backdrop-blur-sm">
          L: {formatLength(openingPreview.leftClearanceMm, settings.displayUnit)} · R:{' '}
          {formatLength(openingPreview.rightClearanceMm, settings.displayUnit)} ·{' '}
          <span className="font-sans font-medium text-blue-600">Press F to flip swing</span>
        </div>
      )}

      {/* Floating zoom & fit controls (bottom-left) */}
      <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur-sm">
        <button
          type="button"
          onClick={() => zoomAtClientPoint(1 / 1.25)}
          title="Zoom In"
          aria-label="Zoom In"
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => zoomAtClientPoint(1.25)}
          title="Zoom Out"
          aria-label="Zoom Out"
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <div className="mx-0.5 h-4 w-px bg-slate-200" />
        <button
          type="button"
          onClick={fitToPlan}
          title="Fit Plan / Lot to View"
          aria-label="Fit Plan to View"
          className="flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          Fit
        </button>
      </div>

      {/* Live cursor world coordinates readout (bottom-right) */}
      {cursorWorld && (
        <div className="pointer-events-none absolute bottom-3 right-3 rounded-md border border-slate-200/80 bg-white/90 px-2 py-1 font-mono text-[10px] tabular-nums text-slate-500 shadow-sm backdrop-blur-sm">
          X {formatLength(cursorWorld.x, settings.displayUnit)} · Z{' '}
          {formatLength(cursorWorld.z, settings.displayUnit)}
        </div>
      )}
    </div>
  );
}

export default BlueprintCanvas;
