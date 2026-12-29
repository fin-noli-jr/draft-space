import React from 'react';
import { darkenHex, lightenHex } from '@/core/materials';
import type { MaterialAssignment } from '@/types/project';

/** Consistent blueprint stroke color depending on selection state. */
export const strokeFor = (selected?: boolean, fallback = '#334155'): string =>
  selected ? '#2563EB' : fallback;

/** Safe slot hex color with optional shading. */
export function slotHex(
  materials: Record<string, MaterialAssignment> | undefined,
  slotId: string,
  fallbackHex = '#E6E2DA',
  shade = 0,
): string {
  const base = materials?.[slotId]?.color || fallbackHex;
  if (shade === 0) return base;
  return shade > 0 ? lightenHex(base, shade) : darkenHex(base, -shade);
}

/** Standard architectural SVG line attributes (crisp across zoom levels & thumbnails). */
export const lineProps = (selected?: boolean, width = 1.25, color?: string) => ({
  stroke: color ?? strokeFor(selected),
  strokeWidth: selected ? Math.max(1.8, width) : width,
  vectorEffect: 'non-scaling-stroke' as const,
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
});

/** Convenience rect helper in millimeter coordinates. */
export const SvgRect: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number;
  fill?: string;
  fillOpacity?: number;
  selected?: boolean;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
}> = ({ x, y, w, h, rx, fill = '#F8FAFC', fillOpacity, selected, stroke, strokeWidth = 1.15, strokeDasharray }) => (
  <rect
    x={x}
    y={y}
    width={Math.max(1, w)}
    height={Math.max(1, h)}
    rx={rx}
    fill={fill}
    fillOpacity={fillOpacity}
    strokeDasharray={strokeDasharray}
    {...lineProps(selected, strokeWidth, stroke)}
  />
);
