import React, { useMemo } from 'react';
import * as THREE from 'three';
import { DEFAULT_MATERIALS } from '@/core/constants';
import type { AssetDefinition, AssetRender2DProps, AssetRender3DProps } from '@/types/assets';
import { lineProps, slotHex, SvgRect } from '../primitives2d';
import {
  BoxPart,
  CylinderPart,
  getBoolParam,
  getNumParam,
  getStrParam,
  mm,
  resolveSlot,
  SlotMaterial,
} from '../primitives3d';

/* -------------------------------------------------------------------------- */
/* 1. Straight Stairs                                                         */
/* -------------------------------------------------------------------------- */
const StraightStairs3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const treadMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.oakWood);
  const frameMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const railMat = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.metalBrushed);
  const handrailSide = getStrParam(params, 'handrail', 'both'); // 'none' | 'left' | 'right' | 'both'
  const openRisers = getBoolParam(params, 'openRisers', false);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const risers = Math.max(2, Math.round(height / 175));
  const stepH = h / risers;
  const treadD = d / risers;
  const treadThick = 0.04;

  const railSides: number[] =
    handrailSide === 'both'
      ? [-w / 2 + 0.03, w / 2 - 0.03]
      : handrailSide === 'left'
        ? [-w / 2 + 0.03]
        : handrailSide === 'right'
          ? [w / 2 - 0.03]
          : [];

  const slopeLen = Math.hypot(d, h);
  const slopeAngle = Math.atan2(h, d);

  return (
    <group>
      {/* Steps climbing from +Z (front/bottom) toward -Z (back/top) */}
      {Array.from({ length: risers }).map((_, i) => {
        const stepTop = (i + 1) * stepH;
        const cz = d / 2 - (i + 0.5) * treadD;
        return (
          <group key={i}>
            <BoxPart
              pos={[0, stepTop - treadThick / 2, cz]}
              size={[w, treadThick, treadD + 0.02]}
              material={treadMat}
            />
            {!openRisers && (
              <BoxPart
                pos={[0, (stepTop - treadThick) / 2, cz]}
                size={[w - 0.04, Math.max(0.01, stepTop - treadThick), treadD]}
                material={frameMat}
                shade={0.04}
              />
            )}
          </group>
        );
      })}

      {/* Side stringer beams */}
      {openRisers &&
        [-w / 2 + 0.035, w / 2 - 0.035].map((sx, idx) => (
          <BoxPart
            key={idx}
            pos={[sx, h / 2 - 0.07, 0]}
            size={[0.05, 0.16, slopeLen]}
            rot={[slopeAngle, 0, 0]}
            material={frameMat}
            solid
          />
        ))}

      {/* Handrails */}
      {railSides.map((rx, sIdx) => {
        const postCount = Math.max(2, Math.round(depth / 900) + 1);
        return (
          <group key={sIdx}>
            {Array.from({ length: postCount }).map((_, p) => {
              const t = p / (postCount - 1);
              const pz = d / 2 - t * d;
              const py = t * h;
              return (
                <BoxPart
                  key={p}
                  pos={[rx, py + 0.45, pz]}
                  size={[0.03, 0.9, 0.03]}
                  material={railMat}
                  solid
                />
              );
            })}
            <BoxPart
              pos={[rx, h / 2 + 0.9, 0]}
              size={[0.042, 0.042, slopeLen + 0.08]}
              rot={[slopeAngle, 0, 0]}
              material={railMat}
              solid
            />
          </group>
        );
      })}
    </group>
  );
};

const StraightStairs2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const fill = slotHex(materials, 'primary', '#C8A37A', 0.35);
  const steps = Math.max(4, Math.min(18, Math.round(depth / 260)));
  const stepD = depth / steps;

  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={fill} selected={selected} />
      {Array.from({ length: steps - 1 }).map((_, i) => {
        const y = -depth / 2 + (i + 1) * stepD;
        return (
          <line
            key={i}
            x1={-width / 2}
            y1={y}
            x2={width / 2}
            y2={y}
            {...lineProps(selected, 0.9, '#64748B')}
          />
        );
      })}
      {/* Up arrow from +depth/2 (bottom) toward -depth/2 (top) */}
      <line x1={0} y1={depth * 0.35} x2={0} y2={-depth * 0.35} {...lineProps(selected, 1.3, '#2563EB')} />
      <polyline
        points={`${-width * 0.16},${-depth * 0.22} 0,${-depth * 0.36} ${width * 0.16},${-depth * 0.22}`}
        fill="none"
        {...lineProps(selected, 1.3, '#2563EB')}
      />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. L-Shaped Stairs                                                         */
