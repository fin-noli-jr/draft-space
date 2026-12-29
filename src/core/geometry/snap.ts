import { MAGNETIC_ANGLE_DETENTS } from '@/core/constants';
import { roundMm } from '@/core/units';
import type { Level, Millimeters, Point2D } from '@/types/project';
import { distanceBetween, pointToSegmentDistance } from './polygon2d';
import { getWallEndpoints, getWallNormal } from './wallGraph';

export interface SnapResult {
  x: Millimeters;
  z: Millimeters;
  snappedTo: 'node' | 'wall' | 'align' | 'grid' | 'none';
  nodeId?: string;
  wallId?: string;
  guideX?: Millimeters;
  guideZ?: Millimeters;
}

export interface SnapWallGraphOptions {
  nodeSnapMm?: Millimeters;
  wallSnapMm?: Millimeters;
  alignSnapMm?: Millimeters;
  excludeNodeIds?: string[];
}

/** Snap a scalar millimeter value to the nearest multiple of `stepMm`. */
export function snapScalar(value: number, stepMm: Millimeters): Millimeters {
  if (!Number.isFinite(stepMm) || stepMm <= 0) {
    return roundMm(value);
  }
  return roundMm(Math.round(value / stepMm) * stepMm);
}

/** Snap a 2D point to the millimeter drafting grid. */
export function snapPointToGrid(point: Point2D, gridSnapMm: Millimeters): Point2D {
  return {
    x: snapScalar(point.x, gridSnapMm),
    z: snapScalar(point.z, gridSnapMm),
  };
}

