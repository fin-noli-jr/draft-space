import { MIN_WALL_LENGTH_MM } from '@/core/constants';
import { roundMm } from '@/core/units';
import type {
  Level,
  LevelGraphPatch,
  Millimeters,
  Point2D,
  WallNode,
  WallSegment,
} from '@/types/project';
import { distanceBetween } from './polygon2d';
import { getWallDirection, getWallEndpoints } from './wallGraph';

const ACUTE_BEVEL_RAD = (25 * Math.PI) / 180;
const EPS = 1e-6;

export interface WallPolygon2D {
  wallId: string;
  startLeft: Point2D;
  startRight: Point2D;
  endRight: Point2D;
  endLeft: Point2D;
  centerStart: Point2D;
  centerEnd: Point2D;
  centerlineLengthMm: Millimeters;
  interiorClearLengthMm: Millimeters;
  leftClearLengthMm: Millimeters;
  rightClearLengthMm: Millimeters;
}

interface IncidentRay {
  wallId: string;
  isStart: boolean;
  /** Outgoing unit vector pointing away from the shared node along the wall. */
  outDirX: number;
  outDirZ: number;
  /** Left-hand normal of the outgoing ray: (-outDirZ, outDirX). */
  leftNormX: number;
  leftNormZ: number;
  /** Right-hand normal of the outgoing ray: (outDirZ, -outDirX). */
  rightNormX: number;
  rightNormZ: number;
  angle: number;
  halfThick: number;
}

function intersectOffsetLines(
  node: WallNode,
  a: IncidentRay,
  b: IncidentRay,
): Point2D {
  const ax = node.x + a.leftNormX * a.halfThick;
  const az = node.z + a.leftNormZ * a.halfThick;
  const bx = node.x + b.rightNormX * b.halfThick;
  const bz = node.z + b.rightNormZ * b.halfThick;

  const avgHalf = (a.halfThick + b.halfThick) * 0.5;
  const angleDiff = normalizePositiveAngle(b.angle - a.angle);

  // Nearly collinear (0° or 180°): average perpendicular offset directly on the joint.
  const cross = a.outDirX * b.outDirZ - a.outDirZ * b.outDirX;
  if (Math.abs(cross) < 1e-4) {
    return {
      x: node.x + a.leftNormX * avgHalf,
      z: node.z + a.leftNormZ * avgHalf,
    };
  }

  const dx = bx - ax;
  const dz = bz - az;
  const t = (dx * b.outDirZ - dz * b.outDirX) / cross;
  let ix = ax + t * a.outDirX;
  let iz = az + t * a.outDirZ;

  // Bevel clamp for acute corners (< 25°) so sharp walls never spike to infinity.
  const maxBevelDist =
    Math.max(a.halfThick, b.halfThick) / Math.sin(ACUTE_BEVEL_RAD * 0.5);
  const ox = ix - node.x;
  const oz = iz - node.z;
  const offsetDist = Math.hypot(ox, oz);

  if (angleDiff < ACUTE_BEVEL_RAD || offsetDist > maxBevelDist) {
    if (offsetDist > EPS) {
      const scale = Math.min(offsetDist, maxBevelDist) / offsetDist;
      ix = node.x + ox * scale;
      iz = node.z + oz * scale;
    } else {
      ix = node.x + a.leftNormX * avgHalf;
      iz = node.z + a.leftNormZ * avgHalf;
    }
  }

  return { x: ix, z: iz };
}

function normalizePositiveAngle(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a;
}

function roundPoint(p: Point2D): Point2D {
  return { x: roundMm(p.x), z: roundMm(p.z) };
}

/**
 * Compute mitered 2D wall footprint polygons and interior clear face spans
 * for every valid wall segment on a level.
 */