/* -------------------------------------------------------------------------- */
const LShapedStairs3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const treadMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.oakWood);
  const frameMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const railMat = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.metalBrushed);
  const turnDir = getStrParam(params, 'turnDirection', 'right') === 'left' ? -1 : 1;

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const flightW = Math.min(w * 0.48, d * 0.48, 1.05);
  const totalRisers = Math.max(4, Math.round(height / 175));
  const lowerRisers = Math.max(2, Math.floor(totalRisers * 0.52));
  const upperRisers = Math.max(2, totalRisers - lowerRisers);
  const landingH = (lowerRisers / totalRisers) * h;

  const lowerRun = Math.max(0.4, d - flightW);
  const lowerTread = lowerRun / lowerRisers;
  const upperRun = Math.max(0.4, w - flightW);
  const upperTread = upperRun / upperRisers;

  const lowerX = turnDir > 0 ? -w / 2 + flightW / 2 : w / 2 - flightW / 2;
  const landingZ = -d / 2 + flightW / 2;

  return (
    <group>
      {/* Lower flight climbing toward -Z */}
      {Array.from({ length: lowerRisers }).map((_, i) => {
        const top = ((i + 1) / lowerRisers) * landingH;
        const cz = d / 2 - (i + 0.5) * lowerTread;
        return (
          <group key={`l-${i}`}>
            <BoxPart pos={[lowerX, top - 0.02, cz]} size={[flightW, 0.04, lowerTread + 0.02]} material={treadMat} />
            <BoxPart pos={[lowerX, (top - 0.04) / 2, cz]} size={[flightW - 0.04, Math.max(0.01, top - 0.04), lowerTread]} material={frameMat} shade={0.05} />
          </group>
        );
      })}

      {/* Corner landing */}
      <BoxPart pos={[lowerX, landingH - 0.04, landingZ]} size={[flightW, 0.08, flightW]} material={treadMat} />
      <BoxPart pos={[lowerX, (landingH - 0.08) / 2, landingZ]} size={[flightW - 0.04, Math.max(0.02, landingH - 0.08), flightW - 0.04]} material={frameMat} />

      {/* Upper flight turning sideways from landing */}
      {Array.from({ length: upperRisers }).map((_, i) => {
        const top = landingH + ((i + 1) / upperRisers) * (h - landingH);
        const cx =
          turnDir > 0
            ? -w / 2 + flightW + (i + 0.5) * upperTread
            : w / 2 - flightW - (i + 0.5) * upperTread;
        return (
          <group key={`u-${i}`}>
            <BoxPart pos={[cx, top - 0.02, landingZ]} size={[upperTread + 0.02, 0.04, flightW]} material={treadMat} />
            <BoxPart pos={[cx, top - 0.09, landingZ]} size={[upperTread, 0.1, flightW - 0.06]} material={frameMat} solid />
          </group>
        );
      })}

      {/* Minimal outer guard rails */}
      <BoxPart
        pos={[lowerX - turnDir * (flightW / 2 - 0.025), landingH + 0.45, landingZ]}
        size={[0.03, 0.9, flightW]}
        material={railMat}
        opacity={0.95}
        solid
      />
      <BoxPart
        pos={[turnDir > 0 ? w / 2 - flightW / 2 : -w / 2 + flightW / 2, (landingH + h) / 2 + 0.9, -d / 2 + 0.03]}
        size={[upperRun, 0.04, 0.04]}
        rot={[0, 0, turnDir * Math.atan2(h - landingH, upperRun)]}
        material={railMat}
        solid
      />
    </group>
  );
};

const LShapedStairs2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, params, selected }) => {
  const fill = slotHex(materials, 'primary', '#C8A37A', 0.35);
  const turnDir = getStrParam(params, 'turnDirection', 'right') === 'left' ? -1 : 1;
  const fw = Math.min(width * 0.48, depth * 0.48, 1050);
  const lowerX = turnDir > 0 ? -width / 2 : width / 2 - fw;
  const upperX = turnDir > 0 ? -width / 2 + fw : -width / 2;
  const lowerRun = Math.max(200, depth - fw);
  const upperRun = Math.max(200, width - fw);
  const lowerSteps = Math.max(3, Math.round(lowerRun / 260));
  const upperSteps = Math.max(3, Math.round(upperRun / 260));

  return (
    <g>
      <SvgRect x={lowerX} y={-depth / 2} w={fw} h={depth} fill={fill} selected={selected} />
      <SvgRect x={upperX} y={-depth / 2} w={upperRun} h={fw} fill={fill} selected={selected} />
      {Array.from({ length: lowerSteps }).map((_, i) => {
        const y = depth / 2 - (i + 1) * (lowerRun / lowerSteps);
        return <line key={`l${i}`} x1={lowerX} y1={y} x2={lowerX + fw} y2={y} {...lineProps(selected, 0.9, '#64748B')} />;
      })}
      {Array.from({ length: upperSteps }).map((_, i) => {
        const x = upperX + (i + 1) * (upperRun / upperSteps);
        return <line key={`u${i}`} x1={x} y1={-depth / 2} x2={x} y2={-depth / 2 + fw} {...lineProps(selected, 0.9, '#64748B')} />;
      })}
      <polyline
        points={`${lowerX + fw / 2},${depth * 0.35} ${lowerX + fw / 2},${-depth / 2 + fw / 2} ${turnDir > 0 ? width * 0.35 : -width * 0.35},${-depth / 2 + fw / 2}`}
        fill="none"
        {...lineProps(selected, 1.3, '#2563EB')}
      />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Column                                                                  */
/* -------------------------------------------------------------------------- */
const Column3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const shaftMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.parapetConcrete);
  const trimMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.concreteDark);
  const shape = getStrParam(params, 'shape', 'square');
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const capH = Math.min(0.12, h * 0.08);
  const pad = Math.min(0.05, Math.min(w, d) * 0.14);

  if (shape === 'round') {
    const r = Math.min(w, d) / 2;
    return (
      <group>
        <CylinderPart pos={[0, capH / 2, 0]} rTop={r + pad} rBot={r + pad} height={capH} segments={24} material={trimMat} />
        <CylinderPart pos={[0, h / 2, 0]} rTop={r * 0.96} rBot={r} height={Math.max(0.05, h - capH * 2)} segments={24} material={shaftMat} solid={false} />
        <CylinderPart pos={[0, h - capH / 2, 0]} rTop={r + pad} rBot={r + pad} height={capH} segments={24} material={trimMat} />
      </group>
    );
  }

  return (
    <group>
      <BoxPart pos={[0, capH / 2, 0]} size={[w + pad, capH, d + pad]} material={trimMat} />
      <BoxPart pos={[0, h / 2, 0]} size={[w, Math.max(0.05, h - capH * 2), d]} material={shaftMat} />
      <BoxPart pos={[0, h - capH / 2, 0]} size={[w + pad, capH, d + pad]} material={trimMat} />
    </group>
  );
};

