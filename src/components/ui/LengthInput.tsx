'use client';

import { useEffect, useState, type KeyboardEvent } from 'react';
import { formatLengthValue, parseLengthInput } from '@/core/units';
import type { DisplayUnit, Millimeters } from '@/types';

interface LengthInputProps {
  label?: string;
  valueMm: Millimeters;
  unit: DisplayUnit;
  minMm?: Millimeters;
  maxMm?: Millimeters;
  placeholder?: string;
  disabled?: boolean;
  onCommit: (mm: Millimeters) => void;
  className?: string;
}

export function LengthInput({
  label,
  valueMm,
  unit,
  minMm,
  maxMm,
  placeholder,
  disabled = false,
  onCommit,
  className = '',
}: LengthInputProps) {
  const [draft, setDraft] = useState<string>(() => formatLengthValue(valueMm, unit));
  const [focused, setFocused] = useState(false);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatLengthValue(valueMm, unit));
      setInvalid(false);
    }
  }, [valueMm, unit, focused]);

  const commit = () => {
    const parsed = parseLengthInput(draft, unit);
    if (parsed === null) {
      setInvalid(true);
      setDraft(formatLengthValue(valueMm, unit));
      return;
    }
    let clamped = parsed;
    if (minMm !== undefined) clamped = Math.max(minMm, clamped);
    if (maxMm !== undefined) clamped = Math.min(maxMm, clamped);
    setInvalid(false);
    setDraft(formatLengthValue(clamped, unit));
    if (clamped !== Math.round(valueMm)) {
      onCommit(clamped);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setDraft(formatLengthValue(valueMm, unit));
      setInvalid(false);
      e.currentTarget.blur();
    }
  };

  const unitBadge = unit === 'ft-in' ? 'ft/in' : unit;

  return (
    <label className={`block space-y-1 ${className}`}>
      {label && (
        <span className="block text-[11px] font-medium text-slate-600">{label}</span>
      )}
      <div
        className={`flex items-center rounded-md border bg-white px-2 transition-colors ${
          invalid
            ? 'border-rose-400 ring-1 ring-rose-200'
            : focused
              ? 'border-blue-500 ring-2 ring-blue-100'
              : 'border-slate-200 hover:border-slate-300'
        } ${disabled ? 'opacity-60 bg-slate-50' : ''}`}
      >
        <input
          type="text"
          value={draft}
          disabled={disabled}
          placeholder={placeholder ?? unitBadge}
          onChange={(e) => {
            setDraft(e.target.value);
            if (invalid) setInvalid(false);
          }}
          onFocus={(e) => {
            setFocused(true);
            e.currentTarget.select();
          }}
          onBlur={() => {
            setFocused(false);
            commit();
          }}
          onKeyDown={handleKeyDown}
          title={`Accepts numbers in ${unitBadge} or explicit units like 3.6m, 360cm, 12' 6"`}
          className="w-full min-w-0 bg-transparent py-1.5 text-xs font-medium tabular-nums text-slate-900 outline-none"
        />
        {unit !== 'ft-in' && (
          <span className="ml-1 shrink-0 text-[10px] font-medium text-slate-400 select-none">
            {unitBadge}
          </span>
        )}
      </div>
    </label>
  );
}
