'use client';

import { del, get, keys, set } from 'idb-keyval';
import type { ProjectDocument } from '@/types';
import { ProjectDocumentSchema } from './urlShare';

const PROJECT_PREFIX = 'draftspace:project:';
const LAST_PROJECT_KEY = 'draftspace:last-project-id';

export interface SavedProjectSummary {
  id: string;
  name: string;
  updatedAt: string;
  levelCount: number;
  wallCount: number;
  assetCount: number;
  hasRooftop: boolean;
  lotWidthMm: number;
  lotDepthMm: number;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof indexedDB !== 'undefined';
}

function projectKey(id: string): string {
  return `${PROJECT_PREFIX}${id}`;
}

function summarizeProject(doc: ProjectDocument): SavedProjectSummary {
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
    id: doc.id,
    name: doc.name,
    updatedAt: doc.updatedAt,
    levelCount: doc.levels.length,
    wallCount,
    assetCount,
    hasRooftop,
    lotWidthMm: doc.settings.lot.width,
    lotDepthMm: doc.settings.lot.depth,
  };
}

/**
 * List all valid saved projects from IndexedDB, sorted newest-first by `updatedAt`.
 * Corrupted or tampered records are skipped safely.
 */
export async function listSavedProjects(): Promise<SavedProjectSummary[]> {
  if (!isBrowser()) return [];

  try {
    const allKeys = await keys();
    const projectKeys = allKeys.filter(
      (k): k is string => typeof k === 'string' && k.startsWith(PROJECT_PREFIX),
    );

    const summaries: SavedProjectSummary[] = [];
    for (const key of projectKeys) {
      const raw = await get<unknown>(key);
      const parsed = ProjectDocumentSchema.safeParse(raw);
      if (parsed.success) {
        summaries.push(summarizeProject(parsed.data as ProjectDocument));
      } else {
        console.warn('[DraftSpace] Skipped invalid local project record:', key);
      }
    }

    summaries.sort((a, b) => {
      const timeA = Date.parse(a.updatedAt) || 0;
      const timeB = Date.parse(b.updatedAt) || 0;
      return timeB - timeA;
    });

    return summaries;
  } catch (err) {
    console.warn('[DraftSpace] Failed to list saved projects:', err);
    return [];
  }
}

export async function loadSavedProject(id: string): Promise<ProjectDocument | null> {
  if (!isBrowser() || !id) return null;

  try {
    const raw = await get<unknown>(projectKey(id));
    const parsed = ProjectDocumentSchema.safeParse(raw);
    if (!parsed.success) {
      if (raw !== undefined) {
        console.warn('[DraftSpace] Ignored corrupted saved project:', id);
      }
      return null;
    }
    return parsed.data as ProjectDocument;
  } catch (err) {
    console.warn('[DraftSpace] Failed to load project:', err);
    return null;
  }
}

export async function saveProject(doc: ProjectDocument): Promise<boolean> {
  if (!isBrowser() || !doc?.id) return false;

  try {
    await set(projectKey(doc.id), doc);
    await set(LAST_PROJECT_KEY, doc.id);
    return true;
  } catch (err) {
    console.warn('[DraftSpace] Failed to save project:', err);
    return false;
  }
}

export async function deleteSavedProject(id: string): Promise<boolean> {
  if (!isBrowser() || !id) return false;

  try {
    await del(projectKey(id));
    const lastId = await get<string>(LAST_PROJECT_KEY);
    if (lastId === id) {
      await del(LAST_PROJECT_KEY);
    }
    return true;
  } catch (err) {
    console.warn('[DraftSpace] Failed to delete project:', err);
    return false;
  }
}

/**
 * Deletes every locally saved DraftSpace project and clears the last-opened pointer.
 */
export async function clearAllSavedProjects(): Promise<boolean> {
  if (!isBrowser()) return false;

  try {
    const allKeys = await keys();
    const projectKeys = allKeys.filter(
      (k): k is string => typeof k === 'string' && k.startsWith(PROJECT_PREFIX),
    );
    await Promise.all(projectKeys.map((k) => del(k)));
    await del(LAST_PROJECT_KEY);
    return true;
  } catch (err) {
    console.warn('[DraftSpace] Failed to clear saved projects:', err);
    return false;
  }
}

export async function getLastProjectId(): Promise<string | null> {
  if (!isBrowser()) return null;

  try {
    const id = await get<string>(LAST_PROJECT_KEY);
    return typeof id === 'string' && id.length > 0 ? id : null;
  } catch (err) {
    console.warn('[DraftSpace] Failed to read last project ID:', err);
    return null;
  }
}

export async function setLastProjectId(id: string): Promise<void> {
  if (!isBrowser() || !id) return;

  try {
    await set(LAST_PROJECT_KEY, id);
  } catch (err) {
    console.warn('[DraftSpace] Failed to write last project ID:', err);
  }
}