const Column2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, params, selected }) => {
  const fill = slotHex(materials, 'primary', '#DDD9D0');
  const shape = getStrParam(params, 'shape', 'square');
  if (shape === 'round') {
    return (
      <ellipse
        cx={0}
        cy={0}
        rx={width / 2}
        ry={depth / 2}
        fill={fill}
        {...lineProps(selected, 1.5)}
      />
    );
  }
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={fill} selected={selected} strokeWidth={1.5} />
      <line x1={-width / 2} y1={-depth / 2} x2={width / 2} y2={depth / 2} {...lineProps(selected, 0.9, '#64748B')} />
      <line x1={width / 2} y1={-depth / 2} x2={-width / 2} y2={depth / 2} {...lineProps(selected, 0.9, '#64748B')} />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Railing Segment                                                         */
/* -------------------------------------------------------------------------- */
const RailingSegment3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const frameMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.metalDark);
  const infillMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.glassRailing);
  const style = getStrParam(params, 'style', 'glass'); // 'glass' | 'vertical-bars' | 'cable'

  const w = mm(width);
  const d = Math.max(0.04, mm(depth));
  const h = mm(height);
  const postSize = Math.min(0.055, d * 0.85);
  const spans = Math.max(1, Math.ceil(width / 1500));
  const spanW = w / spans;

  return (
    <group>
      {/* Top & bottom rails */}
      <BoxPart pos={[0, h - 0.025, 0]} size={[w, 0.05, d]} material={frameMat} solid />
      <BoxPart pos={[0, 0.07, 0]} size={[w, 0.03, d * 0.7]} material={frameMat} solid />

      {/* Posts */}
      {Array.from({ length: spans + 1 }).map((_, i) => {
        const px = -w / 2 + i * spanW;
        return (
          <BoxPart
            key={`p-${i}`}
            pos={[px, h / 2, 0]}
            size={[postSize, h, postSize]}
            material={frameMat}
            solid
          />
        );
      })}

      {/* Infill panels */}
      {style === 'glass' &&
        Array.from({ length: spans }).map((_, i) => (
          <BoxPart
            key={`g-${i}`}
            pos={[-w / 2 + (i + 0.5) * spanW, h / 2 + 0.02, 0]}
            size={[Math.max(0.05, spanW - postSize - 0.02), Math.max(0.1, h - 0.16), 0.014]}
            material={{ preset: 'glass', color: infillMat.color }}
            opacity={0.42}
            transparent
            castShadow={false}
          />
        ))}

      {style === 'vertical-bars' &&
        Array.from({ length: Math.max(2, Math.floor(width / 110)) }).map((_, i, arr) => {
          const bx = -w / 2 + ((i + 0.5) / arr.length) * w;
          return (
            <BoxPart
              key={`b-${i}`}
              pos={[bx, h / 2 + 0.02, 0]}
              size={[0.016, Math.max(0.1, h - 0.14), 0.016]}
              material={frameMat}
              shade={0.08}
              solid
            />
          );
        })}

      {style === 'cable' &&
        Array.from({ length: Math.max(3, Math.floor((h - 0.2) / 0.12)) }).map((_, i, arr) => {
          const cy = 0.14 + (i / (arr.length - 1)) * (h - 0.24);
          return (
            <BoxPart
              key={`c-${i}`}
              pos={[0, cy, 0]}
              size={[w - postSize, 0.008, 0.008]}
              material={DEFAULT_MATERIALS.metalBrushed}
              solid
              castShadow={false}
            />
          );
        })}
    </group>
  );
};

