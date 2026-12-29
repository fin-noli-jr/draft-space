'use client';

import React from 'react';
import { getAssetDefinition } from '@/assets';
import { WALL_THICKNESS_BY_KIND } from '@/core/constants';
import { getWallDirection, getWallLengthMm, getWallNormal } from '@/core/geometry';
import { formatArea, formatLength } from '@/core/units';
import type { DisplayUnit, Level, OpeningKind, Point2D } from '@/types/project';
import { OpeningGlyph2D } from './WallsAndOpeningsLayer';
import {
  polygonToPointsAttr,
  type DrawWallPreview,
  type PendingAssetPreview,
  type PendingOpeningPreview,
  type RectRoomPreview,
  type SnapIndicator,
  type ViewBoxState,
  type ZoneDrawPreview,
} from './types';

interface DrawingPreviewLayerProps {
  level: Level;
  viewBox: ViewBoxState;
  displayUnit: DisplayUnit;
  mmPerPx: number;
  snap: SnapIndicator | null;
  wallPreview: DrawWallPreview | null;
  rectRoomPreview: RectRoomPreview | null;
  zonePreview: ZoneDrawPreview | null;
  openingPreview: PendingOpeningPreview | null;
  activeOpeningKind: OpeningKind;
  assetPreview: PendingAssetPreview | null;
}

