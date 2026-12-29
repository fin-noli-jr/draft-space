import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { z } from 'zod';
import type { ProjectDocument } from '@/types';

export const MAX_IMPORT_JSON_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_SHARE_HASH_CHARS = 128 * 1024; // 128 KB
export const MAX_DECOMPRESSED_JSON_CHARS = 2 * 1024 * 1024; // 2 MB

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function hasSafeObjectKeys(value: unknown, seen = new WeakSet<object>()): boolean {
  if (value === null || typeof value !== 'object') return true;
  if (seen.has(value)) return true;
  seen.add(value);

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      if (!hasSafeObjectKeys(value[i], seen)) return false;
    }
    return true;
  }

  for (const key of Object.keys(value)) {
    if (DANGEROUS_KEYS.has(key)) return false;
    if (!hasSafeObjectKeys((value as Record<string, unknown>)[key], seen)) {
      return false;
    }
  }
  return true;
}

function safeRecord<T extends z.ZodTypeAny>(valueSchema: T, maxKeys: number, label: string) {
  return z
    .record(z.string(), valueSchema)
    .refine(
      (rec) => Object.keys(rec).every((k) => !DANGEROUS_KEYS.has(k)),
      `Unsafe object key detected in ${label}`,
    )
    .refine(
      (rec) => Object.keys(rec).length <= maxKeys,
      `Too many entries in ${label} (max ${maxKeys})`,
    );
}

const HexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a 6-digit hex code');

const SafeIdSchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9._:-]+$/, 'ID contains invalid characters');

const SafeNameSchema = z.string().max(120);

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
  color: HexColorSchema,
  scale: z.number().finite().positive().max(20).optional(),
});

const Point2DSchema = z.object({
  x: z.number().finite().min(-200_000).max(200_000),
  z: z.number().finite().min(-200_000).max(200_000),
});

const LotConfigSchema = z.object({
  width: z.number().finite().min(1_000).max(200_000),
  depth: z.number().finite().min(1_000).max(200_000),
  setbackFront: z.number().finite().min(0).max(100_000),
  setbackSides: z.number().finite().min(0).max(100_000),
  setbackRear: z.number().finite().min(0).max(100_000),
  groundMaterial: MaterialAssignmentSchema,
  visible: z.boolean(),
});

const ProjectSettingsSchema = z.object({
  displayUnit: z.enum(['m', 'cm', 'mm', 'ft-in']),
  dimensionRef: z.enum(['interior-clear', 'centerline']),
  gridSnapMm: z.number().finite().min(1).max(10_000),
  angleSnapDeg: z.number().finite().min(0).max(180),
  northAngleDeg: z.number().finite().min(-360).max(360),
  sunHour: z.number().finite().min(0).max(24),
  lot: LotConfigSchema,
});

const WallNodeSchema = z.object({
  id: SafeIdSchema,
  x: z.number().finite().min(-200_000).max(200_000),
  z: z.number().finite().min(-200_000).max(200_000),
});

const WallSegmentSchema = z.object({
  id: SafeIdSchema,
  startNodeId: SafeIdSchema,
  endNodeId: SafeIdSchema,
  kind: z.enum(['exterior', 'interior', 'parapet', 'railing']),
  thickness: z.number().finite().min(20).max(2_000),
  heightOverride: z.number().finite().min(200).max(15_000).optional(),
  leftMaterial: MaterialAssignmentSchema,
  rightMaterial: MaterialAssignmentSchema,
});

const WallOpeningSchema = z.object({
  id: SafeIdSchema,
  wallId: SafeIdSchema,
  kind: z.enum([
    'single-door',
    'double-door',
    'sliding-door',
    'archway',
    'casement-window',
    'picture-window',
  ]),
  offsetMm: z.number().finite().min(0).max(400_000),
  width: z.number().finite().min(100).max(20_000),
  height: z.number().finite().min(100).max(15_000),
  sillHeight: z.number().finite().min(0).max(10_000),
  swingSide: z.enum(['left', 'right']),
  hingeEnd: z.enum(['start', 'end']),
  frameMaterial: MaterialAssignmentSchema,
  panelMaterial: MaterialAssignmentSchema,
});

const FloorZoneSchema = z.object({
  id: SafeIdSchema,
  name: SafeNameSchema,
  points: z.array(Point2DSchema).min(3).max(64),
  isCutout: z.boolean(),
  elevationOffsetMm: z.number().finite().min(-50_000).max(50_000),
  material: MaterialAssignmentSchema,
});

const RoomMetaSchema = z.object({
  cycleKey: z.string().min(1).max(1024),
  name: SafeNameSchema,
  floorMaterial: MaterialAssignmentSchema,
  showAreaLabel: z.boolean(),
});

const AssetParamValueSchema = z.union([
  z.number().finite(),
  z.boolean(),
  z.string().max(128),
]);

