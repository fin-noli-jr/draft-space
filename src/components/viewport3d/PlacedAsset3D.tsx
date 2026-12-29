'use client';

import type { ThreeEvent } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { getAssetDefinition } from '@/assets';
import type { PlacedAsset } from '@/types';

interface PlacedAsset3DProps {
  asset: PlacedAsset;
  selected: boolean;
  isInteractive: boolean;
  previewPosition?: { x: number; z: number; rotationDeg: number } | null;
  onSelect: (e: ThreeEvent<MouseEvent>) => void;
  onDragStart?: (e: ThreeEvent<PointerEvent>, asset: PlacedAsset) => void;
}

/**
 * Renders a parametric PlacedAsset in 3D using its registry `render3D` component.
 * Coordinate mapping:
 * - Position: [x / 1000, elevationMm / 1000, z / 1000]
 * - Rotation: rotationY = (rotationDeg * Math.PI) / 180 (matches right-handed Three.js +Y convention in snapAssetToWalls).
 */
export function PlacedAsset3D({
  asset,
  selected,
  isInteractive,
  previewPosition,
  onSelect,
  onDragStart,
}: PlacedAsset3DProps) {
  const def = getAssetDefinition(asset.assetTypeId);

  const x = previewPosition ? previewPosition.x : asset.x;
  const z = previewPosition ? previewPosition.z : asset.z;
  const rotationDeg = previewPosition ? previewPosition.rotationDeg : asset.rotationDeg;

  const posX = x / 1000;
  const posY = asset.elevationMm / 1000;
  const posZ = z / 1000;
  const rotY = (rotationDeg * Math.PI) / 180;

  const hw = asset.width / 2000 + 0.06;
  const hd = asset.depth / 2000 + 0.06;
  const selectionRingPts: [number, number, number][] = [
    [-hw, 0.018, -hd],
    [hw, 0.018, -hd],
    [hw, 0.018, hd],
    [-hw, 0.018, hd],
    [-hw, 0.018, -hd],
  ];

  const Render3D = def?.render3D;

  return (
    <group
      position={[posX, posY, posZ]}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 5) return;
        onSelect(e);
      }}
      onPointerDown={(e) => {
        if (!isInteractive || asset.locked || !onDragStart) return;
        e.stopPropagation();
        onDragStart(e, asset);
      }}
    >
      {Render3D ? (
        <Render3D
          width={asset.width}
          depth={asset.depth}
          height={asset.height}
          materials={asset.materials}
          params={asset.params}
          selected={selected}
        />
      ) : (
        /* Graceful fallback placeholder box if an asset id is ever unknown */
        <mesh position={[0, asset.height / 2000, 0]} castShadow receiveShadow>
          <boxGeometry args={[asset.width / 1000, asset.height / 1000, asset.depth / 1000]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.7} />
        </mesh>
      )}

      {/* Subtle crisp blueprint selection ring */}
      {selected && (
        <group>
          <Line
            points={selectionRingPts}
            color="#2563EB"
            lineWidth={2.2}
          />
          {/* Front direction indicator tick (+Z front face) */}
          <mesh position={[0, 0.018, hd + 0.06]}>
            <boxGeometry args={[0.14, 0.012, 0.08]} />
            <meshBasicMaterial color="#2563EB" />
          </mesh>
        </group>
      )}
    </group>
  );
}