export function DrawingPreviewLayer({
  level,
  viewBox,
  displayUnit,
  mmPerPx,
  snap,
  wallPreview,
  rectRoomPreview,
  zonePreview,
  openingPreview,
  activeOpeningKind,
  assetPreview,
}: DrawingPreviewLayerProps) {
  const strokeW = Math.max(1.5 * mmPerPx, 9);
  const pillFont = Math.max(100, Math.min(220, 11.5 * mmPerPx));
  const guidePad = Math.max(viewBox.width, viewBox.height);

  return (
    <g className="ds-layer-drawing-preview" pointerEvents="none">
      {/* Alignment dashed guide lines */}
      {snap?.guideX !== undefined && (
        <line
          x1={snap.guideX}
          y1={viewBox.minZ - guidePad}
          x2={snap.guideX}
          y2={viewBox.minZ + viewBox.height + guidePad}
          stroke="#2563EB"
          strokeOpacity={0.45}
          strokeWidth={Math.max(1 * mmPerPx, 6)}
          strokeDasharray={`${5 * mmPerPx} ${4 * mmPerPx}`}
        />
      )}
      {snap?.guideZ !== undefined && (
        <line
          x1={viewBox.minX - guidePad}
          y1={snap.guideZ}
          x2={viewBox.minX + viewBox.width + guidePad}
          y2={snap.guideZ}
          stroke="#2563EB"
          strokeOpacity={0.45}
          strokeWidth={Math.max(1 * mmPerPx, 6)}
          strokeDasharray={`${5 * mmPerPx} ${4 * mmPerPx}`}
        />
      )}

      {/* Rubber-band draw-wall preview */}
      {wallPreview && wallPreview.lengthMm > 0 && (() => {
        const { start, end, lengthMm, angleDeg, wallKind } = wallPreview;
        const thickness = WALL_THICKNESS_BY_KIND[wallKind];
        const mid = { x: (start.x + end.x) / 2, z: (start.z + end.z) / 2 };
        const label = `${formatLength(lengthMm, displayUnit)}  ${Math.round(angleDeg)}°`;
        return (
          <g>
            <line
              x1={start.x}
              y1={start.z}
              x2={end.x}
              y2={end.z}
              stroke="#2563EB"
              strokeOpacity={0.28}
              strokeWidth={thickness}
              strokeLinecap="square"
            />
            <line
              x1={start.x}
              y1={start.z}
              x2={end.x}
              y2={end.z}
              stroke="#2563EB"
              strokeWidth={strokeW}
              strokeDasharray={`${6 * mmPerPx} ${4 * mmPerPx}`}
            />
            <circle cx={start.x} cy={start.z} r={Math.max(55, 5.5 * mmPerPx)} fill="#2563EB" />
            <FloatingPill x={mid.x} z={mid.z - 28 * mmPerPx} text={label} fontSize={pillFont} />
          </g>
        );
      })()}

      {/* Rectangular room preview */}
      {rectRoomPreview && (() => {
        const minX = Math.min(rectRoomPreview.cornerA.x, rectRoomPreview.cornerB.x);
        const maxX = Math.max(rectRoomPreview.cornerA.x, rectRoomPreview.cornerB.x);
        const minZ = Math.min(rectRoomPreview.cornerA.z, rectRoomPreview.cornerB.z);
        const maxZ = Math.max(rectRoomPreview.cornerA.z, rectRoomPreview.cornerB.z);
        const w = maxX - minX;
        const d = maxZ - minZ;
        if (w < 10 || d < 10) return null;
        const areaMm2 = w * d;
        const t = WALL_THICKNESS_BY_KIND[rectRoomPreview.wallKind];

        return (
          <g>
            <rect
              x={minX}
              y={minZ}
              width={w}
              height={d}
              fill="#2563EB"
              fillOpacity={0.09}
              stroke="#2563EB"
              strokeWidth={t}
              strokeOpacity={0.35}
            />
            <rect
              x={minX}
              y={minZ}
              width={w}
              height={d}
              fill="none"
              stroke="#2563EB"
              strokeWidth={strokeW}
              strokeDasharray={`${6 * mmPerPx} ${4 * mmPerPx}`}
            />
            <FloatingPill
              x={(minX + maxX) / 2}
              z={(minZ + maxZ) / 2}
              text={`${formatLength(w, displayUnit)} × ${formatLength(d, displayUnit)} (${formatArea(areaMm2, displayUnit)})`}
              fontSize={pillFont}
            />
          </g>
        );
      })()}

      {/* Floor zone / stairwell void polygon preview */}
      {zonePreview && zonePreview.points.length > 0 && (() => {
        const previewPts: Point2D[] = zonePreview.cursor
          ? [...zonePreview.points, zonePreview.cursor]
          : zonePreview.points;
        const accent = zonePreview.isCutout ? '#DC2626' : '#0284C7';
        return (
          <g>
            {previewPts.length >= 3 && (
              <polygon
                points={polygonToPointsAttr(previewPts)}
                fill={accent}
                fillOpacity={zonePreview.isCutout ? 0.14 : 0.12}
                stroke={accent}
                strokeWidth={strokeW}
                strokeDasharray={`${5 * mmPerPx} ${4 * mmPerPx}`}
              />
            )}
            {previewPts.length === 2 && (
              <line
                x1={previewPts[0].x}
                y1={previewPts[0].z}
                x2={previewPts[1].x}
                y2={previewPts[1].z}
                stroke={accent}
                strokeWidth={strokeW}
                strokeDasharray={`${5 * mmPerPx} ${4 * mmPerPx}`}
              />
            )}
            {zonePreview.points.map((pt, i) => (
              <circle
                key={i}
                cx={pt.x}
                cy={pt.z}
                r={Math.max(55, (i === 0 ? 7 : 5) * mmPerPx)}
                fill={i === 0 ? '#FFFFFF' : accent}
                stroke={accent}
                strokeWidth={strokeW}
              />
            ))}
          </g>
        );
      })()}

      {/* Pending opening ghost + live corner-clearance ticks */}
      {openingPreview && level.walls[openingPreview.wallId] && (() => {
        const wall = level.walls[openingPreview.wallId];
        const start = level.nodes[wall.startNodeId];
        const end = level.nodes[wall.endNodeId];
        const wallLen = getWallLengthMm(level, wall);
        const dir = getWallDirection(level, wall);
        const norm = getWallNormal(level, wall);
        const offDist = wall.thickness / 2 + Math.max(240, 22 * mmPerPx);
        const tickHalf = Math.max(45, 5 * mmPerPx);
        const dimFont = Math.max(90, Math.min(185, 10 * mmPerPx));

        const sPt = start
          ? { x: start.x + norm.nx * offDist, z: start.z + norm.nz * offDist }
          : null;
        const o0Pt = start
          ? {
              x: start.x + dir.dx * openingPreview.offsetMm + norm.nx * offDist,
              z: start.z + dir.dz * openingPreview.offsetMm + norm.nz * offDist,
            }
          : null;
        const o1Pt = start
          ? {
              x: start.x + dir.dx * (openingPreview.offsetMm + openingPreview.width) + norm.nx * offDist,
              z: start.z + dir.dz * (openingPreview.offsetMm + openingPreview.width) + norm.nz * offDist,
            }
          : null;
        const ePt = end
          ? { x: end.x + norm.nx * offDist, z: end.z + norm.nz * offDist }
          : null;

        let dimAngle = (Math.atan2(dir.dz, dir.dx) * 180) / Math.PI;
        if (dimAngle > 90 || dimAngle <= -90) dimAngle += 180;

        return (
          <g opacity={0.92}>
            <OpeningGlyph2D
              level={level}
              wall={wall}
              opening={{
                id: '__preview__',
                wallId: openingPreview.wallId,
                kind: activeOpeningKind,
                offsetMm: openingPreview.offsetMm,
                width: openingPreview.width,
                height: 2100,
                sillHeight: 0,
                swingSide: openingPreview.swingSide,
                hingeEnd: openingPreview.hingeEnd,
                frameMaterial: { preset: 'metal', color: '#2563EB' },
                panelMaterial: { preset: 'wood', color: '#60A5FA' },
              }}
              isSelected={true}
              isHovered={false}
              isSelectMode={false}
              mmPerPx={mmPerPx}
              onPointerDown={() => {}}
              onHover={() => {}}
            />
            {wallLen > 0 && sPt && o0Pt && openingPreview.leftClearanceMm > 40 && (
              <ClearanceTick
                p1={sPt}
                p2={o0Pt}
                label={formatLength(openingPreview.leftClearanceMm, displayUnit)}
                angleDeg={dimAngle}
                fontSize={dimFont}
                strokeW={Math.max(1 * mmPerPx, 6)}
                tickHalf={tickHalf}
              />
            )}
            {wallLen > 0 && o1Pt && ePt && openingPreview.rightClearanceMm > 40 && (
              <ClearanceTick
                p1={o1Pt}
                p2={ePt}
                label={formatLength(openingPreview.rightClearanceMm, displayUnit)}
                angleDeg={dimAngle}
                fontSize={dimFont}
                strokeW={Math.max(1 * mmPerPx, 6)}
                tickHalf={tickHalf}
              />
            )}
          </g>
        );
      })()}

      {/* Pending asset placement ghost */}
      {assetPreview && (() => {
        const def = getAssetDefinition(assetPreview.assetTypeId);
        if (!def) return null;
        const Render2D = def.render2D;
        return (
          <g
            transform={`translate(${Math.round(assetPreview.x)}, ${Math.round(assetPreview.z)}) rotate(${-assetPreview.rotationDeg})`}
            opacity={0.78}
          >
            <Render2D
              width={assetPreview.width}
              depth={assetPreview.depth}
              materials={def.defaultMaterials}
              selected={true}
            />
            <rect
              x={-assetPreview.width / 2}
              y={-assetPreview.depth / 2}
              width={assetPreview.width}
              height={assetPreview.depth}
              fill="none"
              stroke={assetPreview.snappedWallId ? '#16A34A' : '#2563EB'}
              strokeWidth={strokeW * 1.1}
              strokeDasharray={`${5 * mmPerPx} ${3 * mmPerPx}`}
            />
          </g>
        );
      })()}

      {/* Snap indicator ring */}
      {snap && snap.snappedTo !== 'none' && snap.snappedTo !== 'grid' && (() => {
        const r = Math.max(60, 6.5 * mmPerPx);
        if (snap.snappedTo === 'node') {
          return (
            <rect
              x={snap.x - r}
              y={snap.z - r}
              width={r * 2}
              height={r * 2}
              fill="none"
              stroke="#16A34A"
              strokeWidth={strokeW * 1.2}
            />
          );
        }
        if (snap.snappedTo === 'wall') {
          return (
            <polygon
              points={`${snap.x},${snap.z - r * 1.25} ${snap.x + r * 1.25},${snap.z} ${snap.x},${snap.z + r * 1.25} ${snap.x - r * 1.25},${snap.z}`}
              fill="none"
              stroke="#2563EB"
              strokeWidth={strokeW * 1.2}
            />
          );
        }
        return (
          <g stroke="#2563EB" strokeWidth={strokeW}>
            <line x1={snap.x - r * 1.3} y1={snap.z} x2={snap.x + r * 1.3} y2={snap.z} />
            <line x1={snap.x} y1={snap.z - r * 1.3} x2={snap.x} y2={snap.z + r * 1.3} />
          </g>
        );
      })()}
    </g>
  );
}

