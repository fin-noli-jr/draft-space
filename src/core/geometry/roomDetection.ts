import type { Level, Millimeters, Point2D, WallSegment } from '@/types/project';
import {
  clipPolygonBoundsOverlapAreaMm2,
  polygonBounds,
  polygonCentroid,
  signedPolygonAreaMm2,
  type PolygonBounds,
} from './polygon2d';
import { computeWallPolygons } from './wallMiter';

const MIN_ROOM_AREA_MM2 = 10_000; // 0.01 m²

export interface DetectedRoom {
  cycleKey: string;
  nodeIds: string[];
  centerPolygon: Point2D[];
  innerPolygon: Point2D[];
  areaMm2: number;
  cutoutAreaMm2: number;
  netAreaMm2: number;
  centroid: Point2D;
  bounds: PolygonBounds;
}

interface HalfEdge {
  id: string;
  wall: WallSegment;
  fromId: string;
  toId: string;
  angle: number;
  twinId: string;
}

function canonicalCycleKey(nodeIds: string[]): string {
  const n = nodeIds.length;
  if (n === 0) return '';
  let bestIdx = 0;
  for (let i = 1; i < n; i++) {
    if (nodeIds[i] < nodeIds[bestIdx]) {
      bestIdx = i;
    }
  }
  const rotated: string[] = [];
  for (let i = 0; i < n; i++) {
    rotated.push(nodeIds[(bestIdx + i) % n]);
  }
  return rotated.join('|');
}

function pruneDanglingWalls(level: Level): {
  activeNodeIds: Set<string>;
  activeWalls: WallSegment[];
} {
  const activeWalls = new Map<string, WallSegment>();
  const adjacency = new Map<string, Set<string>>();

  for (const wall of Object.values(level.walls)) {
    if (wall.startNodeId === wall.endNodeId) continue;
    if (!level.nodes[wall.startNodeId] || !level.nodes[wall.endNodeId]) continue;

    activeWalls.set(wall.id, wall);
    if (!adjacency.has(wall.startNodeId)) adjacency.set(wall.startNodeId, new Set());
    if (!adjacency.has(wall.endNodeId)) adjacency.set(wall.endNodeId, new Set());
    adjacency.get(wall.startNodeId)!.add(wall.id);
    adjacency.get(wall.endNodeId)!.add(wall.id);
  }

  const queue: string[] = [];
  for (const [nodeId, walls] of adjacency.entries()) {
    if (walls.size <= 1) queue.push(nodeId);
  }

  while (queue.length > 0) {
    const nodeId = queue.pop()!;
    const walls = adjacency.get(nodeId);
    if (!walls || walls.size === 0) {
      adjacency.delete(nodeId);
      continue;
    }

    for (const wallId of Array.from(walls)) {
      const wall = activeWalls.get(wallId);
      if (!wall) continue;
      activeWalls.delete(wallId);

      const otherId = wall.startNodeId === nodeId ? wall.endNodeId : wall.startNodeId;
      const otherWalls = adjacency.get(otherId);
      if (otherWalls) {
        otherWalls.delete(wallId);
        if (otherWalls.size <= 1) {
          queue.push(otherId);
        }
      }
    }
    adjacency.delete(nodeId);
  }

  return {
    activeNodeIds: new Set(adjacency.keys()),
    activeWalls: Array.from(activeWalls.values()),
  };
}

/**
 * Detect enclosed minimal rooms via planar half-edge cycle walking.
 * - Excludes unbounded outer faces and dangling 1-degree wall spurs.
 * - Derives `innerPolygon` from mitered wall inner faces (excluding wall thickness).
 * - Subtracts overlapping `FloorZone` cutouts (`isCutout === true`).
 */
