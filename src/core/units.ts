import type { DisplayUnit, Millimeters } from '@/types/project';

export const MM_PER_CM = 10;
export const MM_PER_METER = 1000;
export const MM_PER_INCH = 25.4;
export const INCHES_PER_FOOT = 12;
export const MM_PER_FOOT = MM_PER_INCH * INCHES_PER_FOOT; // 304.8
export const SQ_MM_PER_SQ_M = 1_000_000;
export const SQ_MM_PER_SQ_FT = MM_PER_FOOT * MM_PER_FOOT; // 92903.04

/** Round any linear value to exact integer millimeters. */
export function roundMm(value: number): Millimeters {
  return Math.round(value);
}

export function mmToMeters(mm: Millimeters): number {
  return mm / MM_PER_METER;
}

export function metersToMm(meters: number): Millimeters {
  return Math.round(meters * MM_PER_METER);
}

export function mmToCm(mm: Millimeters): number {
  return mm / MM_PER_CM;
}

export function cmToMm(cm: number): Millimeters {
  return Math.round(cm * MM_PER_CM);
}

export function mmToInches(mm: Millimeters): number {
  return mm / MM_PER_INCH;
}

export function inchesToMm(inches: number): Millimeters {
  return Math.round(inches * MM_PER_INCH);
}

export function mmToFeetAndInches(mm: Millimeters): {
  negative: boolean;
  feet: number;
  inches: number;
} {
  const negative = mm < 0;
  const absMm = Math.abs(mm);
  const totalRoundedInches = Math.round(absMm / MM_PER_INCH);
  const feet = Math.floor(totalRoundedInches / INCHES_PER_FOOT);
  const inches = totalRoundedInches % INCHES_PER_FOOT;
  return { negative, feet, inches };
}

export interface FormatLengthOptions {
  /** Omit unit suffix when true (useful for input values or compact dimension badges). */
  compact?: boolean;
  /** Override decimal precision for m / cm. */
  decimals?: number;
}

export function formatLength(
  mm: Millimeters,
  unit: DisplayUnit,
  options: FormatLengthOptions = {},
): string {
  const { compact = false, decimals } = options;
  const rounded = roundMm(mm);

  switch (unit) {
    case 'm': {
      const precision = decimals ?? 2;
      const num = (rounded / MM_PER_METER).toFixed(precision);
      return compact ? num : `${num} m`;
    }
    case 'cm': {
      const precision = decimals ?? (rounded % MM_PER_CM === 0 ? 0 : 1);
      const num = (rounded / MM_PER_CM).toFixed(precision);
      return compact ? num : `${num} cm`;
    }
    case 'mm': {
      return compact ? `${rounded}` : `${rounded} mm`;
    }
    case 'ft-in': {
      const { negative, feet, inches } = mmToFeetAndInches(rounded);
      const sign = negative ? '-' : '';
      return `${sign}${feet}' ${inches}"`;
    }
  }
}

export function formatLengthValue(mm: Millimeters, unit: DisplayUnit): string {
  return formatLength(mm, unit, { compact: true });
}

export function sqMmToSqM(sqMm: number): number {
  return Math.abs(sqMm) / SQ_MM_PER_SQ_M;
}

export function sqMmToSqFt(sqMm: number): number {
  return Math.abs(sqMm) / SQ_MM_PER_SQ_FT;
}

export function formatArea(sqMm: number, unit: DisplayUnit, decimals?: number): string {
  if (unit === 'ft-in') {
    const precision = decimals ?? 1;
    return `${sqMmToSqFt(sqMm).toFixed(precision)} ft²`;
  }
  const precision = decimals ?? 2;
  return `${sqMmToSqM(sqMm).toFixed(precision)} m²`;
}

export function formatAreaPair(sqMm: number): { metric: string; imperial: string } {
  return {
    metric: formatArea(sqMm, 'm'),
    imperial: formatArea(sqMm, 'ft-in'),
  };
}

/**
 * Format fractional 24h sun time (e.g. 10.5 -> "10:30 AM", 17.25 -> "5:15 PM").
 */
