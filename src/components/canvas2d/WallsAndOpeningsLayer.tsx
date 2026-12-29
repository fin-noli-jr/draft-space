'use client';

import React, { useMemo } from 'react';
import { getWallLengthMm, getWallDirection, getWallNormal } from '@/core/geometry';
import type { WallPolygon2D } from '@/core/geometry';
import type { Level, WallKind, WallOpening, WallSegment } from '@/types/project';
import type { SelectionRef, ToolMode } from '@/types/editor';
import { polygonToPointsAttr } from './types';

interface WallsAndOpeningsLayerProps {
  level: Level;
  wallPolygons: Record<string, WallPolygon2D>;
  selection: SelectionRef | null;
  toolMode: ToolMode;
  mmPerPx: number;
  hoveredNodeId: string | null;
  hoveredWallId: string | null;
  hoveredOpeningId: string | null;
  onWallPointerDown: (e: React.PointerEvent, wall: WallSegment) => void;
  onNodePointerDown: (e: React.PointerEvent, nodeId: string) => void;
  onOpeningPointerDown: (e: React.PointerEvent, opening: WallOpening) => void;
  onHoverWall: (wallId: string | null) => void;
  onHoverNode: (nodeId: string | null) => void;
  onHoverOpening: (openingId: string | null) => void;
}

function getWallStyle(kind: WallKind, selected: boolean, hovered: boolean) {
  if (selected) {
    return {
      fill: '#BFDBFE',
      stroke: '#2563EB',
      opacity: 1,
    };
  }
  switch (kind) {
    case 'exterior':
      return {
        fill: hovered ? '#334155' : '#1E293B',
        stroke: hovered ? '#2563EB' : '#0F172A',
        opacity: 1,
      };
    case 'interior':
      return {
        fill: hovered ? '#475569' : '#334155',
        stroke: hovered ? '#2563EB' : '#1E293B',
        opacity: 1,
      };
    case 'parapet':
      return {
        fill: hovered ? '#94A3B8' : '#64748B',
        stroke: hovered ? '#2563EB' : '#334155',
        opacity: 0.95,
      };
    case 'railing':
      return {
        fill: '#BAE6FD',
        stroke: hovered ? '#2563EB' : '#0284C7',
        opacity: 0.85,
      };
  }
}