const RailingSegment2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const fill = slotHex(materials, 'primary', '#2E343B');
  const h = Math.max(50, depth);
  const posts = Math.max(2, Math.ceil(width / 1500) + 1);
  return (
    <g>
      <SvgRect x={-width / 2} y={-h / 2} w={width} h={h} fill="#E2E8F0" selected={selected} />
      {Array.from({ length: posts }).map((_, i) => {
        const px = -width / 2 + (i / (posts - 1)) * width;
        return <rect key={i} x={px - 28} y={-h / 2} width={56} height={h} fill={fill} />;
      })}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Rooftop Pergola                                                         */
/* -------------------------------------------------------------------------- */
const RooftopPergola3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const frameMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.metalDark);
  const louverMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.woodDeck);
  const louverAngleDeg = getNumParam(params, 'louverAngle', 25, -60, 60);
  const louverAngleRad = (louverAngleDeg * Math.PI) / 180;

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const postSize = 0.12;
  const beamH = 0.18;
  const beamT = 0.1;

  // Auto add middle post along spans > 4000mm
  const xCols = width > 4000 ? [-w / 2 + postSize / 2, 0, w / 2 - postSize / 2] : [-w / 2 + postSize / 2, w / 2 - postSize / 2];
  const zRows = depth > 4000 ? [-d / 2 + postSize / 2, 0, d / 2 - postSize / 2] : [-d / 2 + postSize / 2, d / 2 - postSize / 2];

  const innerD = Math.max(0.2, d - beamT * 2);
  const louverCount = Math.max(3, Math.floor((depth - 200) / 180));
  const louverPitch = innerD / louverCount;
  const louverY = h - beamH / 2 + 0.01;

  return (
    <group>
      {/* Corner + auto mid-span perimeter posts */}
      {xCols.map((px, xi) =>
        zRows.map((pz, zi) => {
          const isInterior = xi > 0 && xi < xCols.length - 1 && zi > 0 && zi < zRows.length - 1;
          if (isInterior) return null;
          return (
            <group key={`post-${xi}-${zi}`}>
              <BoxPart pos={[px, (h - beamH) / 2, pz]} size={[postSize, h - beamH, postSize]} material={frameMat} solid />
              {/* Post anchor base plate */}
              <BoxPart pos={[px, 0.015, pz]} size={[postSize + 0.08, 0.03, postSize + 0.08]} material={frameMat} shade={-0.12} solid />
            </group>
          );
        }),
      )}

      {/* Perimeter beams */}
      <BoxPart pos={[0, h - beamH / 2, -d / 2 + beamT / 2]} size={[w, beamH, beamT]} material={frameMat} solid />
      <BoxPart pos={[0, h - beamH / 2, d / 2 - beamT / 2]} size={[w, beamH, beamT]} material={frameMat} solid />
      <BoxPart pos={[-w / 2 + beamT / 2, h - beamH / 2, 0]} size={[beamT, beamH, d - beamT * 2]} material={frameMat} solid />
      <BoxPart pos={[w / 2 - beamT / 2, h - beamH / 2, 0]} size={[beamT, beamH, d - beamT * 2]} material={frameMat} solid />

      {/* Center spine if very wide */}
      {width > 4000 && (
        <BoxPart pos={[0, h - beamH / 2, 0]} size={[0.08, beamH * 0.85, innerD]} material={frameMat} solid />
      )}

      {/* Evenly spaced angled louvers */}
      {Array.from({ length: louverCount }).map((_, i) => {
        const lz = -innerD / 2 + (i + 0.5) * louverPitch;
        return (
          <BoxPart
            key={`louver-${i}`}
            pos={[0, louverY, lz]}
            size={[Math.max(0.2, w - beamT * 2), 0.032, Math.min(0.14, louverPitch * 0.78)]}
            rot={[louverAngleRad, 0, 0]}
            material={louverMat}
          />
        );
      })}
    </group>
  );
};

