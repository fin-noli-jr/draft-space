'use client';

import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import type { ProjectDocument } from '@/types';
import {
  listSavedProjects,
  loadSavedProject,
  type SavedProjectSummary,
} from './storage';
import { ProjectDocumentSchema } from './urlShare';

export interface CloudProjectUser {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
}

interface ProjectSummaryRow {
  id: string;
  name: string;
  updated_at: string;
  level_count: number;
  wall_count: number;
  asset_count: number;
  has_rooftop: boolean;
  lot_width_mm: number;
  lot_depth_mm: number;
}

const SUMMARY_COLUMNS =
  'id, name, updated_at, level_count, wall_count, asset_count, has_rooftop, lot_width_mm, lot_depth_mm';

function computeSummaryFields(doc: ProjectDocument) {
  let wallCount = 0;
  let assetCount = 0;
  let hasRooftop = false;

  for (const level of doc.levels) {
    wallCount += Object.keys(level.walls).length;
    assetCount += Object.keys(level.assets).length;
    if (level.kind === 'rooftop') {
      hasRooftop = true;
    }
  }

  return {
    level_count: doc.levels.length,
    wall_count: wallCount,
    asset_count: assetCount,
    has_rooftop: hasRooftop,
    lot_width_mm: Math.round(doc.settings.lot.width),
    lot_depth_mm: Math.round(doc.settings.lot.depth),
  };
}

function mapSummaryRow(row: ProjectSummaryRow): SavedProjectSummary {
  return {
    id: row.id,
    name: row.name,
    updatedAt: row.updated_at,
    levelCount: Number.isFinite(row.level_count) ? row.level_count : 1,
    wallCount: Number.isFinite(row.wall_count) ? row.wall_count : 0,
    assetCount: Number.isFinite(row.asset_count) ? row.asset_count : 0,
    hasRooftop: Boolean(row.has_rooftop),
    lotWidthMm: Number.isFinite(row.lot_width_mm) ? row.lot_width_mm : 12000,
    lotDepthMm: Number.isFinite(row.lot_depth_mm) ? row.lot_depth_mm : 20000,
  };
}

/**
 * Fetches ONLY lightweight summary columns from Supabase (no full JSONB document transfer).
 */
export async function listCloudProjects(): Promise<SavedProjectSummary[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('projects')
      .select(SUMMARY_COLUMNS)
      .order('updated_at', { ascending: false });

    if (error) {
      console.warn('[DraftSpace] Failed to list cloud projects:', error.message);
      return [];
    }

    if (!Array.isArray(data)) return [];
    return (data as ProjectSummaryRow[])
      .filter((row) => typeof row?.id === 'string' && typeof row?.name === 'string')
      .map(mapSummaryRow);
  } catch (err) {
    console.warn('[DraftSpace] Failed to list cloud projects:', err);
    return [];
  }
}

/**
 * Loads a single project JSONB document from Supabase and validates it with Zod.
 */
export async function loadCloudProject(id: string): Promise<ProjectDocument | null> {
  if (!isSupabaseConfigured() || !id) return null;

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('projects')
      .select('document')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.warn('[DraftSpace] Failed to load cloud project:', error.message);
      return null;
    }

    if (!data?.document) return null;

    const parsed = ProjectDocumentSchema.safeParse(data.document);
    if (!parsed.success) {
      console.warn('[DraftSpace] Ignored invalid cloud project document:', id);
      return null;
    }

    return parsed.data as ProjectDocument;
  } catch (err) {
    console.warn('[DraftSpace] Failed to load cloud project:', err);
    return null;
  }
}

/**
 * Validates and upserts a DraftSpace project document into the user's cloud account.
 */
export async function saveCloudProject(
  doc: ProjectDocument,
  userId: string,
): Promise<boolean> {
  if (!isSupabaseConfigured() || !doc?.id || !userId) return false;

  const parsed = ProjectDocumentSchema.safeParse(doc);
  if (!parsed.success) {
    console.warn('[DraftSpace] Refused to save invalid project document to cloud:', doc.id);
    return false;
  }

  const validDoc = parsed.data as ProjectDocument;
  const summary = computeSummaryFields(validDoc);

  try {
    const supabase = createClient();
    const { error } = await supabase.from('projects').upsert(
      {
        user_id: userId,
        id: validDoc.id,
        name: validDoc.name.slice(0, 120),
        schema_version: 1,
        document: validDoc,
        updated_at: validDoc.updatedAt,
        ...summary,
      },
      { onConflict: 'user_id,id' },
    );

    if (error) {
      console.warn('[DraftSpace] Failed to save cloud project:', error.message);
      return false;
    }

    return true;
  } catch (err) {
    console.warn('[DraftSpace] Failed to save cloud project:', err);
    return false;
  }
}

/**
 * Deletes a single project owned by `userId` from Supabase.
 */
export async function deleteCloudProject(
  id: string,
  userId: string,
): Promise<boolean> {
  if (!isSupabaseConfigured() || !id || !userId) return false;

  try {
    const supabase = createClient();
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('user_id', userId)
      .eq('id', id);

    if (error) {
      console.warn('[DraftSpace] Failed to delete cloud project:', error.message);
      return false;
    }

    return true;
  } catch (err) {
    console.warn('[DraftSpace] Failed to delete cloud project:', err);
    return false;
  }
}

/**
 * Uploads all valid locally cached IndexedDB drafts into the signed-in user's cloud account.
 */
export async function migrateLocalProjectsToCloud(
  userId: string,
): Promise<{ migrated: number; failed: number }> {
  if (!isSupabaseConfigured() || !userId) {
    return { migrated: 0, failed: 0 };
  }

  let migrated = 0;
  let failed = 0;

  try {
    const localSummaries = await listSavedProjects();
    for (const summary of localSummaries) {
      const doc = await loadSavedProject(summary.id);
      if (!doc) {
        failed += 1;
        continue;
      }
      const ok = await saveCloudProject(doc, userId);
      if (ok) {
        migrated += 1;
      } else {
        failed += 1;
      }
    }
  } catch (err) {
    console.warn('[DraftSpace] Local-to-cloud migration error:', err);
  }

  return { migrated, failed };
}
