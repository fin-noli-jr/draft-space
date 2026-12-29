import type { Point2D, WallKind } from '@/types/project';

export interface ViewBoxState {
  minX: number;
  minZ: number;
  width: number;
  height: number;
}

export interface SnapIndicator {
  x: number;
  z: number;
  snappedTo: 'node' | 'wall' | 'align' | 'grid' | 'none';
  nodeId?: string;
  wallId?: string;
  guideX?: number;
  guideZ?: number;
}

export interface PendingOpeningPreview {
  wallId: string;
  offsetMm: number;
  width: number;
  leftClearanceMm: number;
  rightClearanceMm: number;
  swingSide: 'left' | 'right';
  hingeEnd: 'start' | 'end';
}

export interface PendingAssetPreview {
  assetTypeId: string;
  x: number;
  z: number;
  rotationDeg: number;
  width: number;
  depth: number;
  snappedWallId?: string;
}

export interface DrawWallPreview {
  start: Point2D;
  end: Point2D;
  lengthMm: number;
  angleDeg: number;
  wallKind: WallKind;
}

export interface RectRoomPreview {
  cornerA: Point2D;
  cornerB: Point2D;
  wallKind: WallKind;
}

export interface ZoneDrawPreview {
  points: Point2D[];
  cursor: Point2D | null;
  isCutout: boolean;
}

export function polygonToPointsAttr(points: Point2D[]): string {
  return points.map((p) => `${Math.round(p.x)},${Math.round(p.z)}`).join(' ');
}

export function getScreenToMmScale(
  svgEl: SVGSVGElement | null,
  viewBox: ViewBoxState,
): number {
  if (!svgEl) return 10;
  const rect = svgEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return 10;
  return Math.max(viewBox.width / rect.width, viewBox.height / rect.height);
}