export function WallsAndOpeningsLayer({
  level,
  wallPolygons,
  selection,
  toolMode,
  mmPerPx,
  hoveredNodeId,
  hoveredWallId,
  hoveredOpeningId,
  onWallPointerDown,
  onNodePointerDown,
  onOpeningPointerDown,
  onHoverWall,
  onHoverNode,
  onHoverOpening,
}: WallsAndOpeningsLayerProps) {
  const isSelectMode = toolMode === 'select';

  const walls = useMemo(() => Object.values(level.walls), [level.walls]);
  const openingsByWall = useMemo(() => {
    const map: Record<string, WallOpening[]> = {};
    for (const op of Object.values(level.openings)) {
      if (!map[op.wallId]) map[op.wallId] = [];
      map[op.wallId].push(op);
    }
    return map;
  }, [level.openings]);

  // Draw interior/railing walls first, then exterior/parapet walls crisp on top
  const sortedWalls = useMemo(() => {
    const order: Record<WallKind, number> = {
      railing: 0,
      interior: 1,
      parapet: 2,
      exterior: 3,
    };
    return [...walls].sort((a, b) => order[a.kind] - order[b.kind]);
  }, [walls]);

  const outlineStrokeW = Math.max(0.9 * mmPerPx, 6);
  const selectedStrokeW = Math.max(2 * mmPerPx, 12);
  const showNodeHandles = isSelectMode || toolMode === 'draw-wall' || toolMode === 'draw-rect-room';
  const nodeRadius = Math.max(48, Math.min(130, 5.2 * mmPerPx));

  return (
    <g className="ds-layer-walls-openings">
      {/* Wall bodies */}
      {sortedWalls.map((wall) => {
        const poly = wallPolygons[wall.id];
        if (!poly) return null;

        const isSelected =
          selection?.kind === 'wall' &&
          selection.levelId === level.id &&
          selection.id === wall.id;
        const isHovered = hoveredWallId === wall.id;
        const style = getWallStyle(wall.kind, isSelected, isHovered);

        const wallOps = openingsByWall[wall.id] ?? [];

        return (
          <g key={wall.id}>
            <polygon
              points={polygonToPointsAttr([
                poly.startLeft,
                poly.endLeft,
                poly.endRight,
                poly.startRight,
              ])}
              fill={style.fill}
              fillOpacity={style.opacity}
              stroke={style.stroke}
              strokeWidth={isSelected ? selectedStrokeW : outlineStrokeW}
              strokeLinejoin="miter"
              style={{
                cursor: isSelectMode ? 'move' : toolMode === 'place-opening' ? 'crosshair' : 'default',
              }}
              onPointerEnter={() => onHoverWall(wall.id)}
              onPointerLeave={() => onHoverWall(null)}
              onPointerDown={(e) => {
                if (!isSelectMode || e.button !== 0) return;
                e.stopPropagation();
                onWallPointerDown(e, wall);
              }}
            />

            {/* Parapet subtle inner double-line cap */}
            {wall.kind === 'parapet' && (
              <line
                x1={poly.centerStart.x}
                y1={poly.centerStart.z}
                x2={poly.centerEnd.x}
                y2={poly.centerEnd.z}
                stroke={isSelected ? '#1D4ED8' : '#E2E8F0'}
                strokeWidth={Math.max(1 * mmPerPx, 8)}
                strokeOpacity={0.7}
                pointerEvents="none"
              />
            )}

            {/* Railing crisp glass/rail core */}
            {wall.kind === 'railing' && (
              <line
                x1={poly.centerStart.x}
                y1={poly.centerStart.z}
                x2={poly.centerEnd.x}
                y2={poly.centerEnd.z}
                stroke={isSelected ? '#1D4ED8' : '#0369A1'}
                strokeWidth={Math.max(1.2 * mmPerPx, 10)}
                pointerEvents="none"
              />
            )}

            {/* Hosted openings */}
            {wallOps.map((opening) => (
              <OpeningGlyph2D
                key={opening.id}
                level={level}
                wall={wall}
                opening={opening}
                isSelected={
                  selection?.kind === 'opening' &&
                  selection.levelId === level.id &&
                  selection.id === opening.id
                }
                isHovered={hoveredOpeningId === opening.id}
                isSelectMode={isSelectMode}
                mmPerPx={mmPerPx}
                onPointerDown={onOpeningPointerDown}
                onHover={onHoverOpening}
              />
            ))}
          </g>
        );
      })}

      {/* Wall endpoint node handles (visible for clean dragging/snapping) */}
      {showNodeHandles &&
        Object.values(level.nodes).map((node) => {
          const isSelected =
            selection?.kind === 'node' &&
            selection.levelId === level.id &&
            selection.id === node.id;
          const isHovered = hoveredNodeId === node.id;
          const visible = isSelected || isHovered || toolMode === 'draw-wall';
          return (
            <circle
              key={node.id}
              cx={node.x}
              cy={node.z}
              r={isSelected || isHovered ? nodeRadius * 1.25 : nodeRadius * 0.85}
              fill={isSelected ? '#2563EB' : isHovered ? '#3B82F6' : '#FFFFFF'}
              fillOpacity={visible ? 1 : 0.01}
              stroke={isSelected ? '#1E3A8A' : '#2563EB'}
              strokeOpacity={visible ? 1 : 0.01}
              strokeWidth={Math.max(1.4 * mmPerPx, 8)}
              style={{ cursor: isSelectMode ? 'grab' : 'crosshair' }}
              onPointerEnter={() => onHoverNode(node.id)}
              onPointerLeave={() => onHoverNode(null)}
              onPointerDown={(e) => {
                if (!isSelectMode || e.button !== 0) return;
                e.stopPropagation();
                onNodePointerDown(e, node.id);
              }}
            />
          );
        })}
    </g>
  );
}