const RooftopPergola2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const frameHex = slotHex(materials, 'primary', '#2E343B');
  const louverHex = slotHex(materials, 'secondary', '#A97C50', 0.25);
  const count = Math.max(4, Math.min(20, Math.floor(depth / 220)));

  return (
    <g>
      <SvgRect
        x={-width / 2}
        y={-depth / 2}
        w={width}
        h={depth}
        fill={louverHex}
        fillOpacity={0.22}
        stroke={frameHex}
        strokeWidth={1.6}
        strokeDasharray="6 4"
        selected={selected}
      />
      {Array.from({ length: count }).map((_, i) => {
        const y = -depth / 2 + ((i + 0.5) / count) * depth;
        return (
          <line key={i} x1={-width / 2 + 80} y1={y} x2={width / 2 - 80} y2={y} {...lineProps(selected, 0.9, louverHex)} />
        );
      })}
      {/* Posts */}
      {[
        [-width / 2, -depth / 2],
        [width / 2 - 120, -depth / 2],
        [-width / 2, depth / 2 - 120],
        [width / 2 - 120, depth / 2 - 120],
      ].map(([px, py], idx) => (
        <rect key={idx} x={px} y={py} width={120} height={120} fill={frameHex} />
      ))}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Semi-Roof Canopy                                                        */
/* -------------------------------------------------------------------------- */
const SemiRoofCanopy3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const frameMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.metalDark);
  const roofMat = resolveSlot(materials, 'secondary', { preset: 'glass', color: '#BFD8EA' });
  const slopeDeg = getNumParam(params, 'slopeAngle', 8, 2, 22);
  const slopeRad = (slopeDeg * Math.PI) / 180;
  const includePosts = getBoolParam(params, 'showPosts', true);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const rise = Math.tan(slopeRad) * d;
  const backH = h;
  const frontH = Math.max(1.8, h - rise);
  const midH = (backH + frontH) / 2;
  const roofLen = Math.hypot(d, backH - frontH);
  const postSize = 0.09;
  const xCols = width > 3600 ? [-w / 2 + postSize / 2, 0, w / 2 - postSize / 2] : [-w / 2 + postSize / 2, w / 2 - postSize / 2];
  const ribs = Math.max(3, Math.ceil(width / 750) + 1);

  return (
    <group>
      {includePosts &&
        xCols.map((px, i) => (
          <group key={i}>
            <BoxPart pos={[px, backH / 2, -d / 2 + postSize / 2]} size={[postSize, backH, postSize]} material={frameMat} solid />
            <BoxPart pos={[px, frontH / 2, d / 2 - postSize / 2]} size={[postSize, frontH, postSize]} material={frameMat} solid />
          </group>
        ))}

      {/* Sloped roof canopy frame & ribs */}
      <group position={[0, midH, 0]} rotation={[Math.atan2(backH - frontH, d), 0, 0]}>
        {/* Outer fascia perimeter */}
        <BoxPart pos={[0, 0, -roofLen / 2 + 0.04]} size={[w + 0.08, 0.09, 0.08]} material={frameMat} solid />
        <BoxPart pos={[0, 0, roofLen / 2 - 0.04]} size={[w + 0.08, 0.09, 0.08]} material={frameMat} solid />
        <BoxPart pos={[-w / 2, 0, 0]} size={[0.08, 0.09, roofLen + 0.06]} material={frameMat} solid />
        <BoxPart pos={[w / 2, 0, 0]} size={[0.08, 0.09, roofLen + 0.06]} material={frameMat} solid />

        {/* Support rafters */}
        {Array.from({ length: ribs }).map((_, r) => {
          const rx = -w / 2 + (r / (ribs - 1)) * w;
          return <BoxPart key={r} pos={[rx, -0.015, 0]} size={[0.045, 0.06, roofLen]} material={frameMat} solid />;
        })}

        {/* Canopy sheet */}
        <BoxPart
          pos={[0, 0.032, 0]}
          size={[w + 0.04, 0.025, roofLen + 0.04]}
          material={roofMat}
          opacity={roofMat.preset === 'glass' ? 0.45 : 0.98}
          transparent={roofMat.preset === 'glass'}
        />
      </group>
    </group>
  );
};

const SemiRoofCanopy2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const frameHex = slotHex(materials, 'primary', '#2E343B');
  const sheetHex = slotHex(materials, 'secondary', '#BFD8EA');
  const ribs = Math.max(3, Math.ceil(width / 750) + 1);
  return (
    <g>
      <SvgRect
        x={-width / 2}
        y={-depth / 2}
        w={width}
        h={depth}
        fill={sheetHex}
        fillOpacity={0.3}
        stroke={frameHex}
        strokeWidth={1.5}
        strokeDasharray="8 4"
        selected={selected}
      />
      {Array.from({ length: ribs }).map((_, i) => {
        const x = -width / 2 + (i / (ribs - 1)) * width;
        return <line key={i} x1={x} y1={-depth / 2} x2={x} y2={depth / 2} {...lineProps(selected, 0.9, frameHex)} />;
      })}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. Gable Roof                                                              */
/* -------------------------------------------------------------------------- */
const GableRoof3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const roofMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.concreteDark);
  const gableMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.exteriorPlaster);
  const ridgeAlong = getStrParam(params, 'ridgeAlong', 'x'); // 'x' | 'z'

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);

  const gableGeom = useMemo(() => {
    const span = ridgeAlong === 'x' ? d : w;
    const len = ridgeAlong === 'x' ? w : d;
    const shape = new THREE.Shape();
    shape.moveTo(-span / 2, 0);
    shape.lineTo(span / 2, 0);
    shape.lineTo(0, h);
    shape.closePath();
    const geom = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
    geom.translate(0, 0, -len / 2);
    if (ridgeAlong === 'x') {
      geom.rotateY(Math.PI / 2);
    }
    geom.computeVertexNormals();
    return geom;
  }, [w, d, h, ridgeAlong]);

  const span = ridgeAlong === 'x' ? d : w;
  const len = ridgeAlong === 'x' ? w : d;
  const halfSpan = span / 2;
  const slopeLen = Math.hypot(halfSpan, h) + 0.18;
  const slopeAngle = Math.atan2(h, halfSpan);

  return (
    <group>
      <mesh geometry={gableGeom} castShadow receiveShadow>
        <SlotMaterial material={gableMat} />
      </mesh>
      {/* Roof shell panels + overhang */}
      {ridgeAlong === 'x' ? (
        <>
          <BoxPart pos={[0, h / 2 + 0.04, halfSpan / 2]} size={[len + 0.24, 0.08, slopeLen]} rot={[slopeAngle, 0, 0]} material={roofMat} />
          <BoxPart pos={[0, h / 2 + 0.04, -halfSpan / 2]} size={[len + 0.24, 0.08, slopeLen]} rot={[-slopeAngle, 0, 0]} material={roofMat} />
          <BoxPart pos={[0, h + 0.05, 0]} size={[len + 0.26, 0.08, 0.14]} material={roofMat} shade={-0.12} solid />
        </>
      ) : (
        <>
          <BoxPart pos={[halfSpan / 2, h / 2 + 0.04, 0]} size={[slopeLen, 0.08, len + 0.24]} rot={[0, 0, -slopeAngle]} material={roofMat} />
          <BoxPart pos={[-halfSpan / 2, h / 2 + 0.04, 0]} size={[slopeLen, 0.08, len + 0.24]} rot={[0, 0, slopeAngle]} material={roofMat} />
          <BoxPart pos={[0, h + 0.05, 0]} size={[0.14, 0.08, len + 0.26]} material={roofMat} shade={-0.12} solid />
        </>
      )}
    </group>
  );
};

