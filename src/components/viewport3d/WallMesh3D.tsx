'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import {
  computeWallSpans,
  getWallDirection,
  getWallHeightMm,
  getWallNormal,
  type WallPolygon2D,
} from '@/core/geometry';
import { darkenHex } from '@/core/materials';
import type { Level, Point2D, WallOpening, WallSegment } from '@/types';
import { useArchitecturalMaterial } from './materialHelper';

interface WallMesh3DProps {
  level: Level;
  wall: WallSegment;
  polygon: WallPolygon2D;
  openings: WallOpening[];
  selected: boolean;
  onSelect: (e: ThreeEvent<MouseEvent>) => void;
}

function pushQuad(
  positions: number[],
  uvs: number[],
  indices: number[],
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  d: THREE.Vector3,
  expectedNormal: THREE.Vector3,
  uvA: [number, number],
  uvB: [number, number],
  uvC: [number, number],
  uvD: [number, number],
): void {
  const baseIdx = positions.length / 3;
  const e1 = new THREE.Vector3().subVectors(b, a);
  const e2 = new THREE.Vector3().subVectors(c, a);
  const n = new THREE.Vector3().crossVectors(e1, e2);

  if (n.dot(expectedNormal) >= 0) {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
    uvs.push(uvA[0], uvA[1], uvB[0], uvB[1], uvC[0], uvC[1], uvD[0], uvD[1]);
  } else {
    // Flip winding so normal points outward
    positions.push(a.x, a.y, a.z, d.x, d.y, d.z, c.x, c.y, c.z, b.x, b.y, b.z);
    uvs.push(uvA[0], uvA[1], uvD[0], uvD[1], uvC[0], uvC[1], uvB[0], uvB[1]);
  }

  indices.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3);
}

/**
 * Builds a single miter-aware wall prism BufferGeometry for one solid sub-span [startMm..endMm, bottomMm..topMm].
 * Material groups:
 *   0 -> left face (+normal)
 *   1 -> right face (-normal)
 *   2 -> top cap, bottom, and jamb/end caps
 */
