'use client';

import React, { useMemo } from 'react';
import { getWallDirection, getWallLengthMm, getWallNormal, polygonBounds } from '@/core/geometry';
import type { WallPolygon2D } from '@/core/geometry';
import { formatLength } from '@/core/units';
import type { DimensionReference, DisplayUnit, Level, Point2D } from '@/types/project';
import type { SelectionRef } from '@/types/editor';

interface DimensionGuidesLayerProps {
  level: Level;
  wallPolygons: Record<string, WallPolygon2D>;
  displayUnit: DisplayUnit;
  dimensionRef: DimensionReference;
  selection: SelectionRef | null;
  hoveredOpeningId: string | null;
  mmPerPx: number;
}

export function DimensionGuidesLayer({
  level,
  wallPolygons,
  displayUnit,
  dimensionRef,
  selection,
  hoveredOpeningId,
  mmPerPx,
}: DimensionGuidesLayerProps) {
  const fontSize = Math.max(92, Math.min(210, 10.5 * mmPerPx));
  const strokeW = Math.max(1 * mmPerPx, 6);
  const tickHalf = Math.max(45, 5.5 * mmPerPx);

  const bounds = useMemo(() => {
    const nodes = Object.values(level.nodes);
    if (nodes.length === 0) return null;
    return polygonBounds(nodes.map((n) => ({ x: n.x, z: n.z })));
  }, [level.nodes]);

  const wallCenter = useMemo(() => {
    if (!bounds) return { x: 0, z: 0 };
    return {
      x: (bounds.minX + bounds.maxX) / 2,
      z: (bounds.minZ + bounds.maxZ) / 2,
    };
  }, [bounds]);

  // Active opening for clearance ticks
  const activeOpening = useMemo(() => {
    const opId =
      hoveredOpeningId ??
      (selection?.kind === 'opening' && selection.levelId === level.id ? selection.id : null);
    if (!opId) return null;
    return level.openings[opId] ?? null;
  }, [hoveredOpeningId, selection, level.id, level.openings]);

  const wallDims = useMemo(() => {
    const list: Array<{
      id: string;
      p1: Point2D;
      p2: Point2D;
      label: string;
      angleDeg: number;
      highlighted: boolean;
      offsetDir: { nx: number; nz: number };
    }> = [];

    for (const wall of Object.values(level.walls)) {
      const poly = wallPolygons[wall.id];
      if (!poly) continue;
      const len =
        dimensionRef === 'interior-clear' ? poly.interiorClearLengthMm : poly.centerlineLengthMm;
      if (len < 250) continue;

      const dir = getWallDirection(level, wall);
      const norm = getWallNormal(level, wall);
      const mid = {
        x: (poly.centerStart.x + poly.centerEnd.x) / 2,
        z: (poly.centerStart.z + poly.centerEnd.z) / 2,
      };

      // Place exterior/parapet/railing dimensions away from plan centroid
      const toOut = { x: mid.x - wallCenter.x, z: mid.z - wallCenter.z };
      const dot = toOut.x * norm.nx + toOut.z * norm.nz;
      const sign = dot >= 0 ? 1 : -1;
      const isSelected =
        selection?.kind === 'wall' &&
        selection.levelId === level.id &&
        selection.id === wall.id;

      // Skip tiny/cluttered interior wall labels unless selected
      if (wall.kind === 'interior' && !isSelected && len < 1000) continue;

      const dist = wall.thickness / 2 + (wall.kind === 'interior' ? 240 : 420);
      const offsetDir = { nx: norm.nx * sign, nz: norm.nz * sign };

      let p1: Point2D;
      let p2: Point2D;
      if (dimensionRef === 'interior-clear') {
        const innerA = sign >= 0 ? poly.startRight : poly.startLeft;
        const innerB = sign >= 0 ? poly.endRight : poly.endLeft;
        // Shift from the reference face outward along offsetDir
        const shift = wall.thickness + (wall.kind === 'interior' ? 240 : 420);
        p1 = { x: innerA.x + offsetDir.nx * shift, z: innerA.z + offsetDir.nz * shift };
        p2 = { x: innerB.x + offsetDir.nx * shift, z: innerB.z + offsetDir.nz * shift };
      } else {
        p1 = { x: poly.centerStart.x + offsetDir.nx * dist, z: poly.centerStart.z + offsetDir.nz * dist };
        p2 = { x: poly.centerEnd.x + offsetDir.nx * dist, z: poly.centerEnd.z + offsetDir.nz * dist };
      }

      let angleDeg = (Math.atan2(dir.dz, dir.dx) * 180) / Math.PI;
      if (angleDeg > 90 || angleDeg <= -90) angleDeg += 180;

      list.push({
        id: wall.id,
        p1,
        p2,
        label: formatLength(len, displayUnit),
        angleDeg,
        highlighted: isSelected,
        offsetDir,
      });
    }
    return list;
  }, [level, wallPolygons, dimensionRef, displayUnit, selection, wallCenter]);

  // Overall bounding span outside the building
  const overallMargin = Math.max(920, 42 * mmPerPx);

  return (
    <g className="ds-layer-dimensions" pointerEvents="none">
      {/* Individual wall dimension lines */}
      {wallDims.map((dim) => (
        <DimensionLine
          key={dim.id}
          p1={dim.p1}
          p2={dim.p2}
          label={dim.label}
          angleDeg={dim.angleDeg}
          color={dim.highlighted ? '#2563EB' : '#64748B'}
          fontSize={fontSize}
          strokeW={dim.highlighted ? strokeW * 1.4 : strokeW}
          tickHalf={tickHalf}
        />
      ))}

      {/* Overall building span (top & left) */}
      {bounds && bounds.width > 400 && (
        <DimensionLine
          p1={{ x: bounds.minX, z: bounds.minZ - overallMargin }}
          p2={{ x: bounds.maxX, z: bounds.minZ - overallMargin }}
          label={formatLength(bounds.width, displayUnit)}
          angleDeg={0}
          color="#334155"
          fontSize={fontSize * 1.08}
          strokeW={strokeW * 1.2}
          tickHalf={tickHalf * 1.15}
        />
      )}
      {bounds && bounds.depth > 400 && (
        <DimensionLine
          p1={{ x: bounds.minX - overallMargin, z: bounds.minZ }}
          p2={{ x: bounds.minX - overallMargin, z: bounds.maxZ }}
          label={formatLength(bounds.depth, displayUnit)}
          angleDeg={-90}
          color="#334155"
          fontSize={fontSize * 1.08}
          strokeW={strokeW * 1.2}
          tickHalf={tickHalf * 1.15}
        />
      )}

      {/* Opening corner clearance ticks when selected or hovered */}
      {activeOpening && (() => {
        const wall = level.walls[activeOpening.wallId];
        if (!wall) return null;
        const start = level.nodes[wall.startNodeId];
        const end = level.nodes[wall.endNodeId];
        if (!start || !end) return null;
        const len = getWallLengthMm(level, wall);
        const dir = getWallDirection(level, wall);
        const norm = getWallNormal(level, wall);
        const offDist = wall.thickness / 2 + 260;

        const aStart = { x: start.x + norm.nx * offDist, z: start.z + norm.nz * offDist };
        const aOp0 = {
          x: start.x + dir.dx * activeOpening.offsetMm + norm.nx * offDist,
          z: start.z + dir.dz * activeOpening.offsetMm + norm.nz * offDist,
        };
        const aOp1 = {
          x: start.x + dir.dx * (activeOpening.offsetMm + activeOpening.width) + norm.nx * offDist,
          z: start.z + dir.dz * (activeOpening.offsetMm + activeOpening.width) + norm.nz * offDist,
        };
        const aEnd = { x: end.x + norm.nx * offDist, z: end.z + norm.nz * offDist };

        let angleDeg = (Math.atan2(dir.dz, dir.dx) * 180) / Math.PI;
        if (angleDeg > 90 || angleDeg <= -90) angleDeg += 180;

        const leftClr = Math.round(activeOpening.offsetMm);
        const rightClr = Math.round(len - (activeOpening.offsetMm + activeOpening.width));

        return (
          <g>
            {leftClr > 50 && (
              <DimensionLine
                p1={aStart}
                p2={aOp0}
                label={formatLength(leftClr, displayUnit)}
                angleDeg={angleDeg}
                color="#2563EB"
                fontSize={fontSize * 0.92}
                strokeW={strokeW * 1.3}
                tickHalf={tickHalf}
              />
            )}
            {rightClr > 50 && (
              <DimensionLine
                p1={aOp1}
                p2={aEnd}
                label={formatLength(rightClr, displayUnit)}
                angleDeg={angleDeg}
                color="#2563EB"
                fontSize={fontSize * 0.92}
                strokeW={strokeW * 1.3}
                tickHalf={tickHalf}
              />
            )}
          </g>
        );
      })()}
    </g>
  );
}

