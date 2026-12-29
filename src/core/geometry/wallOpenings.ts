import { MIN_OPENING_CORNER_CLEARANCE_MM } from '@/core/constants';
import { roundMm } from '@/core/units';
import type { Level, Millimeters, Point2D, WallOpening } from '@/types/project';
import { projectPointOnSegment } from './polygon2d';
import { getWallEndpoints, getWallLengthMm } from './wallGraph';

export interface WallSpan {
  startMm: Millimeters;
  endMm: Millimeters;
  bottomMm: Millimeters;
  topMm: Millimeters;
  role: 'solid' | 'sill' | 'lintel';
}

export interface OpeningInterval {
  openingId: string;
  startMm: Millimeters;
  endMm: Millimeters;
  bottomMm: Millimeters;
  topMm: Millimeters;
  opening: WallOpening;
}

interface VerticalInterval {
  bottom: number;
  top: number;
}

function mergeVerticalIntervals(intervals: VerticalInterval[]): VerticalInterval[] {
  if (intervals.length <= 1) return intervals;
  const sorted = [...intervals].sort((a, b) => a.bottom - b.bottom || a.top - b.top);
  const merged: VerticalInterval[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr.bottom <= last.top) {
      last.top = Math.max(last.top, curr.top);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

/**
 * Analytically partition a wall face into non-overlapping solid/sill/lintel spans
 * and opening intervals (zero CSG required).
 */
export function computeWallSpans(
  wallLengthMm: Millimeters,
  wallHeightMm: Millimeters,
  openings: WallOpening[],
): { solidSpans: WallSpan[]; openingIntervals: OpeningInterval[] } {
  const len = Math.max(0, roundMm(wallLengthMm));
  const height = Math.max(0, roundMm(wallHeightMm));

  if (len === 0 || height === 0) {
    return { solidSpans: [], openingIntervals: [] };
  }

  const openingIntervals: OpeningInterval[] = [];
  const xPoints = new Set<number>([0, len]);

  for (const opening of openings) {
    const startMm = Math.max(0, Math.min(len, roundMm(opening.offsetMm)));
    const endMm = Math.max(startMm, Math.min(len, roundMm(opening.offsetMm + opening.width)));
    const bottomMm = Math.max(0, Math.min(height, roundMm(opening.sillHeight)));
    const topMm = Math.max(
      bottomMm,
      Math.min(height, roundMm(opening.sillHeight + opening.height)),
    );

    if (endMm <= startMm || topMm <= bottomMm) continue;

    openingIntervals.push({
      openingId: opening.id,
      startMm,
      endMm,
      bottomMm,
      topMm,
      opening,
    });
    xPoints.add(startMm);
    xPoints.add(endMm);
  }

  openingIntervals.sort((a, b) => a.startMm - b.startMm || a.bottomMm - b.bottomMm);

  const sortedX = Array.from(xPoints).sort((a, b) => a - b);
  const solidSpans: WallSpan[] = [];

  for (let i = 0; i < sortedX.length - 1; i++) {
    const x0 = sortedX[i];
    const x1 = sortedX[i + 1];
    if (x1 <= x0) continue;

    const covering = openingIntervals.filter(
      (op) => op.startMm <= x0 && op.endMm >= x1,
    );

    if (covering.length === 0) {
      solidSpans.push({
        startMm: x0,
        endMm: x1,
        bottomMm: 0,
        topMm: height,
        role: 'solid',
      });
      continue;
    }

    const merged = mergeVerticalIntervals(
      covering.map((op) => ({ bottom: op.bottomMm, top: op.topMm })),
    );

    let cursorY = 0;
    for (let j = 0; j < merged.length; j++) {
      const hole = merged[j];
      if (hole.bottom > cursorY) {
        solidSpans.push({
          startMm: x0,
          endMm: x1,
          bottomMm: cursorY,
          topMm: hole.bottom,
          role: cursorY === 0 ? 'sill' : 'solid',
        });
      }
      cursorY = Math.max(cursorY, hole.top);
    }

    if (cursorY < height) {
      solidSpans.push({
        startMm: x0,
        endMm: x1,
        bottomMm: cursorY,
        topMm: height,
        role: 'lintel',
      });
    }
  }

  return { solidSpans, openingIntervals };
}

/**
 * Clamp an opening offset along its host wall while honoring minimum corner clearances.
 */
export function clampOpeningOffset(
  wallLengthMm: Millimeters,
  openingWidth: Millimeters,
  offsetMm: Millimeters,
  cornerClearanceMm: Millimeters = MIN_OPENING_CORNER_CLEARANCE_MM,
): Millimeters {
  const len = Math.max(0, roundMm(wallLengthMm));
  const width = Math.max(0, roundMm(openingWidth));
  if (len <= width) return 0;

  const maxSymmetricClearance = Math.floor((len - width) / 2);
  const clearance = Math.max(0, Math.min(roundMm(cornerClearanceMm), maxSymmetricClearance));
  const minOffset = clearance;
  const maxOffset = len - width - clearance;

  return roundMm(Math.max(minOffset, Math.min(maxOffset, offsetMm)));
}

/**
 * Project a 2D point onto a wall centerline and return a clamped opening start offset in mm.
 */
export function findOpeningPositionOnWall(
  level: Level,
  wallId: string,
  point: Point2D,
  openingWidth: Millimeters,
): Millimeters | null {
  const wall = level.walls[wallId];
  if (!wall) return null;
  const endpoints = getWallEndpoints(level, wall);
  if (!endpoints) return null;

  const wallLengthMm = getWallLengthMm(level, wall);
  if (wallLengthMm <= 0) return null;

  const { t } = projectPointOnSegment(point, endpoints.start, endpoints.end);
  const centeredOffset = t * wallLengthMm - openingWidth * 0.5;
  return clampOpeningOffset(wallLengthMm, openingWidth, centeredOffset);
}
