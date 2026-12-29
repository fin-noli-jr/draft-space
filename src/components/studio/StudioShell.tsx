'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { BookmarkPlus, CheckCircle2, GripVertical, Info, AlertCircle, X } from 'lucide-react';
import { getTemplateById, STARTER_TEMPLATES } from '@/assets';
import { consumePendingShareHash } from '@/components/auth';
import { BlueprintCanvas } from '@/components/canvas2d';
import { SceneViewport3D } from '@/components/viewport3d';
import {
  AssetCatalogSidebar,
  LevelManagerBar,
  ProjectModal,
  PropertiesInspector,
  StatusFooter,
  SunAndCompassWidget,
  TopToolbar,
  type SaveStatus,
} from '@/components/ui';
import {
  clearAllSavedProjects,
  decodeProjectFromHash,
  getLastProjectId,
  listCloudProjects,
  loadCloudProject,
  loadSavedProject,
  saveCloudProject,
  saveProject,
  type CloudProjectUser,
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

interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface StudioShellProps {
  user?: CloudProjectUser;
}

export default function StudioShell({ user }: StudioShellProps) {
  const searchParams = useSearchParams();

  const doc = useProjectStore((s) => s.document);
  const loadDocument = useProjectStore((s) => s.loadDocument);
  const { clear: clearHistory } = useProjectTemporal();

  const viewMode = useEditorStore((s) => s.viewMode);
  const activeLevelId = useEditorStore((s) => s.activeLevelId);
  const setActiveLevelId = useEditorStore((s) => s.setActiveLevelId);
  const clearSelection = useEditorStore((s) => s.clearSelection);

  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [sunWidgetOpen, setSunWidgetOpen] = useState(false);
  const [sharedBannerDoc, setSharedBannerDoc] = useState<ProjectDocument | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Resizable Split divider (percentage width for 2D pane)
  const [splitPct, setSplitPct] = useState(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const viewportAreaRef = useRef<HTMLDivElement>(null);
  const skipAutoSaveDocRef = useRef<ProjectDocument | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback(
    (message: string, tone: 'info' | 'success' | 'error' = 'info') => {
      const id = Date.now();
      setToast({ id, message, tone });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3600);
    },
    [],
  );

  // Initial load precedence:
  // shared #plan=... (or sessionStorage pending share hash) -> ?template=<id>
  // -> newest Cloud project -> last IndexedDB project -> flagship template
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      // Cross-user shared-browser isolation: never expose or auto-upload User A's cached drafts to User B.
      let storedOwner = readLocalOwnerId();
      if (user && storedOwner && storedOwner !== user.id) {
        await clearAllSavedProjects();
        writeLocalOwnerId(user.id);
        storedOwner = user.id;
        if (cancelled) return;
      }

      const pendingHash = consumePendingShareHash();
      const rawHash = window.location.hash;
      const hashToLoad =
        rawHash && rawHash.includes('plan=')
          ? rawHash
          : pendingHash && pendingHash.includes('plan=')
            ? pendingHash
            : null;

      if (hashToLoad) {
        const sharedDoc = decodeProjectFromHash(hashToLoad);
        if (sharedDoc) {
          if (cancelled) return;
          loadDocument(sharedDoc);
          skipAutoSaveDocRef.current = useProjectStore.getState().document;
          clearHistory();
          clearSelection();
          setActiveLevelId(sharedDoc.levels[0]?.id ?? 'level-ground');
          setSharedBannerDoc(sharedDoc);
          setHydrated(true);
          return;
        }
        notify('That share link appears corrupted or incomplete.', 'error');
      }

      const templateParam = searchParams.get('template');
      if (templateParam) {
        const tpl = getTemplateById(templateParam);
        if (tpl) {
          const fresh = tpl.createProject();
          fresh.id = createEntityId('proj');
          fresh.updatedAt = new Date().toISOString();
          if (cancelled) return;
          loadDocument(fresh);
          skipAutoSaveDocRef.current = useProjectStore.getState().document;
          clearHistory();
          clearSelection();
          setActiveLevelId(fresh.levels[0]?.id ?? 'level-ground');
          await saveProject(fresh);
          if (user) writeLocalOwnerId(user.id);
          const cloudOk = user ? await saveCloudProject(fresh, user.id) : false;
          if (cancelled) return;
          setSaveStatus(user ? (cloudOk ? 'saved-cloud' : 'saved-local') : 'saved');
          setHydrated(true);
          notify(`Loaded "${tpl.name}" template.`, 'success');
          return;
        }
      }

      if (user) {
        const cloudSummaries = await listCloudProjects();
        if (cloudSummaries.length > 0 && !cancelled) {
          const newest = await loadCloudProject(cloudSummaries[0].id);
          if (newest && !cancelled) {
            loadDocument(newest);
            skipAutoSaveDocRef.current = useProjectStore.getState().document;
            clearHistory();
            clearSelection();
            setActiveLevelId(newest.levels[0]?.id ?? 'level-ground');
            await saveProject(newest);
            writeLocalOwnerId(user.id);
            if (cancelled) return;
            setSaveStatus('saved-cloud');
            setHydrated(true);
            return;
          }
        }
      }

      // Only restore local IndexedDB automatically if it belongs to the current signed-in user
      // (or in anonymous local-only mode). Legacy pre-auth drafts (storedOwner === null) require
      // explicit opt-in migration via ProjectModal instead of silent cloud upload.
      if (!user || storedOwner === user.id) {
        const lastId = await getLastProjectId();
        if (lastId) {
          const restored = await loadSavedProject(lastId);
          if (restored && !cancelled) {
            loadDocument(restored);
            skipAutoSaveDocRef.current = useProjectStore.getState().document;
            clearHistory();
            clearSelection();
            setActiveLevelId(restored.levels[0]?.id ?? 'level-ground');
            setSaveStatus(user ? 'saved-local' : 'saved');
            setHydrated(true);
            return;
          }
        }
      }

      // First-time visitor: load flagship 2-story modern house + open rooftop deck
      const flagship =
        getTemplateById('modern-2story-rooftop') ?? STARTER_TEMPLATES[0];
      if (flagship && !cancelled) {
        const fresh = flagship.createProject();
        fresh.id = createEntityId('proj');
        fresh.updatedAt = new Date().toISOString();
        loadDocument(fresh);
        skipAutoSaveDocRef.current = useProjectStore.getState().document;
        clearHistory();
        clearSelection();
        setActiveLevelId(fresh.levels[0]?.id ?? 'level-ground');
        await saveProject(fresh);
        if (user) writeLocalOwnerId(user.id);
        const cloudOk = user ? await saveCloudProject(fresh, user.id) : false;
        if (cancelled) return;
        setSaveStatus(user ? (cloudOk ? 'saved-cloud' : 'saved-local') : 'saved');
        setHydrated(true);
        return;
      }

      if (!cancelled) setHydrated(true);
    }

    void bootstrap();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ensure activeLevelId stays valid if undo/redo removes a level
  useEffect(() => {
    if (!hydrated) return;
    if (!doc.levels.some((l) => l.id === activeLevelId)) {
      const fallback = doc.levels[0]?.id;
      if (fallback) setActiveLevelId(fallback);
    }
  }, [doc.levels, activeLevelId, hydrated, setActiveLevelId]);

  // Dual debounced auto-save: 600ms local IndexedDB cache + 1200ms Supabase Postgres cloud sync
  useEffect(() => {
    if (!hydrated) return;
    // Strict-Mode-safe reference guard: skip saving the initially loaded document
    // (especially an unforked #plan=... shared link) until the user makes an edit or forks.
    if (skipAutoSaveDocRef.current && doc === skipAutoSaveDocRef.current) {
      return;
    }
    skipAutoSaveDocRef.current = null;

    setSaveStatus('saving');
    const localTimer = window.setTimeout(async () => {
      const ok = await saveProject(doc);
      if (ok && user) writeLocalOwnerId(user.id);
      if (!user) {
        setSaveStatus(ok ? 'saved' : 'error');
      } else if (!ok) {
        setSaveStatus('error');
      }
    }, 600);

    const cloudTimer = user
      ? window.setTimeout(async () => {
          const ok = await saveCloudProject(doc, user.id);
          setSaveStatus(ok ? 'saved-cloud' : 'saved-local');
        }, 1200)
      : null;

    return () => {
      window.clearTimeout(localTimer);
      if (cloudTimer !== null) window.clearTimeout(cloudTimer);
    };
  }, [doc, hydrated, user]);

  // Resizable Split drag handlers
  useEffect(() => {
    if (!isDraggingSplit) return;

    const handleMove = (e: PointerEvent) => {
      const container = viewportAreaRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const nextPct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(20, Math.min(80, nextPct)));
    };

    const handleEnd = () => setIsDraggingSplit(false);

    document.body.style.cursor = 'col-resize';
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    window.addEventListener('blur', handleEnd);
    return () => {
      document.body.style.cursor = '';
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      window.removeEventListener('blur', handleEnd);
    };
  }, [isDraggingSplit]);

  // Fork shared URL plan into local + cloud account
  const handleForkSharedPlan = async () => {
    const source = sharedBannerDoc ?? doc;
    const forked: ProjectDocument = {
      ...source,
      id: createEntityId('proj'),
      name: source.name.endsWith('(Copy)') ? source.name : `${source.name} (My Copy)`,
      updatedAt: new Date().toISOString(),
    };
    loadDocument(forked);
    skipAutoSaveDocRef.current = useProjectStore.getState().document;
    clearHistory();
    await saveProject(forked);
    if (user) writeLocalOwnerId(user.id);
    const cloudOk = user ? await saveCloudProject(forked, user.id) : false;
    setSharedBannerDoc(null);
    setSaveStatus(user ? (cloudOk ? 'saved-cloud' : 'saved-local') : 'saved');
    window.history.replaceState(null, '', window.location.pathname);
    notify(
      user
        ? cloudOk
          ? 'Saved a copy to your cloud account!'
          : 'Saved locally (will sync when online).'
        : 'Saved a private local copy to your browser!',
      'success',
    );
  };

  const syncLabel =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'saved-cloud'
        ? 'Synced to cloud'
        : saveStatus === 'saved-local'
          ? 'Saved locally (offline)'
          : user
            ? 'Cloud connected'
            : 'Saved locally';

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F8FAFC] text-slate-900 overflow-hidden">
      <TopToolbar user={user} syncLabel={syncLabel} onNotify={notify} />
      <LevelManagerBar
        sunWidgetOpen={sunWidgetOpen}
        onToggleSunWidget={() => setSunWidgetOpen((prev) => !prev)}
      />

      {/* Shared Link Banner */}
      {sharedBannerDoc && (
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-blue-200 bg-blue-50 px-4 py-1.5 text-xs text-blue-900">
          <div className="flex items-center gap-2 min-w-0">
            <Info className="h-3.5 w-3.5 shrink-0 text-blue-600" />
            <span className="truncate">
              Viewing shared plan <strong>{sharedBannerDoc.name}</strong>.{' '}
              {user
                ? 'Save your own copy to keep it synced to your cloud account.'
                : 'Save your own copy to keep changes privately in your browser.'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleForkSharedPlan()}
              className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-700"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              {user ? 'Save to My Cloud Account' : 'Save Local Copy'}
            </button>
            <button
              type="button"
              onClick={() => setSharedBannerDoc(null)}
              className="rounded p-0.5 text-blue-600 hover:bg-blue-100"
              aria-label="Dismiss banner"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main 3-Pane Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <AssetCatalogSidebar onNotify={notify} />

        {/* Center 2D / Split / 3D Viewport Area */}
        <div
          ref={viewportAreaRef}
          className="relative flex-1 flex min-w-0 min-h-0 overflow-hidden bg-[#F8FAFC]"
        >
          {/* 2D Blueprint Pane */}
          {(viewMode === '2d' || viewMode === 'split') && (
            <div
              className="relative h-full min-w-0 min-h-0 overflow-hidden"
              style={{
                width: viewMode === 'split' ? `${splitPct}%` : '100%',
              }}
            >
              <BlueprintCanvas />
            </div>
          )}

          {/* Resizable Split Divider */}
          {viewMode === 'split' && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize 2D and 3D panes"
              onPointerDown={(e) => {
                e.preventDefault();
                setIsDraggingSplit(true);
              }}
              onDoubleClick={() => setSplitPct(50)}
              title="Drag to resize · Double-click to reset 50/50"
              className={`group relative w-1.5 shrink-0 bg-slate-200 hover:bg-blue-400 cursor-col-resize transition-colors flex items-center justify-center z-10 ${
                isDraggingSplit ? 'bg-blue-500' : ''
              }`}
            >
              <div className="h-9 w-3.5 rounded-full border border-slate-300 bg-white shadow-sm flex items-center justify-center text-slate-400 group-hover:border-blue-400 group-hover:text-blue-600">
                <GripVertical className="h-3 w-3" />
              </div>
            </div>
          )}

          {/* 3D Viewport Pane */}
          {(viewMode === '3d' || viewMode === 'split') && (
            <div
              className="relative h-full flex-1 min-w-0 min-h-0 overflow-hidden"
              style={{
                width: viewMode === 'split' ? `${100 - splitPct}%` : '100%',
              }}
            >
              <SceneViewport3D />
            </div>
          )}

          {/* Floating Sun & Compass Popover */}
          {sunWidgetOpen && (
            <div className="absolute top-3 right-3 z-30">
              <SunAndCompassWidget
                open={sunWidgetOpen}
                onClose={() => setSunWidgetOpen(false)}
              />
            </div>
          )}

          {/* Toast Notification Pill (top-center so it never overlaps 3D bottom hint pill) */}
          {toast && (
            <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-50">
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium shadow-popover backdrop-blur-md ${
                  toast.tone === 'success'
                    ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900'
                    : toast.tone === 'error'
                      ? 'border-rose-200 bg-rose-50/95 text-rose-900'
                      : 'border-slate-200 bg-white/95 text-slate-800'
                }`}
              >
                {toast.tone === 'success' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                ) : toast.tone === 'error' ? (
                  <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                ) : (
                  <Info className="h-3.5 w-3.5 text-blue-600" />
                )}
                {toast.message}
              </div>
            </div>
          )}
        </div>

        <PropertiesInspector />
      </div>

      <StatusFooter saveStatus={saveStatus} />

      <ProjectModal
        user={user}
        onNotify={notify}
        onProjectLoaded={(levelId) => setActiveLevelId(levelId)}
      />
    </div>
  );
}
