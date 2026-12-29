'use client';

import { useEffect, useRef, useState } from 'react';
import { Compass, RotateCcw, Sun, Sunrise, Sunset, X } from 'lucide-react';
import { DEFAULT_SUN_HOUR, MAX_SUN_HOUR, MIN_SUN_HOUR } from '@/core/constants';
import { formatSunHour } from '@/core/units';
import { useEditorStore, useProjectStore } from '@/store';

interface SunAndCompassWidgetProps {
  open: boolean;
  onClose: () => void;
}

const TIME_PRESETS = [
  { label: 'Morning', hour: 8.0, icon: Sunrise },
  { label: 'Noon', hour: 12.25, icon: Sun },
  { label: 'Afternoon', hour: 15.5, icon: Sun },
  { label: 'Golden', hour: 17.5, icon: Sunset },
] as const;

export function SunAndCompassWidget({ open, onClose }: SunAndCompassWidgetProps) {
  const settings = useProjectStore((s) => s.document.settings);
  const updateSettings = useProjectStore((s) => s.updateSettings);
  const sunPreviewHour = useEditorStore((s) => s.sunPreviewHour);
  const setSunPreviewHour = useEditorStore((s) => s.setSunPreviewHour);

  const [draggingCompass, setDraggingCompass] = useState(false);
  const dialRef = useRef<HTMLDivElement>(null);
  const preDragDocRef = useRef<ReturnType<typeof useProjectStore.getState>['document'] | null>(null);

  const pauseHistory = () => {
    if (!preDragDocRef.current) {
      preDragDocRef.current = useProjectStore.getState().document;
      useProjectStore.temporal.getState().pause();
    }
  };

  const resumeHistory = () => {
    const preDoc = preDragDocRef.current;
    if (!preDoc) return;
    preDragDocRef.current = null;
    const finalDoc = useProjectStore.getState().document;
    if (finalDoc !== preDoc) {
      // Silently restore pre-drag snapshot, resume tracking, then commit finalDoc as 1 undo step
      useProjectStore.setState({ document: preDoc });
      useProjectStore.temporal.getState().resume();
      useProjectStore.setState({ document: finalDoc });
    } else {
      useProjectStore.temporal.getState().resume();
    }
  };

  useEffect(() => {
    return () => {
      if (preDragDocRef.current) {
        resumeHistory();
      }
    };
  }, []);

  const activeHour = sunPreviewHour ?? settings.sunHour;

  useEffect(() => {
    if (!draggingCompass) return;

    const handleMove = (e: PointerEvent) => {
      if (!dialRef.current) return;
      const rect = dialRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const angleRad = Math.atan2(e.clientX - cx, -(e.clientY - cy));
      let deg = Math.round((angleRad * 180) / Math.PI);
      if (deg < 0) deg += 360;
      const snapped = e.shiftKey ? deg : Math.round(deg / 15) * 15;
      updateSettings({ northAngleDeg: snapped % 360 });
    };

    const handleEnd = () => {
      setDraggingCompass(false);
      resumeHistory();
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    window.addEventListener('blur', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      window.removeEventListener('blur', handleEnd);
      resumeHistory();
    };
  }, [draggingCompass, updateSettings]);

  if (!open) return null;

  const normalizedSunPct =
    ((activeHour - MIN_SUN_HOUR) / (MAX_SUN_HOUR - MIN_SUN_HOUR)) * 100;

  return (
    <div className="w-72 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-md shadow-popover p-3.5 space-y-3.5 text-slate-800">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-100 text-amber-600">
            <Sun className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs font-semibold text-slate-900">Sun &amp; North Orientation</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close sun and compass widget"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Sun Hour Slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-600">Time of Day</span>
          <span className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 font-semibold tabular-nums text-amber-800">
            {formatSunHour(activeHour)}
          </span>
        </div>

        <input
          type="range"
          min={MIN_SUN_HOUR}
          max={MAX_SUN_HOUR}
          step={0.1}
          value={activeHour}
          onChange={(e) => {
            setSunPreviewHour(Number.parseFloat(e.target.value));
          }}
          onPointerUp={(e) => {
            const committed = Number.parseFloat((e.target as HTMLInputElement).value);
            setSunPreviewHour(null);
            updateSettings({ sunHour: committed });
          }}
          onKeyUp={(e) => {
            const committed = Number.parseFloat((e.target as HTMLInputElement).value);
            setSunPreviewHour(null);
            updateSettings({ sunHour: committed });
          }}
          className="w-full accent-amber-500 cursor-pointer"
        />

        <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
          <span>6:00 AM</span>
          <span
            className="h-1 flex-1 mx-2 rounded-full overflow-hidden bg-slate-100"
            aria-hidden="true"
          >
            <span
              className="block h-full bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400"
              style={{ width: `${Math.max(4, Math.min(100, normalizedSunPct))}%` }}
            />
          </span>
          <span>6:30 PM</span>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {TIME_PRESETS.map((preset) => {
            const Icon = preset.icon;
            const isActive = Math.abs(activeHour - preset.hour) < 0.25;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setSunPreviewHour(null);
                  updateSettings({ sunHour: preset.hour });
                }}
                className={`flex flex-col items-center gap-0.5 rounded-lg border px-1 py-1.5 text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3 w-3" />
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-slate-100" />

      {/* Compass Dial */}
      <div className="flex items-center gap-3">
        <div
          ref={dialRef}
          onPointerDown={(e) => {
            e.preventDefault();
            const rect = e.currentTarget.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const angleRad = Math.atan2(e.clientX - cx, -(e.clientY - cy));
            let deg = Math.round((angleRad * 180) / Math.PI);
            if (deg < 0) deg += 360;
            pauseHistory();
            updateSettings({ northAngleDeg: Math.round(deg / 15) * 15 % 360 });
            setDraggingCompass(true);
          }}
          className="relative h-16 w-16 shrink-0 rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
          title="Drag to rotate North direction (hold Shift for 1° precision)"
        >
          <span className="absolute top-1 text-[8px] font-bold text-slate-400">N</span>
          <span className="absolute bottom-1 text-[8px] font-medium text-slate-300">S</span>
          <span className="absolute left-1.5 text-[8px] font-medium text-slate-300">W</span>
          <span className="absolute right-1.5 text-[8px] font-medium text-slate-300">E</span>
          <div
            className="h-full w-full flex items-center justify-center transition-transform duration-75"
            style={{ transform: `rotate(${settings.northAngleDeg}deg)` }}
          >
            <div className="flex flex-col items-center">
              <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[16px] border-b-rose-500" />
              <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[16px] border-t-slate-300" />
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-slate-600">
              <Compass className="h-3.5 w-3.5 text-slate-400" />
              North Angle
            </span>
            <span className="font-semibold tabular-nums text-slate-900">
              {settings.northAngleDeg}°
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={359}
            step={5}
            value={settings.northAngleDeg}
            onPointerDown={pauseHistory}
            onPointerUp={resumeHistory}
            onPointerCancel={resumeHistory}
            onBlur={resumeHistory}
            onChange={(e) => updateSettings({ northAngleDeg: Number(e.target.value) })}
            className="w-full accent-blue-600 cursor-pointer"
          />
          <button
            type="button"
            onClick={() => {
              setSunPreviewHour(null);
              updateSettings({ sunHour: DEFAULT_SUN_HOUR, northAngleDeg: 0 });
            }}
            className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 hover:text-slate-800"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Sun &amp; North
          </button>
        </div>
      </div>
    </div>
  );
}
