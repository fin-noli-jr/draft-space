'use client';

import React, { useMemo } from 'react';
import { getAssetDefinition } from '@/assets';
import { computeWallPolygons } from '@/core/geometry';
import type { Level } from '@/types/project';
import { polygonToPointsAttr } from './types';

interface GhostLevelLayerProps {
  levelBelow: Level;
  mmPerPx: number;
}

const STAIR_ASSET_IDS = new Set(['straight-stairs', 'l-shaped-stairs']);

export function GhostLevelLayer({ levelBelow, mmPerPx }: GhostLevelLayerProps) {
  const wallPolygons = useMemo(() => computeWallPolygons(levelBelow), [levelBelow]);

  const cutoutZones = useMemo(
    () => Object.values(levelBelow.floorZones).filter((z) => z.isCutout && z.points.length >= 3),
    [levelBelow.floorZones],
  );

  const stairAssets = useMemo(
    () =>
      Object.values(levelBelow.assets).filter((a) => STAIR_ASSET_IDS.has(a.assetTypeId)),
    [levelBelow.assets],
  );

  const strokeW = Math.max(1.2 * mmPerPx, 6);
  const dash = `${6 * mmPerPx} ${4 * mmPerPx}`;

  return (
    <g
      className="ds-layer-ghost-below"
      pointerEvents="none"
      opacity={0.42}
    >
      {/* Ghosted walls from level below */}
      {Object.values(wallPolygons).map((poly) => (
        <polygon
          key={`ghost-wall-${poly.wallId}`}
          points={polygonToPointsAttr([
            poly.startLeft,
            poly.endLeft,
            poly.endRight,
            poly.startRight,
          ])}
          fill="#64748B"
          fillOpacity={0.14}
          stroke="#475569"
          strokeWidth={strokeW}
          strokeDasharray={dash}
        />
      ))}

      {/* Ghosted stairwell cutouts from level below */}
      {cutoutZones.map((zone) => (
        <polygon
          key={`ghost-cutout-${zone.id}`}
          points={polygonToPointsAttr(zone.points)}
          fill="#0284C7"
          fillOpacity={0.07}
          stroke="#0284C7"
          strokeWidth={strokeW}
          strokeDasharray={dash}
        />
      ))}

      {/* Ghosted stairs from level below so upper-floor void cutouts align easily */}
      {stairAssets.map((asset) => {
        const def = getAssetDefinition(asset.assetTypeId);
        if (!def) return null;
        const Render2D = def.render2D;
        return (
          <g
            key={`ghost-stair-${asset.id}`}
            transform={`translate(${Math.round(asset.x)}, ${Math.round(asset.z)}) rotate(${-asset.rotationDeg})`}
            opacity={0.75}
          >
            <Render2D
              width={asset.width}
              depth={asset.depth}
              materials={asset.materials}
              params={asset.params}
              selected={false}
            />
          </g>
        );
      })}
    </g>
  );
}