const GableRoof2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, params, selected }) => {
  const fill = slotHex(materials, 'primary', '#7E8082', 0.35);
  const ridgeAlong = getStrParam(params, 'ridgeAlong', 'x');
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={fill} fillOpacity={0.35} strokeDasharray="8 4" selected={selected} />
      {ridgeAlong === 'x' ? (
        <line x1={-width / 2} y1={0} x2={width / 2} y2={0} {...lineProps(selected, 1.8)} />
      ) : (
        <line x1={0} y1={-depth / 2} x2={0} y2={depth / 2} {...lineProps(selected, 1.8)} />
      )}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. Shed Roof                                                               */
/* -------------------------------------------------------------------------- */
const ShedRoof3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const roofMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.concreteDark);
  const trimMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const highSide = getStrParam(params, 'highSide', 'back'); // 'back' | 'front'

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const slopeLen = Math.hypot(d, h) + 0.2;
  const angle = (highSide === 'front' ? -1 : 1) * Math.atan2(h, d);

  return (
    <group>
      <group position={[0, h / 2, 0]} rotation={[angle, 0, 0]}>
        <BoxPart pos={[0, 0, 0]} size={[w + 0.24, 0.11, slopeLen]} material={roofMat} />
        {/* Fascia rim */}
        <BoxPart pos={[0, 0, slopeLen / 2]} size={[w + 0.28, 0.13, 0.04]} material={trimMat} solid />
        <BoxPart pos={[0, 0, -slopeLen / 2]} size={[w + 0.28, 0.13, 0.04]} material={trimMat} solid />
        <BoxPart pos={[-w / 2 - 0.12, 0, 0]} size={[0.04, 0.13, slopeLen]} material={trimMat} solid />
        <BoxPart pos={[w / 2 + 0.12, 0, 0]} size={[0.04, 0.13, slopeLen]} material={trimMat} solid />
      </group>
    </group>
  );
};

const ShedRoof2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, params, selected }) => {
  const fill = slotHex(materials, 'primary', '#7E8082', 0.4);
  const highSide = getStrParam(params, 'highSide', 'back');
  const yStart = highSide === 'front' ? depth * 0.25 : -depth * 0.25;
  const yEnd = -yStart;
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={fill} fillOpacity={0.35} strokeDasharray="8 4" selected={selected} />
      <line x1={0} y1={yStart} x2={0} y2={yEnd} {...lineProps(selected, 1.4, '#475569')} />
      <circle cx={0} cy={yStart} r={Math.min(width, depth) * 0.03} fill="#475569" />
    </g>
  );
};

