'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Cloud,
  CloudUpload,
  Copy,
  FilePlus2,
  FolderOpen,
  Layers,
  Loader2,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { getTemplateById, STARTER_TEMPLATES } from '@/assets';
import { formatLength } from '@/core/units';
import {
  clearAllSavedProjects,
  deleteCloudProject,
  deleteSavedProject,
  importProjectJsonFile,
  listCloudProjects,
  listSavedProjects,
  loadCloudProject,
  loadSavedProject,
  migrateLocalProjectsToCloud,
  saveCloudProject,
  saveProject,
  type CloudProjectUser,
  type SavedProjectSummary,
} from '@/services';
import { createEntityId, useEditorStore, useProjectStore, useProjectTemporal } from '@/store';
import type { ProjectDocument } from '@/types';

const LOCAL_OWNER_KEY = 'draftspace:local-owner-id';

function readLocalOwnerId(): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(LOCAL_OWNER_KEY) : null;
  } catch {
    return null;
  }
}

function writeLocalOwnerId(ownerId: string): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCAL_OWNER_KEY, ownerId);
    }
  } catch {
    // localStorage may be blocked in restricted contexts
  }
}

interface ProjectModalProps {
  user?: CloudProjectUser;
  onNotify: (message: string, tone?: 'info' | 'success' | 'error') => void;
  onProjectLoaded: (levelId: string) => void;
}