const PlacedAssetSchema = z.object({
  id: SafeIdSchema,
  assetTypeId: SafeIdSchema,
  name: SafeNameSchema.optional(),
  x: z.number().finite().min(-200_000).max(200_000),
  z: z.number().finite().min(-200_000).max(200_000),
  elevationMm: z.number().finite().min(-50_000).max(50_000),
  rotationDeg: z.number().finite().min(-720).max(720),
  width: z.number().finite().min(10).max(50_000),
  depth: z.number().finite().min(10).max(50_000),
  height: z.number().finite().min(10).max(50_000),
  params: safeRecord(AssetParamValueSchema, 32, 'asset.params').optional(),
  materials: safeRecord(MaterialAssignmentSchema, 16, 'asset.materials'),
  locked: z.boolean().optional(),
});

const LevelSchema = z.object({
  id: SafeIdSchema,
  name: z.string().min(1).max(120),
  index: z.number().int().min(0).max(9),
  kind: z.enum(['story', 'rooftop']),
  elevation: z.number().finite().min(-50_000).max(100_000),
  wallHeight: z.number().finite().min(200).max(15_000),
  slabThickness: z.number().finite().min(20).max(2_000),
  hasCeiling: z.boolean(),
  nodes: safeRecord(WallNodeSchema, 1_000, 'level.nodes'),
  walls: safeRecord(WallSegmentSchema, 500, 'level.walls'),
  openings: safeRecord(WallOpeningSchema, 200, 'level.openings'),
  floorZones: safeRecord(FloorZoneSchema, 100, 'level.floorZones'),
  roomMetas: safeRecord(RoomMetaSchema, 200, 'level.roomMetas'),
  assets: safeRecord(PlacedAssetSchema, 500, 'level.assets'),
});

export const ProjectDocumentSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: SafeIdSchema,
    name: z.string().min(1).max(120),
    updatedAt: z.string().min(1).max(64),
    settings: ProjectSettingsSchema,
    levels: z.array(LevelSchema).min(1).max(10),
  })
  .refine((doc) => hasSafeObjectKeys(doc), 'Unsafe object key detected in project document');

const HASH_PREFIX = 'plan=';

/**
 * Parses raw JSON while rejecting prototype-pollution keys (`__proto__`,
 * `constructor`, `prototype`) at every nesting depth.
 */
export function safeJsonParse(rawJson: string): unknown {
  return JSON.parse(rawJson, (key, value: unknown) => {
    if (DANGEROUS_KEYS.has(key)) {
      throw new Error(`Rejected unsafe JSON key: "${key}"`);
    }
    return value;
  });
}

export function validateProjectDocument(input: unknown): ProjectDocument {
  if (!hasSafeObjectKeys(input)) {
    throw new Error('Invalid DraftSpace project: unsafe object key detected');
  }
  const result = ProjectDocumentSchema.safeParse(input);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const path = firstIssue ? firstIssue.path.join('.') : 'root';
    throw new Error(
      `Invalid DraftSpace project file${path ? ` (${path})` : ''}: ${firstIssue?.message ?? 'Schema mismatch'}`,
    );
  }
  return result.data as ProjectDocument;
}

export function parseAndValidateProjectJson(rawJson: string): ProjectDocument {
  if (typeof rawJson !== 'string') {
    throw new Error('Invalid DraftSpace project file: expected JSON text');
  }
  if (
    rawJson.length > MAX_IMPORT_JSON_BYTES ||
    new TextEncoder().encode(rawJson).byteLength > MAX_IMPORT_JSON_BYTES
  ) {
    throw new Error(
      `Project JSON exceeds the ${Math.round(MAX_IMPORT_JSON_BYTES / (1024 * 1024))} MB safety limit.`,
    );
  }
  const parsed = safeJsonParse(rawJson);
  return validateProjectDocument(parsed);
}

export function encodeProjectToHash(doc: ProjectDocument): string {
  const json = JSON.stringify(doc);
  const compressed = compressToEncodedURIComponent(json);
  return `#${HASH_PREFIX}${compressed}`;
}

export function decodeProjectFromHash(hash: string): ProjectDocument | null {
  if (!hash) return null;
  if (hash.length > MAX_SHARE_HASH_CHARS + 16) {
    console.warn('[DraftSpace] Rejected oversized shared plan hash');
    return null;
  }

  const cleaned = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(cleaned);
  const encoded =
    params.get('plan') ??
    (cleaned.startsWith(HASH_PREFIX) ? cleaned.slice(HASH_PREFIX.length) : null);
  if (!encoded) return null;

  if (encoded.length > MAX_SHARE_HASH_CHARS) {
    console.warn('[DraftSpace] Rejected oversized encoded plan payload');
    return null;
  }

  try {
    const decompressed = decompressFromEncodedURIComponent(encoded);
    if (!decompressed) return null;
    if (decompressed.length > MAX_DECOMPRESSED_JSON_CHARS) {
      console.warn('[DraftSpace] Rejected oversized decompressed plan JSON');
      return null;
    }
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
