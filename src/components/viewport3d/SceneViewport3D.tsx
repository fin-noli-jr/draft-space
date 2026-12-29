'use client';

import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from 'react';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { getAssetDefinition } from '@/assets';
import { DEFAULT_SUN_HOUR } from '@/core/constants';
import { snapAssetToWalls, snapPointToGrid } from '@/core/geometry';
import { formatSunHour, roundMm } from '@/core/units';
import { createEntityId, useEditorStore, useProjectStore } from '@/store';
import type { Level, PlacedAsset, SelectionRef } from '@/types';
import { CameraController3D } from './CameraController3D';
import { LevelGroup3D } from './LevelGroup3D';
import { SunAndEnvironment } from './SunAndEnvironment';

// ---------------------------------------------------------------------------
// WebGL Error Boundary
// ---------------------------------------------------------------------------

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ViewportErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'WebGL rendering context could not be initialized.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 px-6 text-center text-slate-700">
          <div className="max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900">3D View Unavailable</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              {this.state.message}
            </p>
            <p className="mt-3 text-[11px] text-slate-400">
              You can keep designing in the 2D Blueprint view or try enabling hardware acceleration.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---------------------------------------------------------------------------
// Bridge to expose R3F camera & renderer for DOM drag-and-drop projection
// ---------------------------------------------------------------------------

interface ViewportBridgeRef {
  camera: THREE.Camera | null;
  domElement: HTMLCanvasElement | null;
}

function SceneBridge({ bridgeRef }: { bridgeRef: React.MutableRefObject<ViewportBridgeRef> }) {
  const { camera, gl } = useThree();
  useEffect(() => {
    bridgeRef.current = { camera, domElement: gl.domElement };
    return () => {
      bridgeRef.current = { camera: null, domElement: null };
    };
  }, [camera, gl, bridgeRef]);
  return null;
}

// ---------------------------------------------------------------------------
// Helper to compute overall building bounding box for camera auto-framing
// ---------------------------------------------------------------------------

function computeBuildingBounds(levels: Level[]) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let maxY = 2800;

  for (const level of levels) {
    for (const node of Object.values(level.nodes)) {
      if (node.x < minX) minX = node.x;
      if (node.x > maxX) maxX = node.x;
      if (node.z < minZ) minZ = node.z;
      if (node.z > maxZ) maxZ = node.z;
    }
    for (const asset of Object.values(level.assets)) {
      const hw = asset.width / 2;
      const hd = asset.depth / 2;
      if (asset.x - hw < minX) minX = asset.x - hw;
      if (asset.x + hw > maxX) maxX = asset.x + hw;
      if (asset.z - hd < minZ) minZ = asset.z - hd;
      if (asset.z + hd > maxZ) maxZ = asset.z + hd;
    }
    const levelTop = level.elevation + level.wallHeight;
    if (levelTop > maxY) maxY = levelTop;
  }

  if (!Number.isFinite(minX)) {
    return { centerX: 0, centerY: 1.4, centerZ: 0, radius: 7.5 };
  }

  const widthM = Math.max(4, (maxX - minX) / 1000);
  const depthM = Math.max(4, (maxZ - minZ) / 1000);
  const heightM = Math.max(2.6, maxY / 1000);

  return {
    centerX: (minX + maxX) / 2000,
    centerY: heightM * 0.48,
    centerZ: (minZ + maxZ) / 2000,
    radius: Math.max(widthM, depthM) * 0.65 + heightM * 0.2,
  };
}

// ---------------------------------------------------------------------------
// Active Drag State
// ---------------------------------------------------------------------------

interface ActiveAssetDrag {
  assetId: string;
  levelId: string;
  offsetX: number; // world meters
  offsetZ: number; // world meters
  planeY: number; // world meters
  depthMm: number;
  wallSnap: 'back-flush' | 'center' | 'none';
  startRotationDeg: number;
  moved: boolean;
}

// ---------------------------------------------------------------------------
// Inner 3D Scene (inside <Canvas>)
// ---------------------------------------------------------------------------

