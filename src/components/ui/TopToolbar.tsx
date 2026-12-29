'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import {
  Box,
  Columns2,
  Download,
  FileJson,
  FolderOpen,
  Home,
  Image as ImageIcon,
  PenTool,
  Redo2,
  Share2,
  Undo2,
  Upload,
  Check,
  ChevronDown,
  Grid3X3,
} from 'lucide-react';
import { UserMenu } from '@/components/auth';
import { DISPLAY_UNIT_LABELS, GRID_SNAP_PRESETS } from '@/core/constants';
import { formatLength } from '@/core/units';
import {
  buildShareUrl,
  captureCanvasPng,
  exportProjectJson,
  exportSvgAsPng,
  exportSvgElement,
  importProjectJsonFile,
  queryBlueprintSvg,
  queryViewport3DCanvas,
  type CloudProjectUser,
} from '@/services';
import { useEditorStore, useProjectStore, useProjectTemporal } from '@/store';
import type { DisplayUnit, ViewMode } from '@/types';

interface TopToolbarProps {
  user?: CloudProjectUser;
  syncLabel?: string;
  onNotify: (message: string, tone?: 'info' | 'success' | 'error') => void;
  onProjectLoaded?: (levelId: string) => void;
}

const VIEW_MODES: Array<{ id: ViewMode; label: string; icon: typeof PenTool }> = [
  { id: '2d', label: '2D Plan', icon: PenTool },
  { id: 'split', label: 'Split', icon: Columns2 },
  { id: '3d', label: '3D', icon: Box },
];