function normalizeAngle360(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

function angularDistanceDeg(a: number, b: number): number {
  const diff = Math.abs(normalizeAngle360(a) - normalizeAngle360(b));
  return Math.min(diff, 360 - diff);
}

/**
 * Snap an angle in degrees to `stepDeg`, giving priority to nearby magnetic detents
 * (e.g. 0°, 45°, 90°, ...).
 */
export function snapAngleDeg(
  angleDeg: number,
  stepDeg: number,
  magneticDetents: number[] = [...MAGNETIC_ANGLE_DETENTS],
): number {
  const detentWindow = stepDeg > 0 ? Math.min(6, Math.max(3, stepDeg * 0.45)) : 4;

  let bestDetent: number | null = null;
  let bestDetentDist = detentWindow;

  for (const detent of magneticDetents) {
    const d = angularDistanceDeg(angleDeg, detent);
    if (d <= bestDetentDist) {
      bestDetentDist = d;
      bestDetent = detent;
    }
  }

  if (bestDetent !== null) {
    return normalizeAngle360(bestDetent) === 360 ? 0 : normalizeAngle360(bestDetent);
  }

  if (!Number.isFinite(stepDeg) || stepDeg <= 0) {
    return angleDeg;
  }

  const snapped = Math.round(angleDeg / stepDeg) * stepDeg;
  return normalizeAngle360(snapped) === 360 ? 0 : normalizeAngle360(snapped);
}

/**
 * Snap a cursor point against the wall graph with architectural priority:
 * node -> wall centerline -> node X/Z alignment guides -> grid -> none.
 */
export function snapPointToWallGraph(
  level: Level,
  point: Point2D,
  gridSnapMm: Millimeters,
  options: SnapWallGraphOptions = {},
): SnapResult {
  const nodeSnapMm = options.nodeSnapMm ?? 180;
  const wallSnapMm = options.wallSnapMm ?? 120;
  const alignSnapMm = options.alignSnapMm ?? 100;
  const excluded = new Set(options.excludeNodeIds ?? []);

  // 1. Node snap
  let bestNodeId: string | null = null;
  let bestNodeDist = nodeSnapMm;
  for (const node of Object.values(level.nodes)) {
    if (excluded.has(node.id)) continue;
    const dist = distanceBetween(point, node);
    if (dist <= bestNodeDist) {
      bestNodeDist = dist;
      bestNodeId = node.id;
    }
  }
  if (bestNodeId) {
    const node = level.nodes[bestNodeId];
    return {
      x: roundMm(node.x),
      z: roundMm(node.z),
      snappedTo: 'node',
      nodeId: node.id,
    };
  }

  // 2. Wall segment snap
  let bestWallId: string | null = null;
  let bestWallDist = wallSnapMm;
  let bestWallPoint: Point2D | null = null;

  for (const wall of Object.values(level.walls)) {
    if (excluded.has(wall.startNodeId) || excluded.has(wall.endNodeId)) continue;
    const endpoints = getWallEndpoints(level, wall);
    if (!endpoints) continue;
    const hit = pointToSegmentDistance(point, endpoints.start, endpoints.end);
    if (hit.distance <= bestWallDist) {
      bestWallDist = hit.distance;
      bestWallId = wall.id;
      bestWallPoint = hit.closest;
    }
  }

  if (bestWallId && bestWallPoint) {
    return {
      x: roundMm(bestWallPoint.x),
      z: roundMm(bestWallPoint.z),
      snappedTo: 'wall',
      wallId: bestWallId,
    };
  }

  // 3. Orthogonal X/Z alignment guides to existing nodes
  let guideX: Millimeters | undefined;
  let bestXDist = alignSnapMm;
  let guideZ: Millimeters | undefined;
  let bestZDist = alignSnapMm;

  for (const node of Object.values(level.nodes)) {
    if (excluded.has(node.id)) continue;
    const dx = Math.abs(point.x - node.x);
    if (dx <= bestXDist) {
      bestXDist = dx;
      guideX = roundMm(node.x);
    }
    const dz = Math.abs(point.z - node.z);
    if (dz <= bestZDist) {
      bestZDist = dz;
      guideZ = roundMm(node.z);
    }
  }

  if (guideX !== undefined || guideZ !== undefined) {
    const gridFallback = snapPointToGrid(point, gridSnapMm);
    return {
      x: guideX ?? gridFallback.x,
      z: guideZ ?? gridFallback.z,
      snappedTo: 'align',
      ...(guideX !== undefined ? { guideX } : {}),
      ...(guideZ !== undefined ? { guideZ } : {}),
    };
  }

  // 4. Grid snap
  if (gridSnapMm > 0) {
    const snapped = snapPointToGrid(point, gridSnapMm);
    return {
      x: snapped.x,
      z: snapped.z,
      snappedTo: 'grid',
    };
  }

  return {
    x: roundMm(point.x),
    z: roundMm(point.z),
    snappedTo: 'none',
  };
}

/**
 * Snap a placed asset against the nearest wall within `maxDistMm`.
 * When `wallSnap === 'back-flush'`, offsets the asset center to
 * `wallThickness / 2 + depthMm / 2` from the wall centerline and computes a
 * Three.js Y-axis rotation (degrees, `[0, 360)`) so the asset's `-Z` back face
 * sits flush against the wall and its `+Z` front faces into the room.
 */
export function snapAssetToWalls(
  level: Level,
  point: Point2D,
  depthMm: Millimeters,
  wallSnap: 'back-flush' | 'center' | 'none',
  currentRotationDeg: number,
  maxDistMm: Millimeters = 450,
): { x: Millimeters; z: Millimeters; rotationDeg: number; snappedWallId?: string } {
  if (wallSnap === 'none') {
    return {
      x: roundMm(point.x),
      z: roundMm(point.z),
      rotationDeg: currentRotationDeg,
    };
  }

  let bestWallId: string | null = null;
  let bestDist = maxDistMm;
  let bestClosest: Point2D | null = null;

  for (const wall of Object.values(level.walls)) {
    const endpoints = getWallEndpoints(level, wall);
    if (!endpoints) continue;
    const hit = pointToSegmentDistance(point, endpoints.start, endpoints.end);
    if (hit.distance <= bestDist) {
      bestDist = hit.distance;
      bestWallId = wall.id;
      bestClosest = hit.closest;
    }
  }

  if (!bestWallId || !bestClosest) {
    return {
      x: roundMm(point.x),
      z: roundMm(point.z),
      rotationDeg: currentRotationDeg,
    };
  }

  const wall = level.walls[bestWallId];
  const { nx, nz } = getWallNormal(level, wall);
  const dot = (point.x - bestClosest.x) * nx + (point.z - bestClosest.z) * nz;
  const side = dot >= 0 ? 1 : -1;

  const offset = wallSnap === 'back-flush' ? wall.thickness * 0.5 + depthMm * 0.5 : 0;
  const x = roundMm(bestClosest.x + side * nx * offset);
  const z = roundMm(bestClosest.z + side * nz * offset);

  // Local back face (0, 0, -1) rotated around +Y by theta gives (-sin(theta), -cos(theta)).
  // Pointing it toward the wall (-side * nx, -side * nz) requires atan2(side * nx, side * nz).
  const rawDeg = (Math.atan2(side * nx, side * nz) * 180) / Math.PI;
  const normalized = normalizeAngle360(rawDeg);
  const rounded = Math.round(normalized * 100) / 100;
  const rotationDeg = rounded === 0 || rounded === 360 ? 0 : rounded;

  return {
    x,
    z,
    rotationDeg,
    snappedWallId: bestWallId,
  };
}
