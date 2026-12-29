import { DEFAULT_MATERIALS, WALL_THICKNESS_BY_KIND } from '@/core/constants';
import { detectRooms } from '@/core/geometry/roomDetection';
import { roundMm } from '@/core/units';
import type {
  AssetParamValue,
  FloorZone,
  Level,
  MaterialAssignment,
  Millimeters,
  OpeningKind,
  PlacedAsset,
  Point2D,
  WallKind,
  WallNode,
  WallOpening,
  WallSegment,
} from '@/types/project';
import { getAssetDefinition } from '../registry';

export interface NodeSpec {
  id: string;
  x: Millimeters;
  z: Millimeters;
}

export function buildNodes(specs: NodeSpec[]): Record<string, WallNode> {
  const out: Record<string, WallNode> = {};
  for (const s of specs) {
    out[s.id] = { id: s.id, x: roundMm(s.x), z: roundMm(s.z) };
  }
  return out;
}

export function makeWall(
  id: string,
  startNodeId: string,
  endNodeId: string,
  kind: WallKind = 'exterior',
  opts?: {
    thickness?: Millimeters;
    heightOverride?: Millimeters;
    leftMaterial?: MaterialAssignment;
    rightMaterial?: MaterialAssignment;
  },
): WallSegment {
  const defaultLeft =
    kind === 'parapet'
      ? DEFAULT_MATERIALS.parapetConcrete
      : kind === 'railing'
        ? DEFAULT_MATERIALS.glassRailing
        : kind === 'exterior'
          ? DEFAULT_MATERIALS.exteriorPlaster
          : DEFAULT_MATERIALS.wallPaint;

  const defaultRight =
    kind === 'parapet'
      ? DEFAULT_MATERIALS.parapetConcrete
      : kind === 'railing'
        ? DEFAULT_MATERIALS.glassRailing
        : DEFAULT_MATERIALS.wallPaint;

  return {
    id,
    startNodeId,
    endNodeId,
    kind,
    thickness: opts?.thickness ?? WALL_THICKNESS_BY_KIND[kind],
    ...(opts?.heightOverride !== undefined ? { heightOverride: roundMm(opts.heightOverride) } : {}),
    leftMaterial: opts?.leftMaterial ? { ...opts.leftMaterial } : { ...defaultLeft },
    rightMaterial: opts?.rightMaterial ? { ...opts.rightMaterial } : { ...defaultRight },
  };
}

export function makeOpening(
  id: string,
  wallId: string,
  kind: OpeningKind,
  offsetMm: Millimeters,
  opts?: {
    width?: Millimeters;
    height?: Millimeters;
    sillHeight?: Millimeters;
    swingSide?: 'left' | 'right';
    hingeEnd?: 'start' | 'end';
    frameMaterial?: MaterialAssignment;
    panelMaterial?: MaterialAssignment;
  },
): WallOpening {
  const isDoor = kind !== 'casement-window' && kind !== 'picture-window';
  const defaultW =
    kind === 'sliding-door' || kind === 'picture-window'
      ? 1800
      : kind === 'double-door'
        ? 1600
        : kind === 'casement-window'
          ? 1200
          : kind === 'archway'
            ? 1200
            : 900;
  const defaultH = isDoor ? 2100 : kind === 'picture-window' ? 1400 : 1200;
  const defaultSill = isDoor ? 0 : kind === 'picture-window' ? 750 : 900;

  return {
    id,
    wallId,
    kind,
    offsetMm: roundMm(offsetMm),
    width: roundMm(opts?.width ?? defaultW),
    height: roundMm(opts?.height ?? defaultH),
    sillHeight: roundMm(opts?.sillHeight ?? defaultSill),
    swingSide: opts?.swingSide ?? 'right',
    hingeEnd: opts?.hingeEnd ?? 'start',
    frameMaterial: opts?.frameMaterial ? { ...opts.frameMaterial } : { ...DEFAULT_MATERIALS.windowFrame },
    panelMaterial: opts?.panelMaterial
      ? { ...opts.panelMaterial }
      : isDoor && kind !== 'sliding-door'
        ? { ...DEFAULT_MATERIALS.doorWood }
        : { ...DEFAULT_MATERIALS.glassClear },
  };
}

