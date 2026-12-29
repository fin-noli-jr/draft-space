'use client';

import React from 'react';
import { polygonBounds, polygonCentroid } from '@/core/geometry';
import type { DetectedRoom } from '@/core/geometry';
import { formatArea } from '@/core/units';
import type { DisplayUnit, FloorZone, Level } from '@/types/project';
import type { SelectionRef, ToolMode } from '@/types/editor';
import { polygonToPointsAttr } from './types';

interface RoomsAndZonesLayerProps {
  level: Level;
  rooms: DetectedRoom[];
  displayUnit: DisplayUnit;
  selection: SelectionRef | null;
  toolMode: ToolMode;
  mmPerPx: number;
  onSelectRoom: (cycleKey: string) => void;
  onSelectZone: (zoneId: string) => void;
}

export function RoomsAndZonesLayer({
  level,
  rooms,
  displayUnit,
  selection,
  toolMode,
  mmPerPx,
  onSelectRoom,
  onSelectZone,
}: RoomsAndZonesLayerProps) {
  const interactive = toolMode === 'select';
  const hatchPatternId = `ds-cutout-hatch-${level.id}`;
  const hatchSize = Math.max(120, Math.round(18 * mmPerPx));

  const zones = Object.values(level.floorZones);
  const regularZones = zones.filter((z) => !z.isCutout);
  const cutoutZones = zones.filter((z) => z.isCutout);

  const labelFontSize = Math.max(110, Math.min(260, 12.5 * mmPerPx));
  const areaFontSize = Math.max(92, Math.min(210, 10.5 * mmPerPx));

  return (
    <g className="ds-layer-rooms-zones">
      <defs>
        <pattern
          id={hatchPatternId}
          width={hatchSize}
          height={hatchSize}
          patternUnits="userSpaceOnUse"
        >
          <rect width={hatchSize} height={hatchSize} fill="#FEF2F2" fillOpacity={0.7} />
          <path
            d={`M 0 0 L ${hatchSize} ${hatchSize} M ${hatchSize} 0 L 0 ${hatchSize}`}
            stroke="#DC2626"
            strokeOpacity={0.35}
            strokeWidth={Math.max(1.2 * mmPerPx, 6)}
          />
        </pattern>
      </defs>

      {/* Detected rooms */}
      {rooms.map((room) => {
        const meta = level.roomMetas[room.cycleKey];
        const isSelected =
          selection?.kind === 'room' &&
          selection.levelId === level.id &&
          selection.id === room.cycleKey;
        const fillColor = meta?.floorMaterial?.color || (level.kind === 'rooftop' ? '#CBD5E1' : '#EDE9E0');
        const showLabel = meta?.showAreaLabel !== false;
        const roomName = meta?.name || (level.kind === 'rooftop' ? 'Deck Area' : 'Room');

        return (
          <g
            key={room.cycleKey}
            onPointerDown={(e) => {
              if (!interactive || e.button !== 0) return;
              e.stopPropagation();
              onSelectRoom(room.cycleKey);
            }}
            style={{ cursor: interactive ? 'pointer' : 'default' }}
          >
            <polygon
              points={polygonToPointsAttr(room.innerPolygon)}
              fill={fillColor}
              fillOpacity={isSelected ? 0.58 : 0.34}
              stroke={isSelected ? '#2563EB' : 'none'}
              strokeWidth={isSelected ? 2.2 * mmPerPx : 0}
            />
            {showLabel && room.netAreaMm2 > 50_000 && (
              <g pointerEvents="none">
                <text
                  x={room.centroid.x}
                  y={room.centroid.z - areaFontSize * 0.45}
                  textAnchor="middle"
                  fontSize={labelFontSize}
                  fontWeight={700}
                  fill={isSelected ? '#1D4ED8' : '#1E293B'}
                  paintOrder="stroke"
                  stroke="#F8FAFC"
                  strokeWidth={Math.max(3 * mmPerPx, 18)}
                  strokeLinejoin="round"
                >
                  {roomName}
                </text>
                <text
                  x={room.centroid.x}
                  y={room.centroid.z + areaFontSize * 0.9}
                  textAnchor="middle"
                  fontSize={areaFontSize}
                  fontWeight={500}
                  fill={isSelected ? '#1E40AF' : '#475569'}
                  paintOrder="stroke"
                  stroke="#F8FAFC"
                  strokeWidth={Math.max(2.5 * mmPerPx, 15)}
                  strokeLinejoin="round"
                  style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
                >
                  {formatArea(room.netAreaMm2, displayUnit)}
                  {room.cutoutAreaMm2 > 10_000 ? ' net' : ''}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Regular floor zones (patios, decks, material zones) */}
      {regularZones.map((zone) => (
        <FloorZoneShape
          key={zone.id}
          zone={zone}
          isSelected={
            selection?.kind === 'zone' &&
            selection.levelId === level.id &&
            selection.id === zone.id
          }
          hatchPatternId={hatchPatternId}
          interactive={interactive}
          mmPerPx={mmPerPx}
          labelFontSize={Math.max(85, areaFontSize * 0.9)}
          onSelect={onSelectZone}
        />
      ))}

      {/* Cutout stairwell voids (rendered above rooms & normal zones so always unmistakable) */}
      {cutoutZones.map((zone) => (
        <FloorZoneShape
          key={zone.id}
          zone={zone}
          isSelected={
            selection?.kind === 'zone' &&
            selection.levelId === level.id &&
            selection.id === zone.id
          }
          hatchPatternId={hatchPatternId}
          interactive={interactive}
          mmPerPx={mmPerPx}
          labelFontSize={Math.max(85, areaFontSize * 0.9)}
          onSelect={onSelectZone}
        />
      ))}
    </g>
  );
}

interface FloorZoneShapeProps {
  zone: FloorZone;
  isSelected: boolean;
  hatchPatternId: string;
  interactive: boolean;
  mmPerPx: number;
  labelFontSize: number;
  onSelect: (zoneId: string) => void;
}

function FloorZoneShape({
  zone,
  isSelected,
  hatchPatternId,
  interactive,
  mmPerPx,
  labelFontSize,
  onSelect,
}: FloorZoneShapeProps) {
  if (zone.points.length < 3) return null;
  const centroid = polygonCentroid(zone.points);
  const bounds = polygonBounds(zone.points);
  const showText = bounds.width > 500 && bounds.depth > 350;

  if (zone.isCutout) {
    return (
      <g
        onPointerDown={(e) => {
          if (!interactive || e.button !== 0) return;
          e.stopPropagation();
          onSelect(zone.id);
        }}
        style={{ cursor: interactive ? 'pointer' : 'default' }}
      >
        <polygon
          points={polygonToPointsAttr(zone.points)}
          fill={`url(#${hatchPatternId})`}
          stroke={isSelected ? '#2563EB' : '#DC2626'}
          strokeWidth={isSelected ? 2.4 * mmPerPx : 1.5 * mmPerPx}
          strokeDasharray={`${5 * mmPerPx} ${3 * mmPerPx}`}
        />
        {/* Crisp architectural diagonal X across opening */}
        <line
          x1={bounds.minX}
          y1={bounds.minZ}
          x2={bounds.maxX}
          y2={bounds.maxZ}
          stroke="#DC2626"
          strokeOpacity={0.35}
          strokeWidth={Math.max(1 * mmPerPx, 5)}
          pointerEvents="none"
        />
        <line
          x1={bounds.maxX}
          y1={bounds.minZ}
          x2={bounds.minX}
          y2={bounds.maxZ}
          stroke="#DC2626"
          strokeOpacity={0.35}
          strokeWidth={Math.max(1 * mmPerPx, 5)}
          pointerEvents="none"
        />
        {showText && (
          <text
            x={centroid.x}
            y={centroid.z + labelFontSize * 0.35}
            textAnchor="middle"
            fontSize={labelFontSize}
            fontWeight={700}
            fill={isSelected ? '#1D4ED8' : '#B91C1C'}
            paintOrder="stroke"
            stroke="#FFFFFF"
            strokeWidth={Math.max(3 * mmPerPx, 16)}
            strokeLinejoin="round"
            pointerEvents="none"
          >
            {zone.name || 'OPEN TO BELOW'}
          </text>
        )}
      </g>
    );
  }

  return (
    <g
      onPointerDown={(e) => {
        if (!interactive || e.button !== 0) return;
        e.stopPropagation();
        onSelect(zone.id);
      }}
      style={{ cursor: interactive ? 'pointer' : 'default' }}
    >
      <polygon
        points={polygonToPointsAttr(zone.points)}
        fill={zone.material?.color || '#C8A37A'}
        fillOpacity={isSelected ? 0.45 : 0.25}
        stroke={isSelected ? '#2563EB' : '#64748B'}
        strokeWidth={isSelected ? 2.2 * mmPerPx : 1.2 * mmPerPx}
        strokeDasharray={`${6 * mmPerPx} ${3 * mmPerPx}`}
      />
      {showText && (
        <text
          x={centroid.x}
          y={centroid.z + labelFontSize * 0.35}
          textAnchor="middle"
          fontSize={labelFontSize}
          fontWeight={600}
          fill={isSelected ? '#1D4ED8' : '#475569'}
          paintOrder="stroke"
          stroke="#F8FAFC"
          strokeWidth={Math.max(2.5 * mmPerPx, 14)}
          strokeLinejoin="round"
          pointerEvents="none"
        >
          {zone.name}
        </text>
      )}
    </g>
  );
}
