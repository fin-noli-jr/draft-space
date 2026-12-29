'use client';

import {
  Copy,
  Eye,
  Footprints,
  Layers,
  Orbit,
  Plus,
  Sun,
  Trash2,
} from 'lucide-react';
import { formatLength, formatSunHour } from '@/core/units';
import { useEditorStore, useProjectStore } from '@/store';
import type { ViewCutaway } from '@/types';

interface LevelManagerBarProps {
  sunWidgetOpen: boolean;
  onToggleSunWidget: () => void;
}

const CUTAWAY_MODES: Array<{ id: ViewCutaway; label: string; title: string }> = [
  { id: 'cutaway', label: 'Cutaway', title: 'Dollhouse view up to active level' },
  { id: 'isolate', label: 'Isolate', title: 'Show only the active level' },
  { id: 'full', label: 'Full', title: 'Show all stories including rooftop' },
];

export function LevelManagerBar({ sunWidgetOpen, onToggleSunWidget }: LevelManagerBarProps) {
  const doc = useProjectStore((s) => s.document);
  const addLevel = useProjectStore((s) => s.addLevel);
  const duplicateLevel = useProjectStore((s) => s.duplicateLevel);
  const deleteLevel = useProjectStore((s) => s.deleteLevel);

  const activeLevelId = useEditorStore((s) => s.activeLevelId);
  const setActiveLevelId = useEditorStore((s) => s.setActiveLevelId);
  const ghostFloorBelow = useEditorStore((s) => s.ghostFloorBelow);
  const setGhostFloorBelow = useEditorStore((s) => s.setGhostFloorBelow);
  const viewCutaway = useEditorStore((s) => s.viewCutaway);
  const setViewCutaway = useEditorStore((s) => s.setViewCutaway);
  const cameraMode = useEditorStore((s) => s.cameraMode);
  const setCameraMode = useEditorStore((s) => s.setCameraMode);
  const eyeHeightMm = useEditorStore((s) => s.eyeHeightMm);
  const setEyeHeightMm = useEditorStore((s) => s.setEyeHeightMm);
  const sunPreviewHour = useEditorStore((s) => s.sunPreviewHour);

  const activeLevel = doc.levels.find((l) => l.id === activeLevelId) ?? doc.levels[0];
  const displayHour = sunPreviewHour ?? doc.settings.sunHour;

  const handleAddStory = () => {
    const storyCount = doc.levels.filter((l) => l.kind === 'story').length;
    const newId = addLevel('story', `Floor ${storyCount + 1}`);
    setActiveLevelId(newId);
  };

  const handleAddRooftop = () => {
    const newId = addLevel('rooftop', 'Open Rooftop');
    setActiveLevelId(newId);
  };

  const handleDuplicate = () => {
    if (!activeLevel) return;
    const newId = duplicateLevel(activeLevel.id, `${activeLevel.name} (Copy)`);
    if (newId) setActiveLevelId(newId);
  };

  const handleDelete = () => {
    if (!activeLevel || doc.levels.length <= 1) return;
    const idx = doc.levels.findIndex((l) => l.id === activeLevel.id);
    const fallback = doc.levels[Math.max(0, idx - 1)] ?? doc.levels.find((l) => l.id !== activeLevel.id);
    if (deleteLevel(activeLevel.id) && fallback) {
      setActiveLevelId(fallback.id);
    }
  };

  return (
    <div className="h-10 shrink-0 border-b border-slate-200 bg-[#F8FAFC] px-3 flex items-center justify-between gap-2 overflow-hidden z-10">
      {/* Left: Floor Pill Strip + Add/Duplicate/Delete */}
      <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto py-1">
        <div className="flex items-center gap-1">
          {doc.levels.map((level) => {
            const isActive = level.id === activeLevel?.id;
            const isRooftop = level.kind === 'rooftop';
            return (
              <button
                key={level.id}
                type="button"
                onClick={() => setActiveLevelId(level.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? isRooftop
                      ? 'border-amber-400 bg-amber-500 text-white shadow-sm'
                      : 'border-blue-600 bg-blue-600 text-white shadow-sm'
                    : isRooftop
                      ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isRooftop ? (
                  <Sun className="h-3 w-3 shrink-0" />
                ) : (
                  <Layers className="h-3 w-3 shrink-0" />
                )}
                <span>{level.name}</span>
                <span
                  className={`text-[9.5px] tabular-nums ${
                    isActive ? 'opacity-80' : 'text-slate-400'
                  }`}
                >
                  {formatLength(level.elevation, doc.settings.displayUnit)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="h-4 w-px bg-slate-200 mx-0.5" />

        <button
          type="button"
          onClick={handleAddStory}
          title="Add a new full-height story above"
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600 transition-colors whitespace-nowrap"
        >
          <Plus className="h-3 w-3" />
          Story
        </button>

        <button
          type="button"
          onClick={handleAddRooftop}
          title="Add an open-sky rooftop deck with parapet walls"
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-amber-300 bg-amber-50/60 px-2 py-1 text-[11px] font-medium text-amber-700 hover:bg-amber-100 transition-colors whitespace-nowrap"
        >
          <Plus className="h-3 w-3" />
          Open Rooftop
        </button>

        <button
          type="button"
          onClick={handleDuplicate}
          title="Duplicate active level upward"
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 transition-colors"
        >
          <Copy className="h-3.5 w-3.5" />
        </button>

        {doc.levels.length > 1 && (
          <button
            type="button"
            onClick={handleDelete}
            title="Delete active level"
            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}

        {activeLevel && activeLevel.index > 0 && (
          <button
            type="button"
            onClick={() => setGhostFloorBelow(!ghostFloorBelow)}
            title="Show ghosted walls & stairwell cutouts from the floor directly below"
            className={`ml-1 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              ghostFloorBelow
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
            }`}
          >
            <Eye className="h-3 w-3" />
            Ghost Below
          </button>
        )}
      </div>

      {/* Right: 3D Cutaway, Camera Mode, Eye Height, Sun Trigger */}
      <div className="flex items-center gap-1.5 shrink-0 pl-1">
        {/* 3D Cutaway Segmented */}
        <div className="flex items-center rounded-md border border-slate-200 bg-white p-0.5">
          {CUTAWAY_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              title={m.title}
              onClick={() => setViewCutaway(m.id)}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                viewCutaway === m.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Camera Mode */}
        <div className="flex items-center rounded-md border border-slate-200 bg-white p-0.5">
          <button
            type="button"
            onClick={() => setCameraMode('orbit')}
            title="3D Orbit / Dollhouse camera"
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
              cameraMode === 'orbit'
                ? 'bg-blue-600 text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Orbit className="h-3 w-3" />
            <span className="hidden xl:inline">Orbit</span>
          </button>
          <button
            type="button"
            onClick={() => setCameraMode('walkthrough')}
            title="Eye-level first-person walkthrough (WASD)"
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
              cameraMode === 'walkthrough'
                ? 'bg-blue-600 text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Footprints className="h-3 w-3" />
            <span className="hidden xl:inline">Walk</span>
          </button>
        </div>

        {/* Eye height control when in walkthrough mode */}
        {cameraMode === 'walkthrough' && (
          <label
            className="hidden lg:inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 shrink-0 whitespace-nowrap"
            title="Walkthrough camera eye height above active floor"
          >
            <span>Eye</span>
            <input
              type="range"
              min={1000}
              max={2000}
              step={50}
              value={eyeHeightMm}
              onChange={(e) => setEyeHeightMm(Number(e.target.value))}
              className="w-16 accent-blue-600 cursor-pointer"
            />
            <span className="tabular-nums font-semibold">
              {formatLength(eyeHeightMm, doc.settings.displayUnit)}
            </span>
          </label>
        )}

        {/* Sun & Compass Button */}
        <button
          type="button"
          onClick={onToggleSunWidget}
          title="Adjust sun time & North compass orientation"
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium tabular-nums transition-colors whitespace-nowrap ${
            sunWidgetOpen
              ? 'border-amber-400 bg-amber-100 text-amber-900'
              : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
          }`}
        >
          <Sun className="h-3.5 w-3.5 text-amber-500" />
          <span>{formatSunHour(displayHour)}</span>
        </button>
      </div>
    </div>
  );
}
