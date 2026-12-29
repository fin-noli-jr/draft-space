'use client';

import { useMemo } from 'react';
import type * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { computeWallPolygons, detectRooms } from '@/core/geometry';
import type { Level, PlacedAsset, SelectionRef, WallOpening } from '@/types';
import { FloorAndCeiling3D } from './FloorAndCeiling3D';
import { OpeningMesh3D } from './OpeningMesh3D';
import { PlacedAsset3D } from './PlacedAsset3D';
import { WallMesh3D } from './WallMesh3D';

interface LevelGroup3DProps {
  level: Level;
  elevationOverrideM?: number;
  showCeiling: boolean;
  isActiveLevel: boolean;
  selection: SelectionRef | null;
  cameraMode: 'orbit' | 'walkthrough';
  dragPreview: {
    assetId: string;
    x: number;
    z: number;
    rotationDeg: number;
  } | null;
  onSelect: (ref: SelectionRef) => void;
  onAssetDragStart?: (e: ThreeEvent<PointerEvent>, asset: PlacedAsset) => void;
  onFloorDoubleClick?: (point: THREE.Vector3) => void;
}

/**
 * Renders one building level (floors, stairwell cutouts, zones, mitered walls,
 * openings, optional ceiling slab, and placed parametric assets).
 */
export function LevelGroup3D({
  level,
  elevationOverrideM,
  showCeiling,
  isActiveLevel,
  selection,
  cameraMode,
  dragPreview,
  onSelect,
  onAssetDragStart,
  onFloorDoubleClick,
}: LevelGroup3DProps) {
  const rooms = useMemo(() => detectRooms(level), [level]);
  const wallPolygons = useMemo(() => computeWallPolygons(level), [level]);

  const openingsByWall = useMemo(() => {
    const map: Record<string, WallOpening[]> = {};
    for (const op of Object.values(level.openings)) {
      if (!map[op.wallId]) map[op.wallId] = [];
      map[op.wallId].push(op);
    }
    return map;
  }, [level.openings]);

  const yOffset = elevationOverrideM ?? level.elevation / 1000;
  const isLevelSelected = selection?.levelId === level.id;

  return (
    <group position={[0, yOffset, 0]}>
      {/* Floor slabs (with cutout holes), floor zones, and optional underside ceilings */}
      <FloorAndCeiling3D
        level={level}
        rooms={rooms}
        showCeiling={showCeiling}
        selectedRoomKey={isLevelSelected && selection?.kind === 'room' ? selection.id : null}
        selectedZoneId={isLevelSelected && selection?.kind === 'zone' ? selection.id : null}
        onSelectRoom={(cycleKey) =>
          onSelect({ kind: 'room', id: cycleKey, levelId: level.id })
        }
        onSelectZone={(zoneId) =>
          onSelect({ kind: 'zone', id: zoneId, levelId: level.id })
        }
        onFloorDoubleClick={onFloorDoubleClick}
      />

      {/* Walls with analytic zero-CSG opening spans */}
      {Object.values(level.walls).map((wall) => {
        const poly = wallPolygons[wall.id];
        if (!poly) return null;
        return (
          <WallMesh3D
            key={wall.id}
            level={level}
            wall={wall}
            polygon={poly}
            openings={openingsByWall[wall.id] ?? []}
            selected={isLevelSelected && selection?.kind === 'wall' && selection.id === wall.id}
            onSelect={() => onSelect({ kind: 'wall', id: wall.id, levelId: level.id })}
          />
        );
      })}

      {/* Doors & windows seated cleanly inside openings */}
      {Object.values(level.openings).map((opening) => {
        const wall = level.walls[opening.wallId];
        if (!wall) return null;
        return (
          <OpeningMesh3D
            key={opening.id}
            level={level}
            wall={wall}
            opening={opening}
            selected={
              isLevelSelected && selection?.kind === 'opening' && selection.id === opening.id
            }
            onSelect={() => onSelect({ kind: 'opening', id: opening.id, levelId: level.id })}
          />
        );
      })}

      {/* Placed parametric furniture / structure / rooftop / site assets */}
      {Object.values(level.assets).map((asset) => (
        <PlacedAsset3D
          key={asset.id}
          asset={asset}
          selected={isLevelSelected && selection?.kind === 'asset' && selection.id === asset.id}
          isInteractive={isActiveLevel && cameraMode === 'orbit'}
          previewPosition={
            dragPreview && dragPreview.assetId === asset.id
              ? {
                  x: dragPreview.x,
                  z: dragPreview.z,
                  rotationDeg: dragPreview.rotationDeg,
                }
              : null
          }
          onSelect={() => onSelect({ kind: 'asset', id: asset.id, levelId: level.id })}
          onDragStart={isActiveLevel && cameraMode === 'orbit' ? onAssetDragStart : undefined}
        />
      ))}
    </group>
  );
}