export const STRUCTURE_ASSETS: AssetDefinition[] = [
  {
    id: 'straight-stairs',
    name: 'Straight Stairs',
    category: 'structure',
    description: 'Auto-calculated riser count (~175mm) with optional side handrails',
    tags: ['stairs', 'steps', 'vertical', 'floor'],
    defaultWidth: 1000,
    defaultDepth: 3600,
    defaultHeight: 2800,
    minWidth: 700,
    maxWidth: 2400,
    minDepth: 1800,
    maxDepth: 6500,
    minHeight: 1200,
    maxHeight: 4500,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Treads', default: DEFAULT_MATERIALS.oakWood },
      { id: 'secondary', label: 'Stringer / Risers', default: DEFAULT_MATERIALS.metalDark },
      { id: 'accent', label: 'Handrail', default: DEFAULT_MATERIALS.metalBrushed },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.oakWood,
      secondary: DEFAULT_MATERIALS.metalDark,
      accent: DEFAULT_MATERIALS.metalBrushed,
    },
    presets: [
      { id: 'std', name: 'Standard 1.0m', width: 1000, depth: 3600, height: 2800 },
      { id: 'wide', name: 'Grand 1.3m', width: 1300, depth: 4000, height: 2800 },
      { id: 'open', name: 'Open Floating', width: 1000, depth: 3600, height: 2800, params: { openRisers: true, handrail: 'right' } },
    ],
    params: [
      {
        id: 'handrail',
        label: 'Handrails',
        type: 'select',
        default: 'both',
        options: [
          { value: 'none', label: 'None' },
          { value: 'left', label: 'Left' },
          { value: 'right', label: 'Right' },
          { value: 'both', label: 'Both Sides' },
        ],
      },
      { id: 'openRisers', label: 'Open Floating Risers', type: 'boolean', default: false },
    ],
    render3D: StraightStairs3D,
    render2D: StraightStairs2D,
  },
  {
    id: 'l-shaped-stairs',
    name: 'L-Shaped Stairs',
    category: 'structure',
    description: 'Two-flight staircase with quarter-turn landing platform',
    tags: ['stairs', 'corner', 'landing', 'turn'],
    defaultWidth: 2200,
    defaultDepth: 2800,
    defaultHeight: 2800,
    minWidth: 1600,
    maxWidth: 4200,
    minDepth: 1800,
    maxDepth: 4500,
    minHeight: 1800,
    maxHeight: 4500,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Treads', default: DEFAULT_MATERIALS.oakWood },
      { id: 'secondary', label: 'Base', default: DEFAULT_MATERIALS.metalDark },
      { id: 'accent', label: 'Handrail', default: DEFAULT_MATERIALS.metalBrushed },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.oakWood,
      secondary: DEFAULT_MATERIALS.metalDark,
      accent: DEFAULT_MATERIALS.metalBrushed,
    },
    presets: [
      { id: 'turn-right', name: 'Turn Right', width: 2200, depth: 2800, height: 2800, params: { turnDirection: 'right' } },
      { id: 'turn-left', name: 'Turn Left', width: 2200, depth: 2800, height: 2800, params: { turnDirection: 'left' } },
    ],
    params: [
      {
        id: 'turnDirection',
        label: 'Turn Direction',
        type: 'select',
        default: 'right',
        options: [
          { value: 'right', label: 'Turn Right' },
          { value: 'left', label: 'Turn Left' },
        ],
      },
    ],
    render3D: LShapedStairs3D,
    render2D: LShapedStairs2D,
  },
  {
    id: 'column',
    name: 'Architectural Column',
    category: 'structure',
    description: 'Structural square or circular column with plinth and capital',
    tags: ['pillar', 'post', 'support', 'structure'],
    defaultWidth: 300,
    defaultDepth: 300,
    defaultHeight: 2800,
    minWidth: 120,
    maxWidth: 900,
    minDepth: 120,
    maxDepth: 900,
    minHeight: 800,
    maxHeight: 6000,
    defaultElevationMm: 0,
    wallSnap: 'center',
    materialSlots: [
      { id: 'primary', label: 'Shaft', default: DEFAULT_MATERIALS.parapetConcrete },
      { id: 'secondary', label: 'Base & Cap', default: DEFAULT_MATERIALS.concreteDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.parapetConcrete,
      secondary: DEFAULT_MATERIALS.concreteDark,
    },
    presets: [
      { id: 'sq-300', name: 'Square 30cm', width: 300, depth: 300, height: 2800, params: { shape: 'square' } },
      { id: 'rd-300', name: 'Round Ø30cm', width: 300, depth: 300, height: 2800, params: { shape: 'round' } },
      { id: 'steel-150', name: 'Steel Post 15cm', width: 150, depth: 150, height: 2800, params: { shape: 'square' }, materials: { primary: DEFAULT_MATERIALS.metalDark, secondary: DEFAULT_MATERIALS.metalDark } },
    ],
    params: [
      {
        id: 'shape',
        label: 'Shape',
        type: 'select',
        default: 'square',
        options: [
          { value: 'square', label: 'Square' },
          { value: 'round', label: 'Round' },
        ],
      },
    ],
    render3D: Column3D,
    render2D: Column2D,
  },
  {
    id: 'railing-segment',
    name: 'Railing Segment',
    category: 'structure',
    description: 'Modular glass, vertical bar, or horizontal cable guard rail',
    tags: ['balustrade', 'guard', 'rooftop', 'balcony', 'fence'],
    defaultWidth: 2000,
    defaultDepth: 60,
    defaultHeight: 1050,
    minWidth: 400,
    maxWidth: 8000,
    minDepth: 40,
    maxDepth: 200,
    minHeight: 700,
    maxHeight: 1600,
    defaultElevationMm: 0,
    wallSnap: 'center',
    materialSlots: [
      { id: 'primary', label: 'Frame & Posts', default: DEFAULT_MATERIALS.metalDark },
      { id: 'secondary', label: 'Glass / Infill', default: DEFAULT_MATERIALS.glassRailing },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.metalDark,
      secondary: DEFAULT_MATERIALS.glassRailing,
    },
    presets: [
      { id: 'glass', name: 'Glass Guardrail', width: 2000, depth: 60, height: 1050, params: { style: 'glass' } },
      { id: 'bars', name: 'Vertical Steel', width: 2000, depth: 60, height: 1050, params: { style: 'vertical-bars' } },
      { id: 'cable', name: 'Horizontal Cable', width: 2000, depth: 60, height: 1050, params: { style: 'cable' } },
    ],
    params: [
      {
        id: 'style',
        label: 'Infill Style',
        type: 'select',
        default: 'glass',
        options: [
          { value: 'glass', label: 'Frameless Glass' },
          { value: 'vertical-bars', label: 'Vertical Bars' },
          { value: 'cable', label: 'Horizontal Cable' },
        ],
      },
    ],
    render3D: RailingSegment3D,
    render2D: RailingSegment2D,
  },
  {
    id: 'rooftop-pergola',
    name: 'Rooftop Pergola',
    category: 'structure',
    description: 'Shaded louver pergola with auto mid-posts for spans over 4m',
    tags: ['pergola', 'rooftop', 'shade', 'louvers', 'patio', 'bbq'],
    defaultWidth: 4200,
    defaultDepth: 3200,
    defaultHeight: 2600,
    minWidth: 1800,
    maxWidth: 9000,
    minDepth: 1600,
    maxDepth: 7000,
    minHeight: 2100,
    maxHeight: 4000,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Frame & Posts', default: DEFAULT_MATERIALS.metalDark },
      { id: 'secondary', label: 'Louvers', default: DEFAULT_MATERIALS.woodDeck },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.metalDark,
      secondary: DEFAULT_MATERIALS.woodDeck,
    },
    presets: [
      { id: 'compact', name: 'Compact 3×2.5m', width: 3000, depth: 2500, height: 2500 },
      { id: 'party', name: 'Party Deck 4.8×3.4m', width: 4800, depth: 3400, height: 2600 },
    ],
    params: [
      { id: 'louverAngle', label: 'Louver Tilt', type: 'number', default: 25, min: -60, max: 60, step: 5, unit: '°' },
    ],
    render3D: RooftopPergola3D,
    render2D: RooftopPergola2D,
  },
  {
    id: 'semi-roof-canopy',
    name: 'Semi-Roof Canopy',
    category: 'structure',
    description: 'Sloped polycarbonate or metal canopy ideal for BBQ or laundry areas',
    tags: ['canopy', 'awning', 'roof', 'laundry', 'rooftop', 'shade'],
    defaultWidth: 3200,
    defaultDepth: 2200,
    defaultHeight: 2500,
    minWidth: 1200,
    maxWidth: 8000,
    minDepth: 1000,
    maxDepth: 5000,
    minHeight: 2000,
    maxHeight: 4000,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Frame & Posts', default: DEFAULT_MATERIALS.metalDark },
      { id: 'secondary', label: 'Roof Sheet', default: { preset: 'glass', color: '#BFD8EA' } },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.metalDark,
      secondary: { preset: 'glass', color: '#BFD8EA' },
    },
    presets: [
      { id: 'polycarb', name: 'Tinted Glass', width: 3200, depth: 2200, height: 2500 },
      { id: 'metal', name: 'Solid Metal', width: 3200, depth: 2200, height: 2500, materials: { primary: DEFAULT_MATERIALS.metalDark, secondary: DEFAULT_MATERIALS.metalBrushed } },
    ],
    params: [
      { id: 'slopeAngle', label: 'Slope Angle', type: 'number', default: 8, min: 2, max: 22, step: 1, unit: '°' },
      { id: 'showPosts', label: 'Show Support Posts', type: 'boolean', default: true },
    ],
    render3D: SemiRoofCanopy3D,
    render2D: SemiRoofCanopy2D,
  },
  {
    id: 'gable-roof',
    name: 'Gable Roof Module',
    category: 'structure',
    description: 'Triangular pitched roof with overhanging eaves and ridge cap',
    tags: ['roof', 'gable', 'pitched', 'exterior'],
    defaultWidth: 8000,
    defaultDepth: 6000,
    defaultHeight: 2000,
    minWidth: 2000,
    maxWidth: 20000,
    minDepth: 2000,
    maxDepth: 20000,
    minHeight: 600,
    maxHeight: 6000,
    defaultElevationMm: 2800,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Roofing', default: DEFAULT_MATERIALS.concreteDark },
      { id: 'secondary', label: 'Gable Wall', default: DEFAULT_MATERIALS.exteriorPlaster },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.concreteDark,
      secondary: DEFAULT_MATERIALS.exteriorPlaster,
    },
    presets: [
      { id: 'wide', name: 'Standard 8×6m', width: 8000, depth: 6000, height: 2000, elevationMm: 2800 },
      { id: 'deep', name: 'Ridge Along Z', width: 6000, depth: 8000, height: 2000, elevationMm: 2800, params: { ridgeAlong: 'z' } },
    ],
    params: [
      {
        id: 'ridgeAlong',
        label: 'Ridge Axis',
        type: 'select',
        default: 'x',
        options: [
          { value: 'x', label: 'Left–Right (X)' },
          { value: 'z', label: 'Front–Back (Z)' },
        ],
      },
    ],
    render3D: GableRoof3D,
    render2D: GableRoof2D,
  },
  {
    id: 'shed-roof',
    name: 'Shed Roof Module',
    category: 'structure',
    description: 'Modern mono-pitch sloped roof with crisp fascia trim',
    tags: ['roof', 'mono-pitch', 'modern', 'exterior'],
    defaultWidth: 6000,
    defaultDepth: 5000,
    defaultHeight: 900,
    minWidth: 1500,
    maxWidth: 20000,
    minDepth: 1500,
    maxDepth: 20000,
    minHeight: 200,
    maxHeight: 4000,
    defaultElevationMm: 2800,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Roof Deck', default: DEFAULT_MATERIALS.concreteDark },
      { id: 'secondary', label: 'Fascia Trim', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.concreteDark,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [
      { id: 'std', name: 'Low Slope 6×5m', width: 6000, depth: 5000, height: 900, elevationMm: 2800 },
    ],
    params: [
      {
        id: 'highSide',
        label: 'High Side',
        type: 'select',
        default: 'back',
        options: [
          { value: 'back', label: 'Back (-Z)' },
          { value: 'front', label: 'Front (+Z)' },
        ],
      },
    ],
    render3D: ShedRoof3D,
    render2D: ShedRoof2D,
  },
];