function ClearanceTick({
  p1,
  p2,
  label,
  angleDeg,
  fontSize,
  strokeW,
  tickHalf,
}: {
  p1: Point2D;
  p2: Point2D;
  label: string;
  angleDeg: number;
  fontSize: number;
  strokeW: number;
  tickHalf: number;
}) {
  const dx = p2.x - p1.x;
  const dz = p2.z - p1.z;
  const len = Math.hypot(dx, dz);
  if (len < 100) return null;
  const ux = dx / len;
  const uz = dz / len;
  const nx = -uz;
  const nz = ux;
  const tx = (ux + nx) * 0.707 * tickHalf;
  const tz = (uz + nz) * 0.707 * tickHalf;
  const mx = (p1.x + p2.x) / 2;
  const mz = (p1.z + p2.z) / 2;
  const pillW = Math.max(label.length * fontSize * 0.62, fontSize * 2.4);
  const pillH = fontSize * 1.4;

  return (
    <g>
      <line x1={p1.x} y1={p1.z} x2={p2.x} y2={p2.z} stroke="#2563EB" strokeWidth={strokeW} />
      <line x1={p1.x - tx} y1={p1.z - tz} x2={p1.x + tx} y2={p1.z + tz} stroke="#2563EB" strokeWidth={strokeW * 1.2} />
      <line x1={p2.x - tx} y1={p2.z - tz} x2={p2.x + tx} y2={p2.z + tz} stroke="#2563EB" strokeWidth={strokeW * 1.2} />
      <g transform={`translate(${mx}, ${mz}) rotate(${angleDeg})`}>
        <rect
          x={-pillW / 2}
          y={-pillH / 2}
          width={pillW}
          height={pillH}
          rx={pillH * 0.28}
          fill="#EFF6FF"
          stroke="#93C5FD"
          strokeWidth={strokeW * 0.6}
        />
        <text
          x={0}
          y={fontSize * 0.34}
          textAnchor="middle"
          fontSize={fontSize}
          fontWeight={600}
          fill="#1D4ED8"
          style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
        >
          {label}
        </text>
      </g>
    </g>
  );
}

function FloatingPill({
  x,
  z,
  text,
  fontSize,
}: {
  x: number;
  z: number;
  text: string;
  fontSize: number;
}) {
  const padX = fontSize * 0.7;
  const w = Math.max(text.length * fontSize * 0.62 + padX * 2, fontSize * 4);
  const h = fontSize * 1.7;
  return (
    <g>
      <rect
        x={x - w / 2}
        y={z - h / 2}
        width={w}
        height={h}
        rx={h * 0.45}
        fill="#0F172A"
        fillOpacity={0.92}
      />
      <text
        x={x}
        y={z + fontSize * 0.35}
        textAnchor="middle"
        fontSize={fontSize}
        fontWeight={600}
        fill="#FFFFFF"
        style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
      >
        {text}
      </text>
    </g>
  );
}