export function TopToolbar({ user, syncLabel, onNotify, onProjectLoaded }: TopToolbarProps) {
  const doc = useProjectStore((s) => s.document);
  const updateProjectName = useProjectStore((s) => s.updateProjectName);
  const updateSettings = useProjectStore((s) => s.updateSettings);
  const loadDocument = useProjectStore((s) => s.loadDocument);
  const { undo, redo, canUndo, canRedo, clear: clearHistory } = useProjectTemporal();

  const viewMode = useEditorStore((s) => s.viewMode);
  const setViewMode = useEditorStore((s) => s.setViewMode);
  const setProjectModalOpen = useEditorStore((s) => s.setProjectModalOpen);
  const setActiveLevelId = useEditorStore((s) => s.setActiveLevelId);
  const clearSelection = useEditorStore((s) => s.clearSelection);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(doc.name);
  const [exportOpen, setExportOpen] = useState(false);
  const [justShared, setJustShared] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editingTitle) setTitleDraft(doc.name);
  }, [doc.name, editingTitle]);

  useEffect(() => {
    if (!exportOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, [exportOpen]);

  const commitTitle = () => {
    setEditingTitle(false);
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== doc.name) {
      updateProjectName(trimmed);
    } else {
      setTitleDraft(doc.name);
    }
  };

  const handleShare = async () => {
    try {
      const shareUrl = buildShareUrl(doc);
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('textarea');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setJustShared(true);
      window.setTimeout(() => setJustShared(false), 2000);
      if (shareUrl.length > 16000) {
        onNotify('Share link copied (note: large plan—consider JSON export for backups).', 'info');
      } else {
        onNotify('Shareable plan link copied to clipboard!', 'success');
      }
    } catch {
      onNotify('Could not copy link automatically. Try Export JSON.', 'error');
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = await importProjectJsonFile(file);
      loadDocument(imported);
      clearHistory();
      clearSelection();
      const firstLevelId = imported.levels[0]?.id ?? 'level-ground';
      setActiveLevelId(firstLevelId);
      onProjectLoaded?.(firstLevelId);
      onNotify(`Imported "${imported.name}" successfully.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to import JSON file.', 'error');
    }
  };

  const handleExport3DPng = () => {
    setExportOpen(false);
    const canvas = queryViewport3DCanvas();
    if (!canvas) {
      onNotify('Switch to Split or 3D view first to capture a 3D screenshot.', 'info');
      return;
    }
    const ok = captureCanvasPng(canvas, `${doc.name}-3d`);
    onNotify(ok ? 'Saved 3D PNG screenshot!' : 'Failed to capture 3D view.', ok ? 'success' : 'error');
  };

  const handleExport2DSvg = () => {
    setExportOpen(false);
    const svg = queryBlueprintSvg();
    if (!svg) {
      onNotify('Switch to 2D Plan or Split view first to export SVG.', 'info');
      return;
    }
    exportSvgElement(svg, `${doc.name}-plan`);
    onNotify('Saved 2D SVG blueprint!', 'success');
  };

  const handleExport2DPng = async () => {
    setExportOpen(false);
    const svg = queryBlueprintSvg();
    if (!svg) {
      onNotify('Switch to 2D Plan or Split view first to export PNG.', 'info');
      return;
    }
    try {
      const ok = await exportSvgAsPng(svg, `${doc.name}-plan`, 2);
      onNotify(ok ? 'Saved 2D PNG floorplan!' : 'Could not export 2D PNG.', ok ? 'success' : 'error');
    } catch {
      onNotify('Failed to rasterize 2D blueprint.', 'error');
    }
  };

  return (
    <header className="h-12 shrink-0 border-b border-slate-200 bg-white px-3 flex items-center justify-between gap-2 z-20">
      {/* Left: Brand, Title, Projects Button */}
      <div className="flex items-center gap-2 min-w-0">
        <Link
          href="/"
          title="Back to DraftSpace Home"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm transition-colors hover:bg-blue-700"
        >
          <Home className="h-4 w-4" />
        </Link>

        <div className="h-4 w-px bg-slate-200 shrink-0 hidden sm:block" />

        {editingTitle ? (
          <input
            type="text"
            value={titleDraft}
            autoFocus
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitTitle();
              if (e.key === 'Escape') {
                setTitleDraft(doc.name);
                setEditingTitle(false);
              }
            }}
            className="w-40 sm:w-52 rounded-md border border-blue-500 bg-white px-2 py-1 text-xs font-semibold text-slate-900 outline-none ring-2 ring-blue-100"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditingTitle(true)}
            title="Click to rename project"
            className="min-w-0 max-w-[130px] sm:max-w-[180px] truncate rounded-md px-1.5 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-100 transition-colors text-left"
          >
            {doc.name}
          </button>
        )}

        <button
          type="button"
          onClick={() => setProjectModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
          title="Open saved projects or starter templates"
        >
          <FolderOpen className="h-3.5 w-3.5 text-slate-500" />
          <span className="hidden xl:inline">Projects</span>
        </button>

        {/* Undo / Redo */}
        <div className="hidden sm:flex items-center rounded-md border border-slate-200 bg-white p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => undo()}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => redo()}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Center: Segmented View Switch */}
      <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 shrink-0">
        {VIEW_MODES.map((mode) => {
          const Icon = mode.icon;
          const active = viewMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => setViewMode(mode.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                active
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{mode.label}</span>
            </button>
          );
        })}
      </div>

      {/* Right: Unit, Dim Ref, Snap, Share, Export */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Unit Selector */}
        <div className="relative hidden md:inline-flex shrink-0 items-center">
          <select
            aria-label="Display unit"
            value={doc.settings.displayUnit}
            onChange={(e) => updateSettings({ displayUnit: e.target.value as DisplayUnit })}
            title="Measurement unit"
            className="appearance-none rounded-md border border-slate-200 bg-white pl-2.5 pr-6 py-1 text-xs font-medium text-slate-700 whitespace-nowrap outline-none hover:border-slate-300 focus:border-blue-500 cursor-pointer"
          >
            {(Object.keys(DISPLAY_UNIT_LABELS) as DisplayUnit[]).map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-1.5 h-3 w-3 text-slate-400" />
        </div>

        {/* Dimension Reference Toggle */}
        <button
          type="button"
          onClick={() =>
            updateSettings({
              dimensionRef:
                doc.settings.dimensionRef === 'interior-clear' ? 'centerline' : 'interior-clear',
            })
          }
          title="Toggle dimension reference between Interior Clear (wall face-to-face) and Centerline"
          className="hidden lg:inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <span className="text-slate-400">Ref:</span>
          <span className="text-blue-600">
            {doc.settings.dimensionRef === 'interior-clear' ? 'Clear' : 'Center'}
          </span>
        </button>

        {/* Grid Snap Dropdown */}
        <label
          title="Grid snap increment"
          className="hidden lg:inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-300"
        >
          <Grid3X3 className="h-3 w-3 text-slate-400" />
          <select
            aria-label="Grid snap increment"
            value={doc.settings.gridSnapMm}
            onChange={(e) => updateSettings({ gridSnapMm: Number(e.target.value) })}
            className="bg-transparent text-[11px] font-medium tabular-nums text-slate-700 outline-none cursor-pointer"
          >
            {GRID_SNAP_PRESETS.map((snapMm) => (
              <option key={snapMm} value={snapMm}>
                {formatLength(snapMm, snapMm >= 100 ? 'cm' : 'mm')}
              </option>
            ))}
          </select>
        </label>

        {/* Share Link Button */}
        <button
          type="button"
          onClick={handleShare}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
            justShared
              ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
          title="Copy compressed shareable link to clipboard"
        >
          {justShared ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
          <span className="hidden md:inline">{justShared ? 'Copied!' : 'Share'}</span>
        </button>

        {/* Export Dropdown */}
        <div className="relative" ref={exportRef}>
          <button
            type="button"
            onClick={() => setExportOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white shadow-sm hover:bg-blue-700 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export</span>
            <ChevronDown className="h-3 w-3 opacity-80" />
          </button>

          {exportOpen && (
            <div className="absolute right-0 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white p-1 shadow-popover z-50 text-xs">
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  exportProjectJson(doc);
                  onNotify('Exported project JSON file.', 'success');
                }}
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100"
              >
                <FileJson className="h-3.5 w-3.5 text-blue-600" />
                Export JSON Backup
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  fileInputRef.current?.click();
                }}
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100"
              >
                <Upload className="h-3.5 w-3.5 text-slate-500" />
                Import JSON File…
              </button>

              <div className="my-1 h-px bg-slate-100" />

              <button
                type="button"
                onClick={handleExport3DPng}
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100"
              >
                <ImageIcon className="h-3.5 w-3.5 text-emerald-600" />
                3D PNG Screenshot
              </button>
              <button
                type="button"
                onClick={handleExport2DSvg}
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100"
              >
                <PenTool className="h-3.5 w-3.5 text-indigo-600" />
                2D SVG Blueprint
              </button>
              <button
                type="button"
                onClick={handleExport2DPng}
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100"
              >
                <ImageIcon className="h-3.5 w-3.5 text-sky-600" />
                2D PNG Floorplan
              </button>
            </div>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleImportFile}
        />

        {user && <UserMenu user={user} syncLabel={syncLabel} />}
      </div>
    </header>
  );
}