export function detectRooms(level: Level): DetectedRoom[] {
  const { activeWalls } = pruneDanglingWalls(level);
  if (activeWalls.length < 3) return [];

  const wallPolygons = computeWallPolygons(level);
  const halfEdges = new Map<string, HalfEdge>();
  const outgoing = new Map<string, HalfEdge[]>();

  for (const wall of activeWalls) {
    const start = level.nodes[wall.startNodeId];
    const end = level.nodes[wall.endNodeId];
    if (!start || !end) continue;

    const fwdId = `${wall.id}:fwd`;
    const revId = `${wall.id}:rev`;
    const dx = end.x - start.x;
    const dz = end.z - start.z;

    const fwd: HalfEdge = {
      id: fwdId,
      wall,
      fromId: start.id,
      toId: end.id,
      angle: Math.atan2(dz, dx),
      twinId: revId,
    };
    const rev: HalfEdge = {
      id: revId,
      wall,
      fromId: end.id,
      toId: start.id,
      angle: Math.atan2(-dz, -dx),
      twinId: fwdId,
    };

    halfEdges.set(fwdId, fwd);
    halfEdges.set(revId, rev);

    if (!outgoing.has(fwd.fromId)) outgoing.set(fwd.fromId, []);
    if (!outgoing.has(rev.fromId)) outgoing.set(rev.fromId, []);
    outgoing.get(fwd.fromId)!.push(fwd);
    outgoing.get(rev.fromId)!.push(rev);
  }

  // Sort outgoing half-edges at every node by ascending atan2(dz, dx).
  // Stepping to (indexOf(twin) - 1 + deg) % deg keeps the bounded interior on the LEFT side.
  const indexInOutgoing = new Map<string, number>();
  for (const list of outgoing.values()) {
    list.sort((a, b) => a.angle - b.angle);
    for (let i = 0; i < list.length; i++) {
      indexInOutgoing.set(list[i].id, i);
    }
  }

  const visited = new Set<string>();
  const seenCycles = new Set<string>();
  const rooms: DetectedRoom[] = [];
  const cutoutZones = Object.values(level.floorZones).filter(
    (z) => z.isCutout && z.points.length >= 3,
  );

  for (const startEdge of halfEdges.values()) {
    if (visited.has(startEdge.id)) continue;

    const cycleEdges: HalfEdge[] = [];
    let curr: HalfEdge | undefined = startEdge;
    let closed = false;
    const maxSteps = halfEdges.size + 1;

    for (let step = 0; step < maxSteps && curr; step++) {
      if (visited.has(curr.id)) {
        closed = curr.id === startEdge.id;
        break;
      }
      visited.add(curr.id);
      cycleEdges.push(curr);

      const outList = outgoing.get(curr.toId);
      const twinIdx = indexInOutgoing.get(curr.twinId);
      if (!outList || twinIdx === undefined || outList.length === 0) {
        break;
      }
      const nextIdx = (twinIdx - 1 + outList.length) % outList.length;
      curr = outList[nextIdx];
      if (curr.id === startEdge.id) {
        closed = true;
        break;
      }
    }

    if (!closed || cycleEdges.length < 3) continue;

    const nodeIds = cycleEdges.map((e) => e.fromId);
    const centerPolygon = nodeIds.map((id) => {
      const n = level.nodes[id];
      return { x: n.x, z: n.z };
    });

    // Unbounded outer boundary faces have negative signed area.
    const centerSignedArea = signedPolygonAreaMm2(centerPolygon);
    if (centerSignedArea <= MIN_ROOM_AREA_MM2) continue;

    const cycleKey = canonicalCycleKey(nodeIds);
    if (seenCycles.has(cycleKey)) continue;
    seenCycles.add(cycleKey);

    // Derive exact inner polygon from the LEFT mitered face of each directed edge.
    const innerPolygon: Point2D[] = [];
    for (const edge of cycleEdges) {
      const poly = wallPolygons[edge.wall.id];
      if (!poly) {
        const node = level.nodes[edge.fromId];
        innerPolygon.push({ x: node.x, z: node.z });
        continue;
      }
      const isForward = edge.wall.startNodeId === edge.fromId;
      const p = isForward ? poly.startLeft : poly.endRight;
      innerPolygon.push({ x: p.x, z: p.z });
    }

    const innerSignedArea = signedPolygonAreaMm2(innerPolygon);
    const areaMm2: Millimeters = Math.max(0, Math.round(innerSignedArea));
    if (areaMm2 < MIN_ROOM_AREA_MM2) continue;

    let rawCutout = 0;
    for (const zone of cutoutZones) {
      rawCutout += clipPolygonBoundsOverlapAreaMm2(innerPolygon, zone.points);
    }
    const cutoutAreaMm2 = Math.min(areaMm2, Math.round(rawCutout));
    const netAreaMm2 = Math.max(0, areaMm2 - cutoutAreaMm2);

    rooms.push({
      cycleKey,
      nodeIds,
      centerPolygon,
      innerPolygon,
      areaMm2,
      cutoutAreaMm2,
      netAreaMm2,
      centroid: polygonCentroid(innerPolygon),
      bounds: polygonBounds(innerPolygon),
    });
  }

  rooms.sort((a, b) => a.cycleKey.localeCompare(b.cycleKey));
  return rooms;
}
