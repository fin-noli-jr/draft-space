'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { COLOR_PALETTES } from '@/core/constants';
import { getSwatchCss } from '@/core/materials';
import type { MaterialAssignment, MaterialPresetType } from '@/types';

const ALL_PRESETS: Array<{ value: MaterialPresetType; label: string }> = [
  { value: 'paint', label: 'Paint' },
  { value: 'plaster', label: 'Plaster' },
  { value: 'wood', label: 'Wood' },
  { value: 'tile', label: 'Tile' },
  { value: 'concrete', label: 'Concrete' },
  { value: 'metal', label: 'Metal' },
  { value: 'fabric', label: 'Fabric' },
  { value: 'glass', label: 'Glass' },
  { value: 'grass', label: 'Grass' },
];

interface MaterialPickerProps {
  label: string;
  value: MaterialAssignment;
  allowedPresets?: MaterialPresetType[];
  onChange: (next: MaterialAssignment) => void;
  defaultOpen?: boolean;
}

export function MaterialPicker({
  label,
  value,
  allowedPresets,
  onChange,
  defaultOpen = false,
}: MaterialPickerProps) {
  const [open, setOpen] = useState(defaultOpen);

  const presets = allowedPresets
    ? ALL_PRESETS.filter((p) => allowedPresets.includes(p.value))
    : ALL_PRESETS;

  const activeColor = (value?.color ?? '#F6F3EE').toUpperCase();

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/60 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left hover:bg-slate-100/70 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-5 w-5 shrink-0 rounded border border-slate-300 shadow-inner"
            style={{ background: getSwatchCss(value) }}
          />
          <div className="min-w-0">
            <div className="truncate text-[11px] font-medium text-slate-800">{label}</div>
            <div className="text-[10px] capitalize text-slate-500 tabular-nums">
              {value.preset} · {activeColor}
            </div>
          </div>
        </div>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        )}
      </button>

      {open && (
        <div className="border-t border-slate-200 bg-white p-2.5 space-y-2.5">
          {/* Finish preset */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-medium text-slate-500 shrink-0 w-12">Finish</span>
            <select
              value={value.preset}
              onChange={(e) =>
                onChange({ ...value, preset: e.target.value as MaterialPresetType })
              }
              className="flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-800 outline-none focus:border-blue-500"
            >
              {presets.map((preset) => (
                <option key={preset.value} value={preset.value}>
                  {preset.label}
                </option>
              ))}
            </select>
            <input
              type="color"
              value={activeColor}
              onChange={(e) => onChange({ ...value, color: e.target.value.toUpperCase() })}
              title="Custom hex color"
              className="h-6 w-7 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
            />
          </div>

          {/* Curated architectural palettes */}
          <div className="space-y-2 max-h-44 overflow-y-auto pr-0.5">
            {COLOR_PALETTES.map((palette) => (
              <div key={palette.id} className="space-y-1">
                <div className="text-[10px] font-medium text-slate-400">{palette.label}</div>
                <div className="flex flex-wrap gap-1">
                  {palette.colors.map((swatch) => {
                    const selected = activeColor === swatch.hex.toUpperCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={`${swatch.name} (${swatch.hex})`}
                        onClick={() => onChange({ ...value, color: swatch.hex.toUpperCase() })}
                        className={`h-5 w-5 rounded border transition-transform hover:scale-110 ${
                          selected
                            ? 'border-blue-600 ring-2 ring-blue-200 scale-105'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