export function makeRectZone(
  id: string,
  name: string,
  x1: Millimeters,
  z1: Millimeters,
  x2: Millimeters,
  z2: Millimeters,
  material: MaterialAssignment,
  opts?: { isCutout?: boolean; elevationOffsetMm?: Millimeters },
): FloorZone {
  const minX = roundMm(Math.min(x1, x2));
  const maxX = roundMm(Math.max(x1, x2));
  const minZ = roundMm(Math.min(z1, z2));
  const maxZ = roundMm(Math.max(z1, z2));
  const points: Point2D[] = [
    { x: minX, z: minZ },
    { x: maxX, z: minZ },
    { x: maxX, z: maxZ },
    { x: minX, z: maxZ },
  ];
  return {
    id,
    name,
    points,
    isCutout: opts?.isCutout ?? false,
    elevationOffsetMm: roundMm(opts?.elevationOffsetMm ?? 0),
    material: { ...material },
  };
}

export function makeAsset(
  id: string,
  assetTypeId: string,
  x: Millimeters,
  z: Millimeters,
  opts?: {
    name?: string;
    rotationDeg?: number;
    width?: Millimeters;
    depth?: Millimeters;
    height?: Millimeters;
    elevationMm?: Millimeters;
    params?: Record<string, AssetParamValue>;
    materials?: Record<string, MaterialAssignment>;
  },
): PlacedAsset {
  const def = getAssetDefinition(assetTypeId);
  const materials: Record<string, MaterialAssignment> = {};
  if (def) {
    for (const [slotId, mat] of Object.entries(def.defaultMaterials)) {
      materials[slotId] = { ...mat };
    }
  }
  if (opts?.materials) {
    for (const [slotId, mat] of Object.entries(opts.materials)) {
      materials[slotId] = { ...mat };
    }
  }
  return {
    id,
    assetTypeId,
    ...(opts?.name ? { name: opts.name } : {}),
    x: roundMm(x),
    z: roundMm(z),
    elevationMm: roundMm(opts?.elevationMm ?? def?.defaultElevationMm ?? 0),
    rotationDeg: ((opts?.rotationDeg ?? 0) % 360 + 360) % 360,
    width: roundMm(opts?.width ?? def?.defaultWidth ?? 1000),
    depth: roundMm(opts?.depth ?? def?.defaultDepth ?? 1000),
    height: roundMm(opts?.height ?? def?.defaultHeight ?? 800),
    ...(opts?.params ? { params: { ...opts.params } } : {}),
    materials,
  };
}

export interface RoomHint {
  x: Millimeters;
  z: Millimeters;
  name: string;
  floorMaterial: MaterialAssignment;
  showAreaLabel?: boolean;
}

/**
 * Automatically matches each RoomHint point to the exact canonical half-edge
 * `cycleKey` returned by `detectRooms(level)`. Zero brittle hard-coded key strings!
 */
export function assignRoomMetas(level: Level, hints: RoomHint[]): Level {
  const rooms = detectRooms(level);
  const roomMetas: Level['roomMetas'] = { ...level.roomMetas };

  for (const hint of hints) {
    const match = rooms.find(
      (r) =>
        hint.x >= r.bounds.minX &&
        hint.x <= r.bounds.maxX &&
        hint.z >= r.bounds.minZ &&
        hint.z <= r.bounds.maxZ,
    );
    if (match) {
      roomMetas[match.cycleKey] = {
        cycleKey: match.cycleKey,
        name: hint.name,
        floorMaterial: { ...hint.floorMaterial },
        showAreaLabel: hint.showAreaLabel ?? true,
      };
    }
  }

  return { ...level, roomMetas };
}

export function indexById<T extends { id: string }>(items: T[]): Record<string, T> {
  const out: Record<string, T> = {};
  for (const item of items) {
    out[item.id] = item;
  }
  return out;
}
