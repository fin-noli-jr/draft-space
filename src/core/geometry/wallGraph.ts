import {
  DEFAULT_MATERIALS,
  MIN_WALL_LENGTH_MM,
  WALL_THICKNESS_BY_KIND,
} from '@/core/constants';
import { roundMm } from '@/core/units';
import type {
  Level,
  LevelGraphPatch,
  Millimeters,
  Point2D,
  WallKind,
  WallNode,
  WallOpening,
  WallSegment,
} from '@/types/project';
import { distanceBetween, pointToSegmentDistance } from './polygon2d';

let fallbackCounter = 1;

function nextId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${fallbackCounter.toString(36).padStart(6, '0')}`;
}

function uniqueId(prefix: string, existing: Record<string, unknown>): string {
  let candidate = nextId(prefix);
  while (candidate in existing) {
    candidate = nextId(prefix);
  }
  return candidate;
}

function cloneMaterialsForWallKind(kind: WallKind) {
  switch (kind) {
    case 'exterior':
      return {
        leftMaterial: { ...DEFAULT_MATERIALS.interiorWhite },
        rightMaterial: { ...DEFAULT_MATERIALS.exteriorPlaster },
      };
    case 'interior':
      return {
        leftMaterial: { ...DEFAULT_MATERIALS.wallPaint },
        rightMaterial: { ...DEFAULT_MATERIALS.wallPaint },
      };
    case 'parapet':
      return {
        leftMaterial: { ...DEFAULT_MATERIALS.parapetConcrete },
        rightMaterial: { ...DEFAULT_MATERIALS.parapetConcrete },
      };
    case 'railing':
      return {
        leftMaterial: { ...DEFAULT_MATERIALS.glassRailing },
        rightMaterial: { ...DEFAULT_MATERIALS.glassRailing },
      };
  }
}

function cloneLevelGraph(level: Level): Required<Pick<LevelGraphPatch, 'nodes' | 'walls' | 'openings'>> &
  Pick<LevelGraphPatch, 'floorZones' | 'roomMetas'> {
  const nodes: Record<string, WallNode> = {};
  for (const [id, node] of Object.entries(level.nodes)) {
    nodes[id] = { ...node };
  }
  const walls: Record<string, WallSegment> = {};
  for (const [id, wall] of Object.entries(level.walls)) {
    walls[id] = {
      ...wall,
      leftMaterial: { ...wall.leftMaterial },
      rightMaterial: { ...wall.rightMaterial },
    };
  }
  const openings: Record<string, WallOpening> = {};
  for (const [id, opening] of Object.entries(level.openings)) {
    openings[id] = {
      ...opening,
      frameMaterial: { ...opening.frameMaterial },
      panelMaterial: { ...opening.panelMaterial },
    };
  }
  return { nodes, walls, openings };
}

function buildWorkingLevel(level: Level, patch: LevelGraphPatch): Level {
  return {
    ...level,
    nodes: patch.nodes,
    walls: patch.walls,
    openings: patch.openings ?? level.openings,
  };
}

/** Return the start and end `WallNode` of a wall segment, or null if missing. */
export function getWallEndpoints(
  level: Level,
  wall: WallSegment,
): { start: WallNode; end: WallNode } | null {
  const start = level.nodes[wall.startNodeId];
  const end = level.nodes[wall.endNodeId];
  if (!start || !end) return null;
  return { start, end };
}

/** Centerline length of a wall in integer millimeters. */
export function getWallLengthMm(level: Level, wall: WallSegment): Millimeters {
  const endpoints = getWallEndpoints(level, wall);
  if (!endpoints) return 0;
  return roundMm(distanceBetween(endpoints.start, endpoints.end));
}

/** Angle of the wall centerline in radians (`atan2(dz, dx)`). */
export function getWallAngleRad(level: Level, wall: WallSegment): number {
  const endpoints = getWallEndpoints(level, wall);
  if (!endpoints) return 0;
  return Math.atan2(
    endpoints.end.z - endpoints.start.z,
    endpoints.end.x - endpoints.start.x,
  );
}

/** Unit direction vector from wall start node to end node. */
export function getWallDirection(
  level: Level,
  wall: WallSegment,
): { dx: number; dz: number } {
  const endpoints = getWallEndpoints(level, wall);
  if (!endpoints) return { dx: 1, dz: 0 };
  const dx = endpoints.end.x - endpoints.start.x;
  const dz = endpoints.end.z - endpoints.start.z;
  const len = Math.hypot(dx, dz);
  if (len <= 1e-9) return { dx: 1, dz: 0 };
  return { dx: dx / len, dz: dz / len };
}

/** Left-hand perpendicular unit vector `(-dz, dx)`. */
export function getWallNormal(
  level: Level,
  wall: WallSegment,
): { nx: number; nz: number } {
  const { dx, dz } = getWallDirection(level, wall);
  return { nx: -dz, nz: dx };
}

/** Effective wall height in mm (`wall.heightOverride ?? level.wallHeight`). */
export function getWallHeightMm(level: Level, wall: WallSegment): Millimeters {
  return roundMm(wall.heightOverride ?? level.wallHeight);
}

/** Find the closest `WallNode` within `maxDistMm`. */
export function findNearestNode(
  level: Level,
  point: Point2D,
  maxDistMm: number = Infinity,
): WallNode | null {
  let best: WallNode | null = null;
  let bestDist = maxDistMm;

  for (const node of Object.values(level.nodes)) {
    const dist = distanceBetween(point, node);
    if (dist <= bestDist) {
      bestDist = dist;
      best = node;
    }
  }
  return best;
}

function findWallBetweenNodes(
  walls: Record<string, WallSegment>,
  aId: string,
  bId: string,
): WallSegment | null {
  for (const wall of Object.values(walls)) {
    if (
      (wall.startNodeId === aId && wall.endNodeId === bId) ||
      (wall.startNodeId === bId && wall.endNodeId === aId)
    ) {
      return wall;
    }
  }
  return null;
}

/**
 * Split a wall segment at the projection of `point` and reassign hosted openings
 * to whichever new half contains their center.
 */
export function splitWallAtPoint(
  level: Level,
  wallId: string,
  point: Point2D,
  mergeDistMm: number = 15,
): { patch: LevelGraphPatch; newNodeId: string } | null {
  const wall = level.walls[wallId];
  if (!wall) return null;
  const endpoints = getWallEndpoints(level, wall);
  if (!endpoints) return null;

  const { start, end } = endpoints;
  const totalLen = distanceBetween(start, end);
  if (totalLen <= 1e-6) return null;

  const { closest } = pointToSegmentDistance(point, start, end);
  const splitPoint: Point2D = { x: roundMm(closest.x), z: roundMm(closest.z) };
  const distFromStart = distanceBetween(start, splitPoint);
  const distFromEnd = distanceBetween(end, splitPoint);

  const graph = cloneLevelGraph(level);

  if (distFromStart <= mergeDistMm) {
    return { patch: graph, newNodeId: start.id };
  }
  if (distFromEnd <= mergeDistMm) {
    return { patch: graph, newNodeId: end.id };
  }

  const newNodeId = uniqueId('node', graph.nodes);
  graph.nodes[newNodeId] = { id: newNodeId, x: splitPoint.x, z: splitPoint.z };

  const wall1Id = wall.id;
  const wall2Id = uniqueId('wall', graph.walls);

  const wall1: WallSegment = {
    ...wall,
    id: wall1Id,
    startNodeId: start.id,
    endNodeId: newNodeId,
    leftMaterial: { ...wall.leftMaterial },
    rightMaterial: { ...wall.rightMaterial },
  };
  const wall2: WallSegment = {
    ...wall,
    id: wall2Id,
    startNodeId: newNodeId,
    endNodeId: end.id,
    leftMaterial: { ...wall.leftMaterial },
    rightMaterial: { ...wall.rightMaterial },
  };

  graph.walls[wall1Id] = wall1;
  graph.walls[wall2Id] = wall2;

  const splitDistMm = roundMm(distFromStart);
  const wall1LenMm = splitDistMm;
  const wall2LenMm = Math.max(0, roundMm(distanceBetween(splitPoint, end)));

  for (const opening of Object.values(graph.openings)) {
    if (opening.wallId !== wallId) continue;
    const center = opening.offsetMm + opening.width * 0.5;
    if (center <= splitDistMm) {
      const maxOffset = Math.max(0, wall1LenMm - opening.width);
      opening.wallId = wall1Id;
      opening.offsetMm = roundMm(Math.max(0, Math.min(maxOffset, opening.offsetMm)));
    } else {
      const maxOffset = Math.max(0, wall2LenMm - opening.width);
      opening.wallId = wall2Id;
      opening.offsetMm = roundMm(
        Math.max(0, Math.min(maxOffset, opening.offsetMm - splitDistMm)),
      );
    }
  }

  return { patch: graph, newNodeId };
}

function findClosestWallForSnap(
  level: Level,
  point: Point2D,
  maxDistMm: number,
): { wallId: string; distance: number } | null {
  let bestWallId: string | null = null;
  let bestDist = maxDistMm;

  for (const wall of Object.values(level.walls)) {
    const endpoints = getWallEndpoints(level, wall);
    if (!endpoints) continue;
    const hit = pointToSegmentDistance(point, endpoints.start, endpoints.end);
    if (hit.t > 0 && hit.t < 1 && hit.distance <= bestDist) {
      bestDist = hit.distance;
      bestWallId = wall.id;
    }
  }

  return bestWallId ? { wallId: bestWallId, distance: bestDist } : null;
}

function resolveOrCreateEndpointNode(
  working: Level,
  graph: Required<Pick<LevelGraphPatch, 'nodes' | 'walls' | 'openings'>>,
  point: Point2D,
  snapNodeDistMm: number,
): { nodeId: string; graph: Required<Pick<LevelGraphPatch, 'nodes' | 'walls' | 'openings'>> } {
  const rounded: Point2D = { x: roundMm(point.x), z: roundMm(point.z) };

  const nearest = findNearestNode(working, rounded, snapNodeDistMm);
  if (nearest) {
    return { nodeId: nearest.id, graph };
  }

  const wallHit = findClosestWallForSnap(working, rounded, snapNodeDistMm);
  if (wallHit) {
    const split = splitWallAtPoint(working, wallHit.wallId, rounded, Math.min(15, snapNodeDistMm));
    if (split) {
      const nextGraph = {
        nodes: split.patch.nodes,
        walls: split.patch.walls,
        openings: split.patch.openings ?? graph.openings,
      };
      return { nodeId: split.newNodeId, graph: nextGraph };
    }
  }

  const newNodeId = uniqueId('node', graph.nodes);
  graph.nodes[newNodeId] = { id: newNodeId, x: rounded.x, z: rounded.z };
  return { nodeId: newNodeId, graph };
}

export interface CreateWallOptions {
  thickness?: Millimeters;
  heightOverride?: Millimeters;
  snapNodeDistMm?: Millimeters;
}

/**
 * Create a wall between two points, reusing nearby nodes and auto-splitting
 * existing walls when an endpoint lands on a T-junction.
 */
export function createWallBetweenPoints(
  level: Level,
  start: Point2D,
  end: Point2D,
  kind: WallKind,
  options: CreateWallOptions = {},
): LevelGraphPatch {
  const snapNodeDistMm = options.snapNodeDistMm ?? 60;
  let graph = cloneLevelGraph(level);

  const dist = distanceBetween(start, end);
  if (dist < Math.min(MIN_WALL_LENGTH_MM, 10)) {
    return graph;
  }

  const startRes = resolveOrCreateEndpointNode(
    buildWorkingLevel(level, graph),
    graph,
    start,
    snapNodeDistMm,
  );
  graph = startRes.graph;

  const endRes = resolveOrCreateEndpointNode(
    buildWorkingLevel(level, graph),
    graph,
    end,
    snapNodeDistMm,
  );
  graph = endRes.graph;

  if (startRes.nodeId === endRes.nodeId) {
    return graph;
  }

  const existing = findWallBetweenNodes(graph.walls, startRes.nodeId, endRes.nodeId);
  if (existing) {
    return graph;
  }

  const wallId = uniqueId('wall', graph.walls);
  const mats = cloneMaterialsForWallKind(kind);
  const thickness = roundMm(options.thickness ?? WALL_THICKNESS_BY_KIND[kind]);

  const wall: WallSegment = {
    id: wallId,
    startNodeId: startRes.nodeId,
    endNodeId: endRes.nodeId,
    kind,
    thickness,
    ...(options.heightOverride !== undefined
      ? { heightOverride: roundMm(options.heightOverride) }
      : {}),
    leftMaterial: mats.leftMaterial,
    rightMaterial: mats.rightMaterial,
  };

  graph.walls[wallId] = wall;
  return graph;
}

/**
 * Create a rectangular room of 4 connected mitered walls between opposite corners,
 * reusing existing corner nodes and auto-splitting intersecting walls when close.
 */
export function createRectRoomPatch(
  level: Level,
  cornerA: Point2D,
  cornerB: Point2D,
  kind: WallKind,
  options: { thickness?: Millimeters } = {},
): LevelGraphPatch {
  const minX = roundMm(Math.min(cornerA.x, cornerB.x));
  const maxX = roundMm(Math.max(cornerA.x, cornerB.x));
  const minZ = roundMm(Math.min(cornerA.z, cornerB.z));
  const maxZ = roundMm(Math.max(cornerA.z, cornerB.z));

  if (maxX - minX < 10 || maxZ - minZ < 10) {
    return cloneLevelGraph(level);
  }

  const corners: [Point2D, Point2D, Point2D, Point2D] = [
    { x: minX, z: minZ },
    { x: maxX, z: minZ },
    { x: maxX, z: maxZ },
    { x: minX, z: maxZ },
  ];

  let working = level;
  let patch: LevelGraphPatch = cloneLevelGraph(level);

  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    patch = createWallBetweenPoints(working, a, b, kind, {
      thickness: options.thickness,
    });
    working = buildWorkingLevel(working, patch);
  }

  return patch;
}

/** Delete a wall, its hosted openings, and any nodes that become orphaned. */
export function deleteWallPatch(level: Level, wallId: string): LevelGraphPatch {
  const graph = cloneLevelGraph(level);
  const removed = graph.walls[wallId];
  if (!removed) return graph;

  delete graph.walls[wallId];

  for (const [opId, opening] of Object.entries(graph.openings)) {
    if (opening.wallId === wallId) {
      delete graph.openings[opId];
    }
  }

  const usedNodes = new Set<string>();
  for (const wall of Object.values(graph.walls)) {
    usedNodes.add(wall.startNodeId);
    usedNodes.add(wall.endNodeId);
  }

  for (const nodeId of Object.keys(graph.nodes)) {
    if (!usedNodes.has(nodeId)) {
      delete graph.nodes[nodeId];
    }
  }

  return graph;
}

/**
 * Merge wall nodes closer than `toleranceMm`, remapping wall endpoints and
 * pruning degenerate self-loops, duplicate walls, and orphaned openings/nodes.
 */
export function mergeCloseNodes(
  level: Level,
  toleranceMm: number = 20,
): LevelGraphPatch {
  const graph = cloneLevelGraph(level);
  const nodeIds = Object.keys(graph.nodes).sort();
  const redirect = new Map<string, string>();

  const findRoot = (id: string): string => {
    let curr = id;
    while (redirect.has(curr)) {
      curr = redirect.get(curr)!;
    }
    return curr;
  };

  for (let i = 0; i < nodeIds.length; i++) {
    const idA = nodeIds[i];
    if (redirect.has(idA)) continue;
    const nodeA = graph.nodes[idA];
    if (!nodeA) continue;

    for (let j = i + 1; j < nodeIds.length; j++) {
      const idB = nodeIds[j];
      if (redirect.has(idB)) continue;
      const nodeB = graph.nodes[idB];
      if (!nodeB) continue;

      if (distanceBetween(nodeA, nodeB) <= toleranceMm) {
        redirect.set(idB, idA);
      }
    }
  }

  if (redirect.size === 0) return graph;

  const seenPairs = new Map<string, string>();
  const removedWallIds = new Set<string>();

  for (const [wallId, wall] of Object.entries(graph.walls)) {
    const startId = findRoot(wall.startNodeId);
    const endId = findRoot(wall.endNodeId);

    if (startId === endId) {
      delete graph.walls[wallId];
      removedWallIds.add(wallId);
      continue;
    }

    const pairKey = startId < endId ? `${startId}|${endId}` : `${endId}|${startId}`;
    if (seenPairs.has(pairKey)) {
      delete graph.walls[wallId];
      removedWallIds.add(wallId);
      continue;
    }

    seenPairs.set(pairKey, wallId);
    wall.startNodeId = startId;
    wall.endNodeId = endId;
  }

  if (removedWallIds.size > 0) {
    for (const [opId, opening] of Object.entries(graph.openings)) {
      if (removedWallIds.has(opening.wallId)) {
        delete graph.openings[opId];
      }
    }
  }

  const usedNodes = new Set<string>();
  for (const wall of Object.values(graph.walls)) {
    usedNodes.add(wall.startNodeId);
    usedNodes.add(wall.endNodeId);
  }

  for (const nodeId of Object.keys(graph.nodes)) {
    if (redirect.has(nodeId) || !usedNodes.has(nodeId)) {
      delete graph.nodes[nodeId];
    }
  }

  return graph;
}
