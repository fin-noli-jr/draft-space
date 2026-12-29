'use client';

import React, { useMemo } from 'react';
import { getAssetDefinition } from '@/assets';
import type { Level, PlacedAsset } from '@/types/project';
import type { SelectionRef, ToolMode } from '@/types/editor';

interface Assets2DLayerProps {
  level: Level;
  selection: SelectionRef | null;
  toolMode: ToolMode;
  mmPerPx: number;
  onAssetPointerDown: (e: React.PointerEvent, asset: PlacedAsset) => void;
  onAssetRotateStart: (e: React.PointerEvent, asset: PlacedAsset) => void;
}

export function Assets2DLayer({
  level,
  selection,
  toolMode,
  mmPerPx,
  onAssetPointerDown,
  onAssetRotateStart,
}: Assets2DLayerProps) {
  const isSelectMode = toolMode === 'select';

  // Render low/rug/patio items underneath furniture/stairs so clicking stays natural
  const sortedAssets = useMemo(() => {
    const lowIds = new Set(['area-rug', 'patio-pad', 'rooftop-pergola', 'semi-roof-canopy', 'gable-roof', 'shed-roof']);
    return Object.values(level.assets).sort((a, b) => {
      const aFloor = a.assetTypeId === 'area-rug' || a.assetTypeId === 'patio-pad' ? 0 : 1;
      const bFloor = b.assetTypeId === 'area-rug' || b.assetTypeId === 'patio-pad' ? 0 : 1;
      if (aFloor !== bFloor) return aFloor - bFloor;
      const aOverhead = lowIds.has(a.assetTypeId) && aFloor === 1 ? 2 : 1;
      const bOverhead = lowIds.has(b.assetTypeId) && bFloor === 1 ? 2 : 1;
      if (aOverhead !== bOverhead) return aOverhead - bOverhead;
      return a.elevationMm - b.elevationMm;
    });
  }, [level.assets]);

  const strokeSel = Math.max(1.8 * mmPerPx, 12);
  const dashSel = `${5 * mmPerPx} ${3 * mmPerPx}`;
  const stemLen = Math.max(240, 26 * mmPerPx);
  const handleR = Math.max(70, 6.5 * mmPerPx);

  return (
    <g className="ds-layer-assets-2d">
      {sortedAssets.map((asset) => {
        const def = getAssetDefinition(asset.assetTypeId);
        const isSelected =
          selection?.kind === 'asset' &&
          selection.levelId === level.id &&
          selection.id === asset.id;

        const hw = asset.width / 2;
        const hd = asset.depth / 2;
        const pad = Math.max(30, 3 * mmPerPx);

        const Render2D = def?.render2D;

        return (
          <g
            key={asset.id}
            transform={`translate(${Math.round(asset.x)}, ${Math.round(asset.z)}) rotate(${-asset.rotationDeg})`}
            style={{
              cursor: isSelectMode ? (asset.locked ? 'not-allowed' : 'move') : 'default',
            }}
            onPointerDown={(e) => {
              if (!isSelectMode || e.button !== 0) return;
              e.stopPropagation();
              onAssetPointerDown(e, asset);
            }}
          >
            {Render2D ? (
              <Render2D
                width={asset.width}
                depth={asset.depth}
                materials={asset.materials}
                params={asset.params}
                selected={isSelected}
              />
            ) : (
              <rect
                x={-hw}
                y={-hd}
                width={asset.width}
                height={asset.depth}
                fill="#E2E8F0"
                stroke="#475569"
                strokeWidth={Math.max(1.2 * mmPerPx, 8)}
              />
            )}

            {/* Selection bounding box & circular rotate handle on +Z front side */}
            {isSelected && (
              <g>
                <rect
                  x={-hw - pad}
                  y={-hd - pad}
                  width={asset.width + pad * 2}
                  height={asset.depth + pad * 2}
                  fill="#2563EB"
                  fillOpacity={0.05}
                  stroke="#2563EB"
                  strokeWidth={strokeSel}
                  strokeDasharray={dashSel}
                  pointerEvents="none"
                />

                {/* Small front direction notch at +Z */}
                <polygon
                  points={`${-handleR * 0.55},${hd + pad} ${handleR * 0.55},${hd + pad} 0,${hd + pad + handleR * 0.7}`}
                  fill="#2563EB"
                  pointerEvents="none"
                />

                {/* Rotation stem + circular drag handle */}
                {!asset.locked && (
                  <g>
                    <line
                      x1={0}
                      y1={hd + pad}
                      x2={0}
                      y2={hd + pad + stemLen}
                      stroke="#2563EB"
                      strokeWidth={Math.max(1.4 * mmPerPx, 10)}
                      pointerEvents="none"
                    />
                    <circle
                      cx={0}
                      cy={hd + pad + stemLen}
                      r={handleR}
                      fill="#FFFFFF"
                      stroke="#2563EB"
                      strokeWidth={Math.max(2 * mmPerPx, 12)}
                      style={{ cursor: 'grab' }}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        onAssetRotateStart(e, asset);
                      }}
                    />
                    <circle
                      cx={0}
                      cy={hd + pad + stemLen}
                      r={handleR * 0.32}
                      fill="#2563EB"
                      pointerEvents="none"
                    />
                  </g>
                )}

                {/* Lock indicator badge */}
                {asset.locked && (
                  <circle
                    cx={hw + pad}
                    cy={-hd - pad}
                    r={handleR * 0.85}
                    fill="#F59E0B"
                    stroke="#FFFFFF"
                    strokeWidth={Math.max(1.2 * mmPerPx, 8)}
                    pointerEvents="none"
                  />
                )}
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}