interface OpeningGlyph2DProps {
  level: Level;
  wall: WallSegment;
  opening: WallOpening;
  isSelected: boolean;
  isHovered: boolean;
  isSelectMode: boolean;
  mmPerPx: number;
  onPointerDown: (e: React.PointerEvent, opening: WallOpening) => void;
  onHover: (openingId: string | null) => void;
}

export function OpeningGlyph2D({
  level,
  wall,
  opening,
  isSelected,
  isHovered,
  isSelectMode,
  mmPerPx,
  onPointerDown,
  onHover,
}: OpeningGlyph2DProps) {
  const startNode = level.nodes[wall.startNodeId];
  const endNode = level.nodes[wall.endNodeId];
  if (!startNode || !endNode) return null;

  const wallLen = getWallLengthMm(level, wall);
  if (wallLen <= 0) return null;

  const dir = getWallDirection(level, wall);
  const norm = getWallNormal(level, wall);
  const halfT = wall.thickness / 2;

  const s0 = Math.max(0, opening.offsetMm);
  const s1 = Math.min(wallLen, opening.offsetMm + opening.width);
  const w = s1 - s0;
  if (w <= 0) return null;

  // Opening centerline endpoints
  const p0 = { x: startNode.x + dir.dx * s0, z: startNode.z + dir.dz * s0 };
  const p1 = { x: startNode.x + dir.dx * s1, z: startNode.z + dir.dz * s1 };

  // Clear mask corners spanning wall thickness (+ tiny buffer to cover wall stroke)
  const maskT = halfT + Math.max(8, 1.2 * mmPerPx);
  const c0L = { x: p0.x + norm.nx * maskT, z: p0.z + norm.nz * maskT };
  const c1L = { x: p1.x + norm.nx * maskT, z: p1.z + norm.nz * maskT };
  const c1R = { x: p1.x - norm.nx * maskT, z: p1.z - norm.nz * maskT };
  const c0R = { x: p0.x - norm.nx * maskT, z: p0.z - norm.nz * maskT };

  // Jamb corners exactly on wall faces
  const j0L = { x: p0.x + norm.nx * halfT, z: p0.z + norm.nz * halfT };
  const j1L = { x: p1.x + norm.nx * halfT, z: p1.z + norm.nz * halfT };
  const j1R = { x: p1.x - norm.nx * halfT, z: p1.z - norm.nz * halfT };
  const j0R = { x: p0.x - norm.nx * halfT, z: p0.z - norm.nz * halfT };

  const accent = isSelected ? '#2563EB' : isHovered ? '#3B82F6' : '#0F172A';
  const strokeThin = Math.max(1.1 * mmPerPx, 8);
  const strokeLeaf = Math.max(2 * mmPerPx, 16);
  const swingSign = opening.swingSide === 'left' ? 1 : -1;

  // Hinge geometry helpers
  const renderSingleDoor = () => {
    const hingeBase = opening.hingeEnd === 'start' ? p0 : p1;
    const otherBase = opening.hingeEnd === 'start' ? p1 : p0;
    const hinge = {
      x: hingeBase.x + norm.nx * halfT * swingSign,
      z: hingeBase.z + norm.nz * halfT * swingSign,
    };
    const closedTip = {
      x: otherBase.x + norm.nx * halfT * swingSign,
      z: otherBase.z + norm.nz * halfT * swingSign,
    };
    const openTip = {
      x: hinge.x + norm.nx * w * swingSign,
      z: hinge.z + norm.nz * w * swingSign,
    };

    // Sweep flag determined by cross product of (closedTip - hinge) x (openTip - hinge)
    const vx = closedTip.x - hinge.x;
    const vz = closedTip.z - hinge.z;
    const wx = openTip.x - hinge.x;
    const wz = openTip.z - hinge.z;
    const sweepFlag = vx * wz - vz * wx > 0 ? 1 : 0;

    return (
      <g>
        {/* 90-degree swing arc */}
        <path
          d={`M ${closedTip.x} ${closedTip.z} A ${w} ${w} 0 0 ${sweepFlag} ${openTip.x} ${openTip.z}`}
          fill="none"
          stroke={isSelected ? '#2563EB' : '#64748B'}
          strokeWidth={strokeThin}
          strokeDasharray={`${4 * mmPerPx} ${3 * mmPerPx}`}
        />
        {/* Door leaf */}
        <line
          x1={hinge.x}
          y1={hinge.z}
          x2={openTip.x}
          y2={openTip.z}
          stroke={isSelected ? '#1D4ED8' : opening.panelMaterial?.color || '#7D5A40'}
          strokeWidth={strokeLeaf}
          strokeLinecap="square"
        />
        <line
          x1={hinge.x}
          y1={hinge.z}
          x2={openTip.x}
          y2={openTip.z}
          stroke={accent}
          strokeWidth={strokeThin * 0.65}
          strokeLinecap="square"
        />
      </g>
    );
  };

  const renderDoubleDoor = () => {
    const hw = w / 2;
    const mid = { x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2 };
    const midFace = {
      x: mid.x + norm.nx * halfT * swingSign,
      z: mid.z + norm.nz * halfT * swingSign,
    };

    const leaves = [
      { base: p0, closed: midFace },
      { base: p1, closed: midFace },
    ];

    return (
      <g>
        {leaves.map((leaf, idx) => {
          const hinge = {
            x: leaf.base.x + norm.nx * halfT * swingSign,
            z: leaf.base.z + norm.nz * halfT * swingSign,
          };
          const openTip = {
            x: hinge.x + norm.nx * hw * swingSign,
            z: hinge.z + norm.nz * hw * swingSign,
          };
          const vx = leaf.closed.x - hinge.x;
          const vz = leaf.closed.z - hinge.z;
          const wx = openTip.x - hinge.x;
          const wz = openTip.z - hinge.z;
          const sweepFlag = vx * wz - vz * wx > 0 ? 1 : 0;

          return (
            <g key={idx}>
              <path
                d={`M ${leaf.closed.x} ${leaf.closed.z} A ${hw} ${hw} 0 0 ${sweepFlag} ${openTip.x} ${openTip.z}`}
                fill="none"
                stroke={isSelected ? '#2563EB' : '#64748B'}
                strokeWidth={strokeThin}
                strokeDasharray={`${4 * mmPerPx} ${3 * mmPerPx}`}
              />
              <line
                x1={hinge.x}
                y1={hinge.z}
                x2={openTip.x}
                y2={openTip.z}
                stroke={isSelected ? '#1D4ED8' : opening.panelMaterial?.color || '#7D5A40'}
                strokeWidth={strokeLeaf}
              />
            </g>
          );
        })}
      </g>
    );
  };

  const renderSlidingDoor = () => {
    const mid = { x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2 };
    const off = halfT * 0.35;
    return (
      <g>
        {/* Outer track lines */}
        <line x1={j0L.x} y1={j0L.z} x2={j1L.x} y2={j1L.z} stroke={accent} strokeWidth={strokeThin * 0.7} />
        <line x1={j0R.x} y1={j0R.z} x2={j1R.x} y2={j1R.z} stroke={accent} strokeWidth={strokeThin * 0.7} />
        {/* Two offset overlapping glass panels */}
        <line
          x1={p0.x + norm.nx * off}
          y1={p0.z + norm.nz * off}
          x2={mid.x + dir.dx * Math.min(40, w * 0.08) + norm.nx * off}
          y2={mid.z + dir.dz * Math.min(40, w * 0.08) + norm.nz * off}
          stroke={isSelected ? '#2563EB' : '#0284C7'}
          strokeWidth={strokeLeaf * 0.85}
        />
        <line
          x1={mid.x - dir.dx * Math.min(40, w * 0.08) - norm.nx * off}
          y1={mid.z - dir.dz * Math.min(40, w * 0.08) - norm.nz * off}
          x2={p1.x - norm.nx * off}
          y2={p1.z - norm.nz * off}
          stroke={isSelected ? '#2563EB' : '#0284C7'}
          strokeWidth={strokeLeaf * 0.85}
        />
      </g>
    );
  };

  const renderArchway = () => (
    <g>
      <line
        x1={j0L.x}
        y1={j0L.z}
        x2={j1L.x}
        y2={j1L.z}
        stroke={isSelected ? '#2563EB' : '#64748B'}
        strokeWidth={strokeThin}
        strokeDasharray={`${5 * mmPerPx} ${4 * mmPerPx}`}
      />
      <line
        x1={j0R.x}
        y1={j0R.z}
        x2={j1R.x}
        y2={j1R.z}
        stroke={isSelected ? '#2563EB' : '#64748B'}
        strokeWidth={strokeThin}
        strokeDasharray={`${5 * mmPerPx} ${4 * mmPerPx}`}
      />
    </g>
  );

  const renderWindow = (isPicture: boolean) => {
    const glassOffset = halfT * 0.24;
    return (
      <g>
        {/* Sill outline */}
        <line x1={j0L.x} y1={j0L.z} x2={j1L.x} y2={j1L.z} stroke={accent} strokeWidth={strokeThin} />
        <line x1={j0R.x} y1={j0R.z} x2={j1R.x} y2={j1R.z} stroke={accent} strokeWidth={strokeThin} />
        {/* Glazing lines */}
        <line
          x1={p0.x + norm.nx * glassOffset}
          y1={p0.z + norm.nz * glassOffset}
          x2={p1.x + norm.nx * glassOffset}
          y2={p1.z + norm.nz * glassOffset}
          stroke={isSelected ? '#2563EB' : '#0284C7'}
          strokeWidth={strokeThin * 1.15}
        />
        <line
          x1={p0.x - norm.nx * glassOffset}
          y1={p0.z - norm.nz * glassOffset}
          x2={p1.x - norm.nx * glassOffset}
          y2={p1.z - norm.nz * glassOffset}
          stroke={isSelected ? '#2563EB' : '#0284C7'}
          strokeWidth={strokeThin * 1.15}
        />
        {/* Center mullion on casement window */}
        {!isPicture && (
          <line
            x1={(j0L.x + j1L.x) / 2}
            y1={(j0L.z + j1L.z) / 2}
            x2={(j0R.x + j1R.x) / 2}
            y2={(j0R.z + j1R.z) / 2}
            stroke={accent}
            strokeWidth={strokeThin}
          />
        )}
      </g>
    );
  };

  return (
    <g
      style={{ cursor: isSelectMode ? 'ew-resize' : 'default' }}
      onPointerEnter={() => onHover(opening.id)}
      onPointerLeave={() => onHover(null)}
      onPointerDown={(e) => {
        if (!isSelectMode || e.button !== 0) return;
        e.stopPropagation();
        onPointerDown(e, opening);
      }}
    >
      {/* Clear wall fill mask behind opening */}
      <polygon
        points={polygonToPointsAttr([c0L, c1L, c1R, c0R])}
        fill={isSelected ? '#DBEAFE' : '#F8FAFC'}
        stroke="none"
      />
      {/* End jamb caps */}
      <line x1={j0L.x} y1={j0L.z} x2={j0R.x} y2={j0R.z} stroke={accent} strokeWidth={strokeThin} />
      <line x1={j1L.x} y1={j1L.z} x2={j1R.x} y2={j1R.z} stroke={accent} strokeWidth={strokeThin} />

      {opening.kind === 'single-door' && renderSingleDoor()}
      {opening.kind === 'double-door' && renderDoubleDoor()}
      {opening.kind === 'sliding-door' && renderSlidingDoor()}
      {opening.kind === 'archway' && renderArchway()}
      {opening.kind === 'casement-window' && renderWindow(false)}
      {opening.kind === 'picture-window' && renderWindow(true)}
    </g>
  );
}