interface SceneContentsProps {
  bridgeRef: React.MutableRefObject<ViewportBridgeRef>;
  dragPreview: {
    assetId: string;
    x: number;
    z: number;
    rotationDeg: number;
  } | null;
  isDraggingAsset: boolean;
  onAssetDragStart: (e: ThreeEvent<PointerEvent>, asset: PlacedAsset) => void;
  teleportTarget: THREE.Vector3 | null;
  onFloorDoubleClick: (point: THREE.Vector3) => void;
  onTeleportComplete: () => void;
}

function SceneContents({
  bridgeRef,
  dragPreview,
  isDraggingAsset,
  onAssetDragStart,
  teleportTarget,
  onFloorDoubleClick,
  onTeleportComplete,
}: SceneContentsProps) {
  const doc = useProjectStore((s) => s.document);
  const activeLevelId = useEditorStore((s) => s.activeLevelId);
  const selection = useEditorStore((s) => s.selection);
  const setSelection = useEditorStore((s) => s.setSelection);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const cameraMode = useEditorStore((s) => s.cameraMode);
  const viewCutaway = useEditorStore((s) => s.viewCutaway);
  const eyeHeightMm = useEditorStore((s) => s.eyeHeightMm);
  const showLot = useEditorStore((s) => s.showLot);
  const showCeilings = useEditorStore((s) => s.showCeilings);
  const sunPreviewHour = useEditorStore((s) => s.sunPreviewHour);

  const sunHour = sunPreviewHour ?? doc.settings.sunHour ?? DEFAULT_SUN_HOUR;

  const activeIndex = useMemo(() => {
    const idx = doc.levels.findIndex((l) => l.id === activeLevelId);
    return idx >= 0 ? idx : 0;
  }, [doc.levels, activeLevelId]);

  const activeLevel = doc.levels[activeIndex] ?? doc.levels[0];

  // Determine which levels render based on cutaway mode
  const renderedLevels = useMemo(() => {
    if (!activeLevel) return [];
    if (viewCutaway === 'isolate') {
      return [
        {
          level: activeLevel,
          elevationOverrideM: 0,
          showCeiling: false,
          isActive: true,
        },
      ];
    }
    if (viewCutaway === 'cutaway') {
      return doc.levels.slice(0, activeIndex + 1).map((level, idx) => ({
        level,
        elevationOverrideM: undefined,
        showCeiling: idx < activeIndex && showCeilings && level.hasCeiling,
        isActive: level.id === activeLevel.id,
      }));
    }
    // 'full' mode renders ALL levels including upper stories & Open Rooftop Deck
    return doc.levels.map((level) => ({
      level,
      elevationOverrideM: undefined,
      showCeiling: showCeilings && level.hasCeiling,
      isActive: level.id === activeLevel.id,
    }));
  }, [doc.levels, activeLevel, activeIndex, viewCutaway, showCeilings]);

  const bounds = useMemo(() => computeBuildingBounds(doc.levels), [doc.levels]);

  const activeLevelElevationM =
    viewCutaway === 'isolate' ? 0 : (activeLevel?.elevation ?? 0) / 1000;

  const handleSelect = useCallback(
    (ref: SelectionRef) => {
      setSelection(ref);
    },
    [setSelection],
  );

  return (
    <>
      <SceneBridge bridgeRef={bridgeRef} />

      <SunAndEnvironment
        sunHour={sunHour}
        northAngleDeg={doc.settings.northAngleDeg}
        lot={doc.settings.lot}
        showLot={showLot}
        onBackgroundClick={clearSelection}
      />

      {/* Soft contact shadows grounding the building maquette (5mm cleanly above grass at -0.022m) */}
      <ContactShadows
        position={[bounds.centerX, -0.017, bounds.centerZ]}
        opacity={0.28}
        scale={Math.max(22, bounds.radius * 3.4)}
        blur={2.1}
        far={12}
        resolution={512}
        color="#2A2F38"
      />

      {/* Building levels */}
      <group>
        {renderedLevels.map(({ level, elevationOverrideM, showCeiling, isActive }) => (
          <LevelGroup3D
            key={level.id}
            level={level}
            elevationOverrideM={elevationOverrideM}
            showCeiling={showCeiling}
            isActiveLevel={isActive}
            selection={selection}
            cameraMode={cameraMode}
            dragPreview={isActive ? dragPreview : null}
            onSelect={handleSelect}
            onAssetDragStart={isActive ? onAssetDragStart : undefined}
            onFloorDoubleClick={
              cameraMode === 'walkthrough' ? onFloorDoubleClick : undefined
            }
          />
        ))}
      </group>

      {/* Dual-mode camera controller */}
      <CameraController3D
        projectId={doc.id}
        cameraMode={cameraMode}
        activeLevelElevationM={activeLevelElevationM}
        eyeHeightMm={eyeHeightMm}
        bounds={bounds}
        isDraggingAsset={isDraggingAsset}
        teleportTarget={teleportTarget}
        onTeleportComplete={onTeleportComplete}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// Crisp North Compass Rose overlay
// ---------------------------------------------------------------------------

function NorthCompass({ northAngleDeg }: { northAngleDeg: number }) {
  return (
    <div
      className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200/90 bg-white/85 shadow-sm backdrop-blur-md"
      title={`North: ${Math.round(northAngleDeg)}°`}
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        style={{ transform: `rotate(${northAngleDeg}deg)` }}
        className="transition-transform duration-150"
      >
        <circle cx="16" cy="16" r="14" fill="none" stroke="#CBD5E1" strokeWidth="1" />
        {/* North needle (red/blue accent) */}
        <polygon points="16,4 19,16 16,14 13,16" fill="#DC2626" />
        {/* South needle */}
        <polygon points="16,28 19,16 16,18 13,16" fill="#64748B" />
        <text
          x="16"
          y="10.5"
          textAnchor="middle"
          fontSize="6"
          fontWeight="700"
          fill="#FFFFFF"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          N
        </text>
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Exported SceneViewport3D Component
// ---------------------------------------------------------------------------

export function SceneViewport3D() {
  const doc = useProjectStore((s) => s.document);
  const addAsset = useProjectStore((s) => s.addAsset);
  const updateAsset = useProjectStore((s) => s.updateAsset);

  const activeLevelId = useEditorStore((s) => s.activeLevelId);
  const cameraMode = useEditorStore((s) => s.cameraMode);
  const viewCutaway = useEditorStore((s) => s.viewCutaway);
  const setSelection = useEditorStore((s) => s.setSelection);
  const resetTool = useEditorStore((s) => s.resetTool);
  const sunPreviewHour = useEditorStore((s) => s.sunPreviewHour);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const bridgeRef = useRef<ViewportBridgeRef>({ camera: null, domElement: null });
  const dragRef = useRef<ActiveAssetDrag | null>(null);
  const dragPreviewRef = useRef<{
    assetId: string;
    x: number;
    z: number;
    rotationDeg: number;
  } | null>(null);

  const [contextLost, setContextLost] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDraggingAsset, setIsDraggingAsset] = useState(false);
  const [dragPreview, setDragPreview] = useState<{
    assetId: string;
    x: number;
    z: number;
    rotationDeg: number;
  } | null>(null);
  const [teleportTarget, setTeleportTarget] = useState<THREE.Vector3 | null>(null);

  const activeLevel = useMemo(
    () => doc.levels.find((l) => l.id === activeLevelId) ?? doc.levels[0],
    [doc.levels, activeLevelId],
  );

  const activePlaneY =
    viewCutaway === 'isolate' ? 0 : (activeLevel?.elevation ?? 0) / 1000;

  // Raycast helper projecting client (clientX, clientY) onto a horizontal XZ plane y = planeY
  const projectClientToXZPlane = useCallback(
    (clientX: number, clientY: number, planeY: number): THREE.Vector3 | null => {
      const { camera, domElement } = bridgeRef.current;
      if (!camera || !domElement) return null;
      const rect = domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;

      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(ndc, camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY);
      const hit = new THREE.Vector3();
      return raycaster.ray.intersectPlane(plane, hit) ? hit : null;
    },
    [],
  );

  // Start direct 3D asset dragging on horizontal XZ plane
  const handleAssetDragStart = useCallback(
    (e: ThreeEvent<PointerEvent>, asset: PlacedAsset) => {
      if (cameraMode !== 'orbit' || asset.locked || !activeLevel) return;
      if (e.button !== 0) return;

      setSelection({ kind: 'asset', id: asset.id, levelId: activeLevel.id });

      const planeY = activePlaneY + asset.elevationMm / 1000;
      const hit = projectClientToXZPlane(e.clientX, e.clientY, planeY);
      if (!hit) return;

      const def = getAssetDefinition(asset.assetTypeId);
      const wallSnap = def?.wallSnap ?? 'none';

      dragRef.current = {
        assetId: asset.id,
        levelId: activeLevel.id,
        offsetX: asset.x / 1000 - hit.x,
        offsetZ: asset.z / 1000 - hit.z,
        planeY,
        depthMm: asset.depth,
        wallSnap,
        startRotationDeg: asset.rotationDeg,
        moved: false,
      };
      setIsDraggingAsset(true);
    },
    [cameraMode, activeLevel, activePlaneY, projectClientToXZPlane, setSelection],
  );

  // Window listeners for smooth drag + single atomic undoable commit on pointerup
  useEffect(() => {
    if (!isDraggingAsset) return;

    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const hit = projectClientToXZPlane(e.clientX, e.clientY, drag.planeY);
      if (!hit) return;

      const stateDoc = useProjectStore.getState().document;
      const level = stateDoc.levels.find((l) => l.id === drag.levelId);
      if (!level) return;

      const rawX = (hit.x + drag.offsetX) * 1000;
      const rawZ = (hit.z + drag.offsetZ) * 1000;
      const gridSnapMm = stateDoc.settings.gridSnapMm;

      const gridPt = snapPointToGrid({ x: rawX, z: rawZ }, gridSnapMm);
      const wallResult =
        drag.wallSnap !== 'none'
          ? snapAssetToWalls(
              level,
              gridPt,
              drag.depthMm,
              drag.wallSnap,
              drag.startRotationDeg,
              360,
            )
          : { x: gridPt.x, z: gridPt.z, rotationDeg: drag.startRotationDeg };

      const next = {
        assetId: drag.assetId,
        x: roundMm(wallResult.x),
        z: roundMm(wallResult.z),
        rotationDeg: wallResult.rotationDeg,
      };
      drag.moved = true;
      dragPreviewRef.current = next;
      setDragPreview(next);
    };

    const handlePointerUp = () => {
      const drag = dragRef.current;
      const preview = dragPreviewRef.current;
      dragRef.current = null;
      dragPreviewRef.current = null;
      setIsDraggingAsset(false);
      setDragPreview(null);

      if (drag && preview && drag.moved) {
        updateAsset(drag.levelId, drag.assetId, {
          x: preview.x,
          z: preview.z,
          rotationDeg: preview.rotationDeg,
        });
      }
    };

    const handlePointerCancel = () => {
      dragRef.current = null;
      dragPreviewRef.current = null;
      setIsDraggingAsset(false);
      setDragPreview(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('blur', handlePointerCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('blur', handlePointerCancel);
    };
  }, [isDraggingAsset, projectClientToXZPlane, updateAsset]);

  // Drag-and-drop from Asset Sidebar
  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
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
    (e: DragEvent<HTMLDivElement>) => {
      setIsDragOver(false);
      const assetTypeId = e.dataTransfer.getData('application/x-draftspace-asset');
      if (!assetTypeId || !activeLevel) return;
      e.preventDefault();

      const def = getAssetDefinition(assetTypeId);
      if (!def) return;

      const hit = projectClientToXZPlane(e.clientX, e.clientY, activePlaneY);
      const rawPt = hit ? { x: hit.x * 1000, z: hit.z * 1000 } : { x: 0, z: 0 };
      const gridPt = snapPointToGrid(rawPt, doc.settings.gridSnapMm);
      const snapped = snapAssetToWalls(
        activeLevel,
        gridPt,
        def.defaultDepth,
        def.wallSnap ?? 'none',
        0,
        420,
      );

      const newId = createEntityId('asset');
      const clonedMaterials: PlacedAsset['materials'] = {};
      for (const [slotId, mat] of Object.entries(def.defaultMaterials)) {
        clonedMaterials[slotId] = { ...mat };
      }

      const defaultParams: Record<string, number | boolean | string> = {};
      for (const p of def.params) {
        defaultParams[p.id] = p.default;
      }

      addAsset(activeLevel.id, {
        id: newId,
        assetTypeId: def.id,
        name: def.name,
        x: roundMm(snapped.x),
        z: roundMm(snapped.z),
        elevationMm: def.defaultElevationMm,
        rotationDeg: snapped.rotationDeg,
        width: def.defaultWidth,
        depth: def.defaultDepth,
        height: def.defaultHeight,
        params: Object.keys(defaultParams).length > 0 ? defaultParams : undefined,
        materials: clonedMaterials,
      });

      setSelection({ kind: 'asset', id: newId, levelId: activeLevel.id });
      resetTool();
    },
    [
      activeLevel,
      activePlaneY,
      doc.settings.gridSnapMm,
      projectClientToXZPlane,
      addAsset,
      setSelection,
      resetTool,
    ],
  );

  const handleFloorDoubleClick = useCallback((point: THREE.Vector3) => {
    setTeleportTarget(point);
  }, []);

  const handleTeleportComplete = useCallback(() => {
    setTeleportTarget(null);
  }, []);

  const displaySunHour = sunPreviewHour ?? doc.settings.sunHour ?? DEFAULT_SUN_HOUR;

  return (
    <div
      ref={containerRef}
      data-draftspace-viewport3d="true"
      className={`relative h-full w-full overflow-hidden bg-slate-100 select-none ${
        isDragOver ? 'ring-2 ring-inset ring-blue-500' : ''
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <ViewportErrorBoundary>
        {contextLost ? (
          <div className="flex h-full w-full items-center justify-center bg-slate-100 p-6 text-center">
            <div className="max-w-xs rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold text-slate-800">WebGL Context Lost</p>
              <p className="mt-1.5 text-xs text-slate-500">
                Graphics memory was temporarily reclaimed. Click reload to restore the 3D view.
              </p>
              <button
                type="button"
                onClick={() => setContextLost(false)}
                className="mt-3 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                Restore 3D View
              </button>
            </div>
          </div>
        ) : (
          <Canvas
            shadows="percentage"
            dpr={[1, 2]}
            camera={{ fov: 42, near: 0.1, far: 250, position: [12, 10, 14] }}
            gl={{
              preserveDrawingBuffer: true,
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.04,
            }}
            onPointerMissed={() => {
              if (!dragRef.current && !isDraggingAsset) {
                useEditorStore.getState().clearSelection();
              }
            }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              const onLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              const onRestored = () => setContextLost(false);
              canvas.addEventListener('webglcontextlost', onLost, false);
              canvas.addEventListener('webglcontextrestored', onRestored, false);
            }}
          >
            <SceneContents
              bridgeRef={bridgeRef}
              dragPreview={dragPreview}
              isDraggingAsset={isDraggingAsset}
              onAssetDragStart={handleAssetDragStart}
              teleportTarget={teleportTarget}
              onFloorDoubleClick={handleFloorDoubleClick}
              onTeleportComplete={handleTeleportComplete}
            />
          </Canvas>
        )}
      </ViewportErrorBoundary>

      {/* Drop highlight hint */}
      {isDragOver && (
        <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center">
          <div className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-medium text-white shadow-md">
            Drop to place on {activeLevel?.name ?? 'active floor'}
          </div>
        </div>
      )}

      {/* Subtle sun time badge top-right */}
      <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-amber-400" />
        {formatSunHour(displaySunHour)}
        <span className="text-slate-300">•</span>
        <span className="capitalize text-slate-500">{viewCutaway}</span>
      </div>

      {/* Bottom-right camera hint pill + North Compass */}
      <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-2.5">
        <div className="whitespace-nowrap rounded-full border border-slate-200/80 bg-white/85 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur-md">
          {cameraMode === 'walkthrough'
            ? 'WASD walk • Drag look • Double-click floor'
            : 'Orbit • Scroll zoom • Drag items'}
        </div>
        <NorthCompass northAngleDeg={doc.settings.northAngleDeg} />
      </div>
    </div>
  );
}

export default SceneViewport3D;