export function formatSunHour(hour: number): string {
  const clamped = Math.max(0, Math.min(24, hour));
  const totalMinutes = Math.round(clamped * 60);
  const h24 = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

/**
 * Forgiving architectural length input parser returning exact integer mm (or null if invalid).
 * Supports:
 * - Bare numbers interpreted in `fallbackUnit`: "3.6", "360", "3600"
 * - Explicit metric units: "3.6m", "3.6 m", "360cm", "3600mm"
 * - Imperial feet/inches: "12' 6\"", "12'6\"", "12' 6.5\"", "12ft 6in", "12 ft", "6 in", "6\"", "12'"
 */
export function parseLengthInput(
  raw: string,
  fallbackUnit: DisplayUnit = 'm',
): Millimeters | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const normalized = trimmed
    .toLowerCase()
    .replaceAll('\u2019', "'")
    .replaceAll('\u2018', "'")
    .replaceAll('\u201d', '"')
    .replaceAll('\u201c', '"')
    .replaceAll(',', '');

  const isNegative = normalized.startsWith('-');
  const unsigned = normalized.replace(/^[+-]\s*/, '');
  const sign = isNegative ? -1 : 1;

  // 1. Imperial feet + optional inches (e.g. 12' 6", 12'6.5", 12ft 6in, 12')
  const ftInMatch = unsigned.match(
    /^(\d+(?:\.\d+)?)\s*(?:ft|feet|foot|')\s*(?:(\d+(?:\.\d+)?)\s*(?:in|inch|inches|")?)?$/,
  );
  if (ftInMatch) {
    const feet = Number.parseFloat(ftInMatch[1]);
    const inches = ftInMatch[2] !== undefined ? Number.parseFloat(ftInMatch[2]) : 0;
    if (!Number.isFinite(feet) || !Number.isFinite(inches)) return null;
    return Math.round(sign * (feet * MM_PER_FOOT + inches * MM_PER_INCH));
  }

  // 2. Inches only (e.g. 6in, 18", 24.5 inches)
  const inOnlyMatch = unsigned.match(/^(\d+(?:\.\d+)?)\s*(?:in|inch|inches|")$/);
  if (inOnlyMatch) {
    const inches = Number.parseFloat(inOnlyMatch[1]);
    if (!Number.isFinite(inches)) return null;
    return Math.round(sign * inches * MM_PER_INCH);
  }

  // 3. Explicit metric units (mm / cm / m)
  const metricMatch = unsigned.match(/^(\d+(?:\.\d+)?)\s*(mm|cm|m)$/);
  if (metricMatch) {
    const value = Number.parseFloat(metricMatch[1]);
    if (!Number.isFinite(value)) return null;
    const unit = metricMatch[2];
    if (unit === 'mm') return Math.round(sign * value);
    if (unit === 'cm') return Math.round(sign * value * MM_PER_CM);
    return Math.round(sign * value * MM_PER_METER);
  }

  // 4. Bare number -> use fallbackUnit
  const bareMatch = unsigned.match(/^(\d+(?:\.\d+)?|\.\d+)$/);
  if (bareMatch) {
    const value = Number.parseFloat(bareMatch[1]);
    if (!Number.isFinite(value)) return null;
    switch (fallbackUnit) {
      case 'mm':
        return Math.round(sign * value);
      case 'cm':
        return Math.round(sign * value * MM_PER_CM);
      case 'ft-in':
        return Math.round(sign * value * MM_PER_FOOT);
      case 'm':
      default:
        return Math.round(sign * value * MM_PER_METER);
    }
  }

  return null;
}

/**
 * Determine suitable minor/major blueprint grid spacing in mm for the active display unit.
 */
export function getGridStepMm(
  unit: DisplayUnit,
  baseSnapMm: Millimeters = 100,
): { minorMm: Millimeters; majorMm: Millimeters } {
  if (unit === 'ft-in') {
    const foot = Math.round(MM_PER_FOOT); // 305 mm visual approximation (exact 1ft = 304.8mm)
    return { minorMm: foot, majorMm: Math.round(MM_PER_FOOT * 5) };
  }
  const minorMm = Math.max(50, Math.min(500, baseSnapMm >= 250 ? 250 : 100));
  return { minorMm, majorMm: 1000 };
}
