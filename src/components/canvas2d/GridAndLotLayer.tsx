'use client';

import React, { useMemo } from 'react';
import { formatLength, getGridStepMm } from '@/core/units';
import type { DisplayUnit, LotConfig } from '@/types/project';
import type { ViewBoxState } from './types';

interface GridAndLotLayerProps {
  viewBox: ViewBoxState;
  displayUnit: DisplayUnit;
  gridSnapMm: number;
  lot: LotConfig;
  showLot: boolean;
  mmPerPx: number;
}

export function GridAndLotLayer({
  viewBox,
  displayUnit,
  gridSnapMm,
  lot,
  showLot,
  mmPerPx,
}: GridAndLotLayerProps) {
  const { minorMm, majorMm } = useMemo(
    () => getGridStepMm(displayUnit, gridSnapMm),
    [displayUnit, gridSnapMm],
  );

  // Adaptive decimation so grid never turns into a solid gray wall when zoomed far out
  const minorPx = minorMm / Math.max(mmPerPx, 0.01);
  const majorPx = majorMm / Math.max(mmPerPx, 0.01);

  const showMinor = minorPx >= 9;
  const effectiveMajorMm = majorPx < 24 ? majorMm * 5 : majorMm;
  const showMajor = effectiveMajorMm / Math.max(mmPerPx, 0.01) >= 18;

  const pad = Math.max(minorMm, effectiveMajorMm) * 2;
  const rectX = viewBox.minX - pad;
  const rectZ = viewBox.minZ - pad;
  const rectW = viewBox.width + pad * 2;
  const rectH = viewBox.height + pad * 2;

  const patternIdMinor = `ds-grid-minor-${minorMm}`;
  const patternIdMajor = `ds-grid-major-${effectiveMajorMm}`;

  const strokeMinor = Math.max(0.5 * mmPerPx, 1);
  const strokeMajor = Math.max(1.0 * mmPerPx, 2);

  // Lot centered at (0, 0) in world XZ coordinates
  const lotLeft = -lot.width / 2;
  const lotTop = -lot.depth / 2;
  const setbackLeft = lotLeft + lot.setbackSides;
  const setbackRight = lotLeft + lot.width - lot.setbackSides;
  const setbackRearTop = lotTop + lot.setbackRear;
  const setbackFrontBottom = lotTop + lot.depth - lot.setbackFront;
  const buildableW = Math.max(0, setbackRight - setbackLeft);
  const buildableD = Math.max(0, setbackFrontBottom - setbackRearTop);

  const fontSize = Math.max(10 * mmPerPx, 110);
  const smallFontSize = Math.max(9 * mmPerPx, 95);
  const dashLot = `${8 * mmPerPx} ${5 * mmPerPx}`;
  const dashSetback = `${6 * mmPerPx} ${4 * mmPerPx}`;

  return (
    <g className="ds-layer-grid-lot" pointerEvents="none">
      <defs>
        {showMinor && (
          <pattern
            id={patternIdMinor}
            width={minorMm}
            height={minorMm}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${minorMm} 0 L 0 0 0 ${minorMm}`}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth={strokeMinor}
            />
          </pattern>
        )}
        {showMajor && (
          <pattern
            id={patternIdMajor}
            width={effectiveMajorMm}
            height={effectiveMajorMm}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${effectiveMajorMm} 0 L 0 0 0 ${effectiveMajorMm}`}
              fill="none"
              stroke="#CBD5E1"
              strokeWidth={strokeMajor}
            />
          </pattern>
        )}
      </defs>

      {/* Drafting board paper fill */}
      <rect x={rectX} y={rectZ} width={rectW} height={rectH} fill="#F8FAFC" />

      {/* Adaptive minor & major grids */}
      {showMinor && (
        <rect
          x={rectX}
          y={rectZ}
          width={rectW}
          height={rectH}
          fill={`url(#${patternIdMinor})`}
        />
      )}
      {showMajor && (
        <rect
          x={rectX}
          y={rectZ}
          width={rectW}
          height={rectH}
          fill={`url(#${patternIdMajor})`}
          opacity={0.75}
        />
      )}

      {/* Subtle world origin crosshair */}
      <g opacity={0.55}>
        <line
          x1={-Math.max(400, 14 * mmPerPx)}
          y1={0}
          x2={Math.max(400, 14 * mmPerPx)}
          y2={0}
          stroke="#64748B"
          strokeWidth={1.2 * mmPerPx}
        />
        <line
          x1={0}
          y1={-Math.max(400, 14 * mmPerPx)}
          x2={0}
          y2={Math.max(400, 14 * mmPerPx)}
          stroke="#64748B"
          strokeWidth={1.2 * mmPerPx}
        />
        <circle
          cx={0}
          cy={0}
          r={Math.max(60, 3 * mmPerPx)}
          fill="none"
          stroke="#64748B"
          strokeWidth={1 * mmPerPx}
        />
      </g>

      {/* Lot boundary & setback lines */}
      {showLot && lot.visible && (
        <g className="ds-lot-boundary">
          {/* Very soft lawn/site tint */}
          <rect
            x={lotLeft}
            y={lotTop}
            width={lot.width}
            height={lot.depth}
            fill={lot.groundMaterial?.color || '#7FA663'}
            fillOpacity={0.07}
            stroke="#334155"
            strokeWidth={1.8 * mmPerPx}
            strokeDasharray={dashLot}
          />

          {/* Buildable setback envelope */}
          {buildableW > 0 && buildableD > 0 && (
            <rect
              x={setbackLeft}
              y={setbackRearTop}
              width={buildableW}
              height={buildableD}
              fill="#FFFFFF"
              fillOpacity={0.35}
              stroke="#0284C7"
              strokeOpacity={0.55}
              strokeWidth={1.2 * mmPerPx}
              strokeDasharray={dashSetback}
            />
          )}

          {/* Lot overall dimension header */}
          <text
            x={0}
            y={lotTop - 8 * mmPerPx}
            textAnchor="middle"
            fontSize={fontSize}
            fontWeight={600}
            fill="#475569"
            style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
          >
            LOT {formatLength(lot.width, displayUnit)} × {formatLength(lot.depth, displayUnit)}
          </text>

          {/* Rear label (-Z) */}
          {lot.setbackRear > 0 && (
            <text
              x={0}
              y={lotTop + lot.setbackRear / 2 + smallFontSize * 0.35}
              textAnchor="middle"
              fontSize={smallFontSize}
              fill="#0369A1"
              opacity={0.78}
            >
              Rear Setback {formatLength(lot.setbackRear, displayUnit)}
            </text>
          )}

          {/* Front label (+Z) */}
          {lot.setbackFront > 0 && (
            <text
              x={0}
              y={lotTop + lot.depth - lot.setbackFront / 2 + smallFontSize * 0.35}
              textAnchor="middle"
              fontSize={smallFontSize}
              fill="#0369A1"
              opacity={0.78}
            >
              Front Setback {formatLength(lot.setbackFront, displayUnit)}
            </text>
          )}

          {/* Side setback labels */}
          {lot.setbackSides > 0 && (
            <>
              <text
                x={lotLeft + lot.setbackSides / 2}
                y={0}
                textAnchor="middle"
                fontSize={smallFontSize}
                fill="#0369A1"
                opacity={0.72}
                transform={`rotate(-90 ${lotLeft + lot.setbackSides / 2} 0)`}
              >
                Side {formatLength(lot.setbackSides, displayUnit)}
              </text>
              <text
                x={lotLeft + lot.width - lot.setbackSides / 2}
                y={0}
                textAnchor="middle"
                fontSize={smallFontSize}
                fill="#0369A1"
                opacity={0.72}
                transform={`rotate(90 ${lotLeft + lot.width - lot.setbackSides / 2} 0)`}
              >
                Side {formatLength(lot.setbackSides, displayUnit)}
              </text>
            </>
          )}
        </g>
      )}
    </g>
  );
}
