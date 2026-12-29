'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Copy,
  FilePlus2,
  FolderOpen,
  Layers,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { STARTER_TEMPLATES } from '@/assets';
import { formatLength } from '@/core/units';
import {
  clearAllSavedProjects,
  deleteSavedProject,
  importProjectJsonFile,
  listSavedProjects,
  loadSavedProject,
  saveProject,
  type SavedProjectSummary,
} from '@/services';
import { getTemplateById } from '@/assets';
import { createEntityId, useEditorStore, useProjectStore, useProjectTemporal } from '@/store';
import type { ProjectDocument } from '@/types';

interface ProjectModalProps {
  onNotify: (message: string, tone?: 'info' | 'success' | 'error') => void;
  onProjectLoaded: (levelId: string) => void;
}

export function ProjectModal({ onNotify, onProjectLoaded }: ProjectModalProps) {
  const open = useEditorStore((s) => s.projectModalOpen);
  const setOpen = useEditorStore((s) => s.setProjectModalOpen);
  const setActiveLevelId = useEditorStore((s) => s.setActiveLevelId);
  const clearSelection = useEditorStore((s) => s.clearSelection);

  const currentDoc = useProjectStore((s) => s.document);
  const loadDocument = useProjectStore((s) => s.loadDocument);
  const { clear: clearHistory } = useProjectTemporal();

  const [saved, setSaved] = useState<SavedProjectSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    setLoading(true);
    try {
      await saveProject(currentDoc);
      const list = await listSavedProjects();
      setSaved(list);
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

  const activateDoc = async (next: ProjectDocument, message: string) => {
    loadDocument(next);
    clearHistory();
    clearSelection();
    await saveProject(next);
    const firstLevelId = next.levels[0]?.id ?? 'level-ground';
    setActiveLevelId(firstLevelId);
    onProjectLoaded(firstLevelId);
    setOpen(false);
    onNotify(message, 'success');
  };

  const handleOpenSaved = async (id: string) => {
    const loaded = await loadSavedProject(id);
    if (!loaded) {
      onNotify('Could not load that saved project.', 'error');
      return;
    }
    await activateDoc(loaded, `Opened "${loaded.name}".`);
  };

  const handleDuplicateSaved = async (id: string) => {
    const source = await loadSavedProject(id);
    if (!source) return;
    const copy: ProjectDocument = {
      ...source,
      id: createEntityId('proj'),
      name: `${source.name} (Copy)`,
      updatedAt: new Date().toISOString(),
    };
    await saveProject(copy);
    await refresh();
    onNotify(`Duplicated "${source.name}".`, 'success');
  };

  const handleDeleteSaved = async (item: SavedProjectSummary) => {
    if (item.id === currentDoc.id) {
      onNotify('Switch to another project before deleting the active one.', 'info');
      return;
    }
    await deleteSavedProject(item.id);
    await refresh();
    onNotify(`Deleted "${item.name}".`, 'info');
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

  const handleClearAllLocalData = async () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    setConfirmClearAll(false);
    const ok = await clearAllSavedProjects();
    if (!ok) {
      onNotify('Could not clear local browser storage.', 'error');
      return;
    }
    const freshTemplate =
      getTemplateById('modern-2story-rooftop') ?? STARTER_TEMPLATES[0];
    if (freshTemplate) {
      const next = freshTemplate.createProject();
      next.id = createEntityId('proj');
      next.updatedAt = new Date().toISOString();
      await activateDoc(next, 'Cleared all local data and loaded a fresh workspace.');
    } else {
      await refresh();
      onNotify('Cleared all local data.', 'success');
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
              <h2 className="text-sm font-semibold text-slate-900">Projects &amp; Starter Templates</h2>
              <p className="text-xs text-slate-500">
                All plans stay privately in your browser&apos;s IndexedDB — nothing is uploaded to any server.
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
                <Layers className="h-3.5 w-3.5" />
                Saved in This Browser ({saved.length})
              </div>
              {loading && <span className="text-[11px] text-slate-400">Refreshing…</span>}
            </div>

            {saved.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
                No saved projects yet. Start from a template above!
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {saved.map((item) => {
                  const isCurrent = item.id === currentDoc.id;
                  const formattedDate = new Date(item.updatedAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  });
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                        isCurrent ? 'bg-blue-50/50' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void handleOpenSaved(item.id)}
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
                          onClick={() => void handleDuplicateSaved(item.id)}
                          title="Duplicate project"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isCurrent}
                          onClick={() => void handleDeleteSaved(item)}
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

        {/* Privacy Footer & Clear All Local Data */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <p className="text-[11px] text-slate-500">
            100% local-first · Zero tracking · Your plans stay in your browser.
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
              onClick={() => void handleClearAllLocalData()}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                confirmClearAll
                  ? 'border-rose-600 bg-rose-600 text-white hover:bg-rose-700'
                  : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50'
              }`}
            >
              <Trash2 className="h-3 w-3" />
              {confirmClearAll ? 'Confirm Clear All?' : 'Clear All Local Data'}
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