function buildWallSpanGeometry(
  poly: WallPolygon2D,
  dir: { dx: number; dz: number },
  normal: { nx: number; nz: number },
  thicknessMm: number,
  startMm: number,
  endMm: number,
  bottomMm: number,
  topMm: number,
): THREE.BufferGeometry {
  const L = poly.centerlineLengthMm;
  const halfT = thicknessMm / 2;

  const getCrossSection = (sMm: number): { left: Point2D; right: Point2D } => {
    // Use exact mitered vertices at outer wall ends (0 and L), perpendicular jambs at interior openings
    if (sMm <= 0.5) {
      return { left: poly.startLeft, right: poly.startRight };
    }
    if (sMm >= L - 0.5) {
      return { left: poly.endLeft, right: poly.endRight };
    }
    const cx = poly.centerStart.x + dir.dx * sMm;
    const cz = poly.centerStart.z + dir.dz * sMm;
    return {
      left: { x: cx + normal.nx * halfT, z: cz + normal.nz * halfT },
      right: { x: cx - normal.nx * halfT, z: cz - normal.nz * halfT },
    };
  };

  const s0 = getCrossSection(startMm);
  const s1 = getCrossSection(endMm);

  const y0 = bottomMm / 1000;
  const y1 = topMm / 1000;

  const l0b = new THREE.Vector3(s0.left.x / 1000, y0, s0.left.z / 1000);
  const l1b = new THREE.Vector3(s1.left.x / 1000, y0, s1.left.z / 1000);
  const l1t = new THREE.Vector3(s1.left.x / 1000, y1, s1.left.z / 1000);
  const l0t = new THREE.Vector3(s0.left.x / 1000, y1, s0.left.z / 1000);

  const r0b = new THREE.Vector3(s0.right.x / 1000, y0, s0.right.z / 1000);
  const r1b = new THREE.Vector3(s1.right.x / 1000, y0, s1.right.z / 1000);
  const r1t = new THREE.Vector3(s1.right.x / 1000, y1, s1.right.z / 1000);
  const r0t = new THREE.Vector3(s0.right.x / 1000, y1, s0.right.z / 1000);

  const leftOut = new THREE.Vector3(normal.nx, 0, normal.nz);
  const rightOut = new THREE.Vector3(-normal.nx, 0, -normal.nz);
  const upOut = new THREE.Vector3(0, 1, 0);
  const downOut = new THREE.Vector3(0, -1, 0);
  const startOut = new THREE.Vector3(-dir.dx, 0, -dir.dz);
  const endOut = new THREE.Vector3(dir.dx, 0, dir.dz);

  const uStart = startMm / 1000;
  const uEnd = endMm / 1000;
  const vBot = bottomMm / 1000;
  const vTop = topMm / 1000;
  const tM = thicknessMm / 1000;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Group 0: Left face (+normal)
  const g0Start = indices.length;
  pushQuad(
    positions,
    uvs,
    indices,
    l0b,
    l1b,
    l1t,
    l0t,
    leftOut,
    [uStart, vBot],
    [uEnd, vBot],
    [uEnd, vTop],
    [uStart, vTop],
  );
  const g0Count = indices.length - g0Start;

  // Group 1: Right face (-normal)
  const g1Start = indices.length;
  pushQuad(
    positions,
    uvs,
    indices,
    r1b,
    r0b,
    r0t,
    r1t,
    rightOut,
    [uEnd, vBot],
    [uStart, vBot],
    [uStart, vTop],
    [uEnd, vTop],
  );
  const g1Count = indices.length - g1Start;

  // Group 2: Top, bottom, start cap, end cap
  const g2Start = indices.length;
  // Top cap
  pushQuad(
    positions,
    uvs,
    indices,
    l0t,
    l1t,
    r1t,
    r0t,
    upOut,
    [uStart, 0],
    [uEnd, 0],
    [uEnd, tM],
    [uStart, tM],
  );
  // Bottom cap
  pushQuad(
    positions,
    uvs,
    indices,
    r0b,
    r1b,
    l1b,
    l0b,
    downOut,
    [uStart, 0],
    [uEnd, 0],
    [uEnd, tM],
    [uStart, tM],
  );
  // Start jamb / end cap
  pushQuad(
    positions,
    uvs,
    indices,
    r0b,
    l0b,
    l0t,
    r0t,
    startOut,
    [0, vBot],
    [tM, vBot],
    [tM, vTop],
    [0, vTop],
  );
  // End jamb / end cap
  pushQuad(
    positions,
    uvs,
    indices,
    l1b,
    r1b,
    r1t,
    l1t,
    endOut,
    [0, vBot],
    [tM, vBot],
    [tM, vTop],
    [0, vTop],
  );
  const g2Count = indices.length - g2Start;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.addGroup(g0Start, g0Count, 0);
  geometry.addGroup(g1Start, g1Count, 1);
  geometry.addGroup(g2Start, g2Count, 2);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Sleek glass & metal architectural railing renderer for WallKind === 'railing'.
 */
function RailingWall3D({
  wall,
  polygon,
  heightMm,
  selected,
  onSelect,
}: {
  wall: WallSegment;
  polygon: WallPolygon2D;
  heightMm: number;
  selected: boolean;
  onSelect: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const railMat = useArchitecturalMaterial(
    wall.leftMaterial.preset === 'glass'
      ? { preset: 'metal', color: '#2E343B' }
      : wall.leftMaterial,
    { selected },
  );
  const glassMat = useArchitecturalMaterial(
    { preset: 'glass', color: '#B7D5E8' },
    { selected, opacityOverride: 0.34 },
  );

  const lengthM = polygon.centerlineLengthMm / 1000;
  const heightM = Math.max(0.4, heightMm / 1000);
  const midX = (polygon.centerStart.x + polygon.centerEnd.x) / 2000;
  const midZ = (polygon.centerStart.z + polygon.centerEnd.z) / 2000;
  const dx = polygon.centerEnd.x - polygon.centerStart.x;
  const dz = polygon.centerEnd.z - polygon.centerStart.z;
  const rotationY = -Math.atan2(dz, dx);

  const postCount = Math.max(2, Math.round(lengthM / 1.4) + 1);
  const postPositions = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < postCount; i += 1) {
      const t = postCount === 1 ? 0.5 : i / (postCount - 1);
      out.push(-lengthM / 2 + t * lengthM);
    }
    return out;
  }, [lengthM, postCount]);

  return (
    <group
      position={[midX, 0, midZ]}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 5) return;
        onSelect(e);
      }}
    >
      {/* Bottom shoe channel */}
      <mesh position={[0, 0.03, 0]} material={railMat} castShadow receiveShadow>
        <boxGeometry args={[lengthM, 0.06, 0.055]} />
      </mesh>
      {/* Top handrail */}
      <mesh position={[0, heightM - 0.024, 0]} material={railMat} castShadow receiveShadow>
        <boxGeometry args={[lengthM + 0.02, 0.048, 0.065]} />
      </mesh>
      {/* Tempered glass balustrade panel */}
      <mesh position={[0, (heightM - 0.02) / 2 + 0.03, 0]} material={glassMat}>
        <boxGeometry args={[Math.max(0.05, lengthM - 0.04), Math.max(0.2, heightM - 0.12), 0.014]} />
      </mesh>
      {/* Vertical posts */}
      {postPositions.map((px, idx) => (
        <mesh key={idx} position={[px, heightM / 2, 0]} material={railMat} castShadow>
          <boxGeometry args={[0.04, heightM, 0.04]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Renders a single wall segment with analytic zero-CSG opening spans and mitered corners.
 * Left/right faces use independent material assignments; parapets get a crisp overhanging coping cap.
 */
export function WallMesh3D({
  level,
  wall,
  polygon,
  openings,
  selected,
  onSelect,
}: WallMesh3DProps) {
  const wallHeightMm = getWallHeightMm(level, wall);
  const dir = useMemo(() => getWallDirection(level, wall), [level, wall]);
  const normal = useMemo(() => getWallNormal(level, wall), [level, wall]);

  const leftMat = useArchitecturalMaterial(wall.leftMaterial, {
    selected,
    repeatX: 1,
    repeatY: 1,
  });
  const rightMat = useArchitecturalMaterial(wall.rightMaterial, {
    selected,
    repeatX: 1,
    repeatY: 1,
  });
  const capMat = useArchitecturalMaterial(
    {
      preset: wall.kind === 'parapet' ? 'concrete' : 'paint',
      color: darkenHex(
        wall.kind === 'parapet' ? '#C7C3BA' : wall.leftMaterial.color || '#F6F3EE',
        wall.kind === 'parapet' ? 0.1 : 0.06,
      ),
    },
    { selected },
  );

  const materials = useMemo(() => [leftMat, rightMat, capMat], [leftMat, rightMat, capMat]);

  const spans = useMemo(() => {
    if (wall.kind === 'railing') return [];
    const { solidSpans } = computeWallSpans(polygon.centerlineLengthMm, wallHeightMm, openings);
    return solidSpans;
  }, [wall.kind, polygon.centerlineLengthMm, wallHeightMm, openings]);

  const geometries = useMemo(() => {
    if (wall.kind === 'railing') return [];
    return spans
      .filter((s) => s.endMm - s.startMm >= 1 && s.topMm - s.bottomMm >= 1)
      .map((s) =>
        buildWallSpanGeometry(
          polygon,
          dir,
          normal,
          wall.thickness,
          s.startMm,
          s.endMm,
          s.bottomMm,
          s.topMm,
        ),
      );
  }, [wall.kind, spans, polygon, dir, normal, wall.thickness]);

  // Clean up manually built BufferGeometries on change / unmount
  useEffect(() => {
    return () => {
      for (const geo of geometries) {
        geo.dispose();
      }
    };
  }, [geometries]);

  if (polygon.centerlineLengthMm < 10) return null;

  if (wall.kind === 'railing') {
    return (
      <RailingWall3D
        wall={wall}
        polygon={polygon}
        heightMm={wallHeightMm}
        selected={selected}
        onSelect={onSelect}
      />
    );
  }

  // Parapet coping cap dimensions
  const parapetCap =
    wall.kind === 'parapet'
      ? {
          midX: (polygon.centerStart.x + polygon.centerEnd.x) / 2000,
          midZ: (polygon.centerStart.z + polygon.centerEnd.z) / 2000,
          lengthM: polygon.centerlineLengthMm / 1000 + 0.04,
          widthM: wall.thickness / 1000 + 0.06,
          yM: wallHeightMm / 1000 + 0.022,
          rotationY: -Math.atan2(dir.dz, dir.dx),
        }
      : null;

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 5) return;
        onSelect(e);
      }}
    >
      {geometries.map((geo, idx) => (
        <mesh key={idx} geometry={geo} material={materials} castShadow receiveShadow />
      ))}

      {/* Subtle crisp masonry coping cap on rooftop parapet walls */}
      {parapetCap && (
        <mesh
          position={[parapetCap.midX, parapetCap.yM, parapetCap.midZ]}
          rotation={[0, parapetCap.rotationY, 0]}
          material={capMat}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[parapetCap.lengthM, 0.044, parapetCap.widthM]} />
        </mesh>
      )}
    </group>
  );
}
