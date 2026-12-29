import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { z } from 'zod';
import type { ProjectDocument } from '@/types';

const MaterialPresetSchema = z.enum([
  'paint',
  'plaster',
  'wood',
  'tile',
  'concrete',
  'metal',
  'fabric',
  'glass',
  'grass',
]);

const MaterialAssignmentSchema = z.object({
  preset: MaterialPresetSchema,
  color: z.string().min(1),
  scale: z.number().positive().optional(),
});

const Point2DSchema = z.object({
  x: z.number().finite(),
  z: z.number().finite(),
});

const LotConfigSchema = z.object({
  width: z.number().finite().positive(),
  depth: z.number().finite().positive(),
  setbackFront: z.number().finite().nonnegative(),
  setbackSides: z.number().finite().nonnegative(),
  setbackRear: z.number().finite().nonnegative(),
  groundMaterial: MaterialAssignmentSchema,
  visible: z.boolean(),
});

const ProjectSettingsSchema = z.object({
  displayUnit: z.enum(['m', 'cm', 'mm', 'ft-in']),
  dimensionRef: z.enum(['interior-clear', 'centerline']),
  gridSnapMm: z.number().finite().positive(),
  angleSnapDeg: z.number().finite().nonnegative(),
  northAngleDeg: z.number().finite(),
  sunHour: z.number().finite().min(0).max(24),
  lot: LotConfigSchema,
});

const WallNodeSchema = z.object({
  id: z.string().min(1),
  x: z.number().finite(),
  z: z.number().finite(),
});

const WallSegmentSchema = z.object({
  id: z.string().min(1),
  startNodeId: z.string().min(1),
  endNodeId: z.string().min(1),
  kind: z.enum(['exterior', 'interior', 'parapet', 'railing']),
  thickness: z.number().finite().positive(),
  heightOverride: z.number().finite().positive().optional(),
  leftMaterial: MaterialAssignmentSchema,
  rightMaterial: MaterialAssignmentSchema,
});

const WallOpeningSchema = z.object({
  id: z.string().min(1),
  wallId: z.string().min(1),
  kind: z.enum([
    'single-door',
    'double-door',
    'sliding-door',
    'archway',
    'casement-window',
    'picture-window',
  ]),
  offsetMm: z.number().finite().nonnegative(),
  width: z.number().finite().positive(),
  height: z.number().finite().positive(),
  sillHeight: z.number().finite().nonnegative(),
  swingSide: z.enum(['left', 'right']),
  hingeEnd: z.enum(['start', 'end']),
  frameMaterial: MaterialAssignmentSchema,
  panelMaterial: MaterialAssignmentSchema,
});

const FloorZoneSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  points: z.array(Point2DSchema).min(3),
  isCutout: z.boolean(),
  elevationOffsetMm: z.number().finite(),
  material: MaterialAssignmentSchema,
});

const RoomMetaSchema = z.object({
  cycleKey: z.string().min(1),
  name: z.string(),
  floorMaterial: MaterialAssignmentSchema,
  showAreaLabel: z.boolean(),
});

const PlacedAssetSchema = z.object({
  id: z.string().min(1),
  assetTypeId: z.string().min(1),
  name: z.string().optional(),
  x: z.number().finite(),
  z: z.number().finite(),
  elevationMm: z.number().finite(),
  rotationDeg: z.number().finite(),
  width: z.number().finite().positive(),
  depth: z.number().finite().positive(),
  height: z.number().finite().positive(),
  params: z.record(z.string(), z.union([z.number(), z.boolean(), z.string()])).optional(),
  materials: z.record(z.string(), MaterialAssignmentSchema),
  locked: z.boolean().optional(),
});

const LevelSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  index: z.number().int().nonnegative(),
  kind: z.enum(['story', 'rooftop']),
  elevation: z.number().finite(),
  wallHeight: z.number().finite().positive(),
  slabThickness: z.number().finite().positive(),
  hasCeiling: z.boolean(),
  nodes: z.record(z.string(), WallNodeSchema),
  walls: z.record(z.string(), WallSegmentSchema),
  openings: z.record(z.string(), WallOpeningSchema),
  floorZones: z.record(z.string(), FloorZoneSchema),
  roomMetas: z.record(z.string(), RoomMetaSchema),
  assets: z.record(z.string(), PlacedAssetSchema),
});

export const ProjectDocumentSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  name: z.string().min(1),
  updatedAt: z.string().min(1),
  settings: ProjectSettingsSchema,
  levels: z.array(LevelSchema).min(1),
});

const HASH_PREFIX = 'plan=';

export function parseAndValidateProjectJson(rawJson: string): ProjectDocument {
  const parsed: unknown = JSON.parse(rawJson);
  const result = ProjectDocumentSchema.safeParse(parsed);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const path = firstIssue ? firstIssue.path.join('.') : 'root';
    throw new Error(
      `Invalid DraftSpace project file${path ? ` (${path})` : ''}: ${firstIssue?.message ?? 'Schema mismatch'}`,
    );
  }
  return result.data as ProjectDocument;
}

export function encodeProjectToHash(doc: ProjectDocument): string {
  const json = JSON.stringify(doc);
  const compressed = compressToEncodedURIComponent(json);
  return `#${HASH_PREFIX}${compressed}`;
}

export function decodeProjectFromHash(hash: string): ProjectDocument | null {
  if (!hash) return null;
  const cleaned = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(cleaned);
  const encoded = params.get('plan') ?? (cleaned.startsWith(HASH_PREFIX) ? cleaned.slice(HASH_PREFIX.length) : null);
  if (!encoded) return null;

  try {
    const decompressed = decompressFromEncodedURIComponent(encoded);
    if (!decompressed) return null;
    return parseAndValidateProjectJson(decompressed);
  } catch (err) {
    console.warn('[DraftSpace] Failed to decode shared plan hash:', err);
    return null;
  }
}

export function buildShareUrl(doc: ProjectDocument): string {
  const hash = encodeProjectToHash(doc);
  if (typeof window === 'undefined') {
    return `/studio${hash}`;
  }
  const url = new URL('/studio', window.location.origin);
  url.hash = hash.slice(1);
  return url.toString();
}