export function ProjectModal({ user, onNotify, onProjectLoaded }: ProjectModalProps) {
  const open = useEditorStore((s) => s.projectModalOpen);
  const setOpen = useEditorStore((s) => s.setProjectModalOpen);
  const setActiveLevelId = useEditorStore((s) => s.setActiveLevelId);
  const clearSelection = useEditorStore((s) => s.clearSelection);

  const currentDoc = useProjectStore((s) => s.document);
  const loadDocument = useProjectStore((s) => s.loadDocument);
  const { clear: clearHistory } = useProjectTemporal();

  const [cloudList, setCloudList] = useState<SavedProjectSummary[]>([]);
  const [localList, setLocalList] = useState<SavedProjectSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    setLoading(true);
    try {
      const storedOwner = readLocalOwnerId();
      if (user && storedOwner && storedOwner !== user.id) {
        await clearAllSavedProjects();
        writeLocalOwnerId(user.id);
      }

      if (user) {
        const cloud = await listCloudProjects();
        setCloudList(cloud);
      } else {
        setCloudList([]);
      }

      const local = await listSavedProjects();
      setLocalList(local);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) {
      setConfirmClearAll(false);
      return;
    }
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const cloudIds = new Set(cloudList.map((c) => c.id));
  const localOnlyDrafts = user ? localList.filter((l) => !cloudIds.has(l.id)) : [];
  const displayedProjects = user ? cloudList : localList;

  const activateDoc = async (next: ProjectDocument, message: string) => {
    loadDocument(next);
    clearHistory();
    clearSelection();
    await saveProject(next);
    if (user) {
      writeLocalOwnerId(user.id);
      await saveCloudProject(next, user.id);
    }
    const firstLevelId = next.levels[0]?.id ?? 'level-ground';
    setActiveLevelId(firstLevelId);
    onProjectLoaded(firstLevelId);
    setOpen(false);
    onNotify(message, 'success');
  };

  const handleOpenSaved = async (id: string, source: 'cloud' | 'local') => {
    const loaded =
      source === 'cloud'
        ? (await loadCloudProject(id)) ?? (await loadSavedProject(id))
        : await loadSavedProject(id);
    if (!loaded) {
      onNotify('Could not load that project.', 'error');
      return;
    }
    await activateDoc(loaded, `Opened "${loaded.name}".`);
  };

  const handleDuplicateSaved = async (id: string, source: 'cloud' | 'local') => {
    const origin =
      source === 'cloud'
        ? (await loadCloudProject(id)) ?? (await loadSavedProject(id))
        : await loadSavedProject(id);
    if (!origin) return;
    const copy: ProjectDocument = {
      ...origin,
      id: createEntityId('proj'),
      name: `${origin.name} (Copy)`,
      updatedAt: new Date().toISOString(),
    };
    await saveProject(copy);
    if (user) {
      writeLocalOwnerId(user.id);
      await saveCloudProject(copy, user.id);
    }
    await refresh();
    onNotify(`Duplicated "${origin.name}".`, 'success');
  };

  const handleDeleteSaved = async (item: SavedProjectSummary, source: 'cloud' | 'local') => {
    if (item.id === currentDoc.id) {
      onNotify('Switch to another project before deleting the active one.', 'info');
      return;
    }
    await deleteSavedProject(item.id);
    if (source === 'cloud' && user) {
      await deleteCloudProject(item.id, user.id);
    }
    await refresh();
    onNotify(`Deleted "${item.name}".`, 'info');
  };

  const handleMigrateLocal = async () => {
    if (!user) return;
    setMigrating(true);
    try {
      const { migrated, failed } = await migrateLocalProjectsToCloud(user.id);
      writeLocalOwnerId(user.id);
      await refresh();
      if (failed > 0) {
        onNotify(
          `Synced ${migrated} local draft(s) to cloud (${failed} failed).`,
          migrated > 0 ? 'info' : 'error',
        );
      } else {
        onNotify(`Synced ${migrated} local draft(s) to your cloud account!`, 'success');
      }
    } finally {
      setMigrating(false);
    }
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = await importProjectJsonFile(file);
      const docWithFreshId: ProjectDocument = {
        ...imported,
        updatedAt: new Date().toISOString(),
      };
      await activateDoc(docWithFreshId, `Imported "${imported.name}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Invalid JSON project file.', 'error');
    }
  };

  const handleClearLocalCache = async () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    setConfirmClearAll(false);
    const ok = await clearAllSavedProjects();
    if (!ok) {
      onNotify('Could not clear local browser cache.', 'error');
      return;
    }
    if (user) {
      await refresh();
      onNotify('Cleared local browser cache. Your cloud projects remain safe.', 'success');
      return;
    }
    const freshTemplate =
      getTemplateById('modern-2story-rooftop') ?? STARTER_TEMPLATES[0];
    if (freshTemplate) {
      const next = freshTemplate.createProject();
      next.id = createEntityId('proj');
      next.updatedAt = new Date().toISOString();
      await activateDoc(next, 'Cleared local cache and loaded a fresh workspace.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <FolderOpen className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {user ? 'Cloud Projects & Templates' : 'Projects & Starter Templates'}
              </h2>
              <p className="text-xs text-slate-500">
                {user
                  ? 'Synced privately to your Supabase account with fast local browser caching.'
                  : 'All plans stay privately in your browser\u2019s IndexedDB.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close projects modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Local drafts migration banner */}
          {localOnlyDrafts.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
              <div className="flex items-center gap-2.5">
                <CloudUpload className="h-4 w-4 shrink-0 text-blue-600" />
                <span>
                  Found <strong>{localOnlyDrafts.length}</strong> local browser{' '}
                  {localOnlyDrafts.length === 1 ? 'draft' : 'drafts'} not yet in your cloud account.
                </span>
              </div>
              <button
                type="button"
                disabled={migrating}
                onClick={() => void handleMigrateLocal()}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {migrating && <Loader2 className="h-3 w-3 animate-spin" />}
                Import {localOnlyDrafts.length} Local {localOnlyDrafts.length === 1 ? 'Draft' : 'Drafts'} to Cloud
              </button>
            </div>
          )}

          {/* Starter Templates */}
          <section className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <FilePlus2 className="h-3.5 w-3.5" />
              Create New from Template
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {STARTER_TEMPLATES.map((tpl) => {
                const isRooftop = tpl.id === 'modern-2story-rooftop';
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      const next = tpl.createProject();
                      next.id = createEntityId('proj');
                      next.updatedAt = new Date().toISOString();
                      void activateDoc(next, `Created new plan from "${tpl.name}".`);
                    }}
                    className={`group flex flex-col items-start rounded-xl border p-3.5 text-left transition-all hover:shadow-md ${
                      isRooftop
                        ? 'border-amber-200 bg-amber-50/40 hover:border-amber-300'
                        : 'border-slate-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isRooftop
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tpl.badge}
                    </span>
                    <div className="mt-2 text-xs font-semibold text-slate-900 group-hover:text-blue-600">
                      {tpl.name}
                    </div>
                    <div className="mt-1 text-[11px] leading-snug text-slate-500 line-clamp-2">
                      {tpl.tagline}
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {tpl.stats.slice(0, 2).map((s) => (
                        <span
                          key={s}
                          className="rounded bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-medium tabular-nums text-slate-600"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Saved Projects List */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                {user ? <Cloud className="h-3.5 w-3.5 text-emerald-600" /> : <Layers className="h-3.5 w-3.5" />}
                {user
                  ? `Your Cloud Projects (${displayedProjects.length})`
                  : `Saved in This Browser (${displayedProjects.length})`}
              </div>
              {loading && <span className="text-[11px] text-slate-400">Syncing…</span>}
            </div>

            {displayedProjects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
                {user
                  ? 'No cloud projects yet. Start from a template above or import a local draft!'
                  : 'No saved projects yet. Start from a template above!'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {displayedProjects.map((item) => {
                  const isCurrent = item.id === currentDoc.id;
                  const formattedDate = new Date(item.updatedAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  });
                  const source = user ? 'cloud' : 'local';
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                        isCurrent ? 'bg-blue-50/50' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void handleOpenSaved(item.id, source)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="truncate text-xs font-semibold text-slate-900">
                            {item.name}
                          </span>
                          {isCurrent && (
                            <span className="shrink-0 rounded-full bg-blue-600 px-2 py-0.5 text-[9.5px] font-semibold text-white">
                              Active
                            </span>
                          )}
                          {item.hasRooftop && (
                            <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-medium text-amber-800">
                              <Sun className="h-2.5 w-2.5" />
                              Rooftop
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] tabular-nums text-slate-500">
                          <span>{item.levelCount} {item.levelCount === 1 ? 'level' : 'levels'}</span>
                          <span>{item.wallCount} walls</span>
                          <span>{item.assetCount} items</span>
                          <span>
                            {formatLength(item.lotWidthMm, 'm')} × {formatLength(item.lotDepthMm, 'm')}
                          </span>
                          <span className="text-slate-400">Updated {formattedDate}</span>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleDuplicateSaved(item.id, source)}
                          title="Duplicate project"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isCurrent}
                          onClick={() => void handleDeleteSaved(item, source)}
                          title={isCurrent ? 'Cannot delete active project' : 'Delete project'}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Privacy Footer & Clear Local Cache */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <p className="text-[11px] text-slate-500">
            {user
              ? 'Cloud projects are protected by Postgres Row-Level Security.'
              : '100% local-first · Zero tracking · Your plans stay in your browser.'}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            {confirmClearAll && (
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200/70"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleClearLocalCache()}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                confirmClearAll
                  ? 'border-rose-600 bg-rose-600 text-white hover:bg-rose-700'
                  : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50'
              }`}
            >
              <Trash2 className="h-3 w-3" />
              {confirmClearAll
                ? user
                  ? 'Confirm Clear Cache?'
                  : 'Confirm Clear All?'
                : user
                  ? 'Clear Local Cache'
                  : 'Clear All Local Data'}
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleImport}
        />
      </div>
    </div>
  );
}