export function computeWallPolygons(level: Level): Record<string, WallPolygon2D> {
  const result: Record<string, WallPolygon2D> = {};

  interface MutableCorners {
    wall: WallSegment;
    start: WallNode;
    end: WallNode;
    dirX: number;
    dirZ: number;
    halfThick: number;
    startLeft: Point2D;
    startRight: Point2D;
    endLeft: Point2D;
    endRight: Point2D;
  }

  const mutable = new Map<string, MutableCorners>();
  const incidentByNode = new Map<string, IncidentRay[]>();

  for (const wall of Object.values(level.walls)) {
    const endpoints = getWallEndpoints(level, wall);
    if (!endpoints) continue;
    const { start, end } = endpoints;
    const { dx, dz } = getWallDirection(level, wall);
    const nx = -dz;
    const nz = dx;
    const halfThick = wall.thickness * 0.5;

    mutable.set(wall.id, {
      wall,
      start,
      end,
      dirX: dx,
      dirZ: dz,
      halfThick,
      startLeft: { x: start.x + nx * halfThick, z: start.z + nz * halfThick },
      startRight: { x: start.x - nx * halfThick, z: start.z - nz * halfThick },
      endLeft: { x: end.x + nx * halfThick, z: end.z + nz * halfThick },
      endRight: { x: end.x - nx * halfThick, z: end.z - nz * halfThick },
    });

    const startRay: IncidentRay = {
      wallId: wall.id,
      isStart: true,
      outDirX: dx,
      outDirZ: dz,
      leftNormX: nx,
      leftNormZ: nz,
      rightNormX: -nx,
      rightNormZ: -nz,
      angle: Math.atan2(dz, dx),
      halfThick,
    };

    const endRay: IncidentRay = {
      wallId: wall.id,
      isStart: false,
      outDirX: -dx,
      outDirZ: -dz,
      leftNormX: dz,
      leftNormZ: -dx,
      rightNormX: -dz,
      rightNormZ: dx,
      angle: Math.atan2(-dz, -dx),
      halfThick,
    };

    const startList = incidentByNode.get(start.id);
    if (startList) startList.push(startRay);
    else incidentByNode.set(start.id, [startRay]);

    const endList = incidentByNode.get(end.id);
    if (endList) endList.push(endRay);
    else incidentByNode.set(end.id, [endRay]);
  }

  for (const [nodeId, rays] of incidentByNode.entries()) {
    const node = level.nodes[nodeId];
    if (!node || rays.length < 2) continue;

    rays.sort((a, b) => a.angle - b.angle);
    const k = rays.length;

    for (let i = 0; i < k; i++) {
      const rayA = rays[i];
      const rayB = rays[(i + 1) % k];
      const corner = intersectOffsetLines(node, rayA, rayB);

      const entryA = mutable.get(rayA.wallId)!;
      if (rayA.isStart) {
        entryA.startLeft = corner;
      } else {
        entryA.endRight = corner;
      }

      const entryB = mutable.get(rayB.wallId)!;
      if (rayB.isStart) {
        entryB.startRight = corner;
      } else {
        entryB.endLeft = corner;
      }
    }
  }

  for (const [wallId, entry] of mutable.entries()) {
    const centerlineLengthMm = roundMm(distanceBetween(entry.start, entry.end));
    const leftProj =
      (entry.endLeft.x - entry.startLeft.x) * entry.dirX +
      (entry.endLeft.z - entry.startLeft.z) * entry.dirZ;
    const rightProj =
      (entry.endRight.x - entry.startRight.x) * entry.dirX +
      (entry.endRight.z - entry.startRight.z) * entry.dirZ;

    const leftClearLengthMm = Math.max(0, roundMm(leftProj));
    const rightClearLengthMm = Math.max(0, roundMm(rightProj));
    const interiorClearLengthMm = Math.min(leftClearLengthMm, rightClearLengthMm);

    result[wallId] = {
      wallId,
      startLeft: roundPoint(entry.startLeft),
      startRight: roundPoint(entry.startRight),
      endRight: roundPoint(entry.endRight),
      endLeft: roundPoint(entry.endLeft),
      centerStart: { x: roundMm(entry.start.x), z: roundMm(entry.start.z) },
      centerEnd: { x: roundMm(entry.end.x), z: roundMm(entry.end.z) },
      centerlineLengthMm,
      interiorClearLengthMm,
      leftClearLengthMm,
      rightClearLengthMm,
    };
  }

  return result;
}

/**
 * Resize a wall so its interior clear length matches `targetClearMm`, shifting
 * the movable endpoint along the wall unit vector by the exact integer mm delta.
 */
export function resizeWallInteriorClearLength(
  level: Level,
  wallId: string,
  targetClearMm: Millimeters,
  anchor: 'start' | 'end' = 'start',
): LevelGraphPatch | null {
  const wall = level.walls[wallId];
  if (!wall) return null;
  const endpoints = getWallEndpoints(level, wall);
  if (!endpoints) return null;

  const polygons = computeWallPolygons(level);
  const poly = polygons[wallId];
  if (!poly) return null;

  const { dx, dz } = getWallDirection(level, wall);
  const desiredClear = Math.max(0, roundMm(targetClearMm));
  const rawDelta = roundMm(desiredClear - poly.interiorClearLengthMm);

  const minDelta = MIN_WALL_LENGTH_MM - poly.centerlineLengthMm;
  const delta = Math.max(minDelta, rawDelta);

  const nodes: Record<string, WallNode> = {};
  for (const [id, node] of Object.entries(level.nodes)) {
    nodes[id] = { ...node };
  }
  const walls: Record<string, WallSegment> = {};
  for (const [id, w] of Object.entries(level.walls)) {
    walls[id] = {
      ...w,
      leftMaterial: { ...w.leftMaterial },
      rightMaterial: { ...w.rightMaterial },
    };
  }

  if (anchor === 'start') {
    const endNode = nodes[wall.endNodeId];
    nodes[wall.endNodeId] = {
      ...endNode,
      x: roundMm(endNode.x + dx * delta),
      z: roundMm(endNode.z + dz * delta),
    };
  } else {
    const startNode = nodes[wall.startNodeId];
    nodes[wall.startNodeId] = {
      ...startNode,
      x: roundMm(startNode.x - dx * delta),
      z: roundMm(startNode.z - dz * delta),
    };
  }

  return {
    nodes,
    walls,
    openings: { ...level.openings },
  };
}