interface DimensionLineProps {
  p1: Point2D;
  p2: Point2D;
  label: string;
  angleDeg: number;
  color: string;
  fontSize: number;
  strokeW: number;
  tickHalf: number;
}

function DimensionLine({
  p1,
  p2,
  label,
  angleDeg,
  color,
  fontSize,
  strokeW,
  tickHalf,
}: DimensionLineProps) {
  const mx = (p1.x + p2.x) / 2;
  const mz = (p1.z + p2.z) / 2;
  const dx = p2.x - p1.x;
  const dz = p2.z - p1.z;
  const len = Math.hypot(dx, dz);
  if (len < 120) return null;

  const ux = dx / len;
  const uz = dz / len;
  const nx = -uz;
  const nz = ux;

  // 45° architectural tick vector
  const tx = (ux + nx) * 0.707 * tickHalf;
  const tz = (uz + nz) * 0.707 * tickHalf;

  const pillW = Math.max(label.length * fontSize * 0.62, fontSize * 2.4);
  const pillH = fontSize * 1.38;

  return (
    <g>
      <line x1={p1.x} y1={p1.z} x2={p2.x} y2={p2.z} stroke={color} strokeWidth={strokeW} />
      {/* 45° slash ticks */}
      <line
        x1={p1.x - tx}
        y1={p1.z - tz}
        x2={p1.x + tx}
        y2={p1.z + tz}
        stroke={color}
        strokeWidth={strokeW * 1.3}
      />
      <line
        x1={p2.x - tx}
        y1={p2.z - tz}
        x2={p2.x + tx}
        y2={p2.z + tz}
        stroke={color}
        strokeWidth={strokeW * 1.3}
      />
      <g transform={`translate(${mx}, ${mz}) rotate(${angleDeg})`}>
        <rect
          x={-pillW / 2}
          y={-pillH / 2}
          width={pillW}
          height={pillH}
          rx={pillH * 0.25}
          fill="#F8FAFC"
          fillOpacity={0.94}
        />
        <text
          x={0}
          y={fontSize * 0.34}
          textAnchor="middle"
          fontSize={fontSize}
          fontWeight={600}
          fill={color}
          style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
        >
          {label}
        </text>
      </g>
    </g>
  );
}
