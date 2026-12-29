import React from 'react';
import { DEFAULT_MATERIALS } from '@/core/constants';
import type { AssetDefinition, AssetRender2DProps, AssetRender3DProps } from '@/types/assets';
import { lineProps, slotHex, SvgRect } from '../primitives2d';
import {
  BoxPart,
  getBoolParam,
  getStrParam,
  HandleBar,
  LegSet,
  mm,
  resolveSlot,
  RoundedBlock,
} from '../primitives3d';

/* -------------------------------------------------------------------------- */
/* 1. Sofa                                                                    */
/* -------------------------------------------------------------------------- */
const Sofa3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const fabric = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.fabricNeutral);
  const legMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.walnutWood);
  const accent = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.fabricSage);
  const showPillows = getBoolParam(params, 'throwPillows', true);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const legH = 0.12;
  const armW = 0.14;
  const backD = 0.18;
  const seatW = Math.max(0.4, w - armW * 2);
  const seatD = Math.max(0.4, d - backD);
  const cushionCount = Math.max(1, Math.min(4, Math.round(seatW / 0.68)));
  const cW = seatW / cushionCount;
  const seatTopY = legH + 0.3;

  return (
    <group>
      <LegSet width={w} depth={d} height={legH} inset={0.08} thickness={0.045} material={legMat} />

      {/* Plinth base frame */}
      <BoxPart pos={[0, legH + 0.08, 0]} size={[w, 0.16, d]} material={fabric} shade={-0.06} />

      {/* Fixed 140mm armrests */}
      <RoundedBlock pos={[-w / 2 + armW / 2, legH + 0.25, 0.02]} size={[armW, 0.44, d - 0.04]} radius={0.025} material={fabric} />
      <RoundedBlock pos={[w / 2 - armW / 2, legH + 0.25, 0.02]} size={[armW, 0.44, d - 0.04]} radius={0.025} material={fabric} />

      {/* Rear backrest shell */}
      <RoundedBlock pos={[0, legH + (h - legH) / 2, -d / 2 + backD / 2]} size={[w, h - legH, backD]} radius={0.025} material={fabric} shade={-0.04} />

      {/* Adaptive seat & back cushions */}
      {Array.from({ length: cushionCount }).map((_, i) => {
        const cx = -seatW / 2 + (i + 0.5) * cW;
        return (
          <group key={i}>
            <RoundedBlock
              pos={[cx, legH + 0.22, backD / 2]}
              size={[cW - 0.015, 0.15, seatD - 0.02]}
              radius={0.03}
              material={fabric}
              shade={0.03}
            />
            <RoundedBlock
              pos={[cx, seatTopY + (h - seatTopY) * 0.46, -d / 2 + backD + 0.07]}
              size={[cW - 0.02, Math.max(0.22, h - seatTopY - 0.04), 0.14]}
              rot={[-0.12, 0, 0]}
              radius={0.035}
              material={fabric}
              shade={0.05}
            />
          </group>
        );
      })}

      {/* Accent throw pillows */}
      {showPillows && width >= 1400 && (
        <>
          <RoundedBlock
            pos={[-seatW / 2 + 0.13, seatTopY + 0.14, -d / 2 + backD + 0.16]}
            size={[0.32, 0.3, 0.1]}
            rot={[-0.22, 0.35, -0.15]}
            radius={0.04}
            material={accent}
          />
          <RoundedBlock
            pos={[seatW / 2 - 0.13, seatTopY + 0.14, -d / 2 + backD + 0.16]}
            size={[0.32, 0.3, 0.1]}
            rot={[-0.22, -0.35, 0.15]}
            radius={0.04}
            material={accent}
          />
        </>
      )}
    </group>
  );
};

const Sofa2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const fill = slotHex(materials, 'primary', '#C7C1B8', 0.2);
  const backFill = slotHex(materials, 'primary', '#C7C1B8', -0.08);
  const armW = 140;
  const backD = 180;
  const seatW = Math.max(300, width - armW * 2);
  const cushions = Math.max(1, Math.min(4, Math.round(seatW / 680)));

  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={40} fill={fill} selected={selected} />
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={backD} rx={20} fill={backFill} selected={selected} />
      <SvgRect x={-width / 2} y={-depth / 2} w={armW} h={depth} rx={20} fill={backFill} selected={selected} />
      <SvgRect x={width / 2 - armW} y={-depth / 2} w={armW} h={depth} rx={20} fill={backFill} selected={selected} />
      {Array.from({ length: cushions - 1 }).map((_, i) => {
        const cx = -seatW / 2 + (i + 1) * (seatW / cushions);
        return <line key={i} x1={cx} y1={-depth / 2 + backD} x2={cx} y2={depth / 2 - 20} {...lineProps(selected, 0.9, '#64748B')} />;
      })}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. L-Sectional Sofa                                                        */
/* -------------------------------------------------------------------------- */
const LSectional3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const fabric = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.fabricSlate);
  const legMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.walnutWood);
  const accent = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.fabricNeutral);
  const chaiseSide = getStrParam(params, 'chaiseSide', 'right') === 'left' ? -1 : 1;

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const mainD = Math.min(0.95, d * 0.56);
  const chaiseW = Math.min(0.95, w * 0.36);
  const legH = 0.11;
  const backD = 0.17;
  const armW = 0.14;
  const mainZ = -d / 2 + mainD / 2;
  const chaiseX = chaiseSide * (w / 2 - chaiseW / 2);

  return (
    <group>
      {/* Main back sofa run */}
      <LegSet width={w} depth={mainD} height={legH} inset={0.08} thickness={0.04} material={legMat} />
      <BoxPart pos={[0, legH + 0.08, mainZ]} size={[w, 0.16, mainD]} material={fabric} shade={-0.06} />
      <RoundedBlock pos={[0, legH + (h - legH) / 2, -d / 2 + backD / 2]} size={[w, h - legH, backD]} radius={0.025} material={fabric} shade={-0.04} />
      <RoundedBlock pos={[-w / 2 + armW / 2, legH + 0.25, mainZ]} size={[armW, 0.42, mainD]} radius={0.02} material={fabric} />
      <RoundedBlock pos={[w / 2 - armW / 2, legH + 0.25, mainZ]} size={[armW, 0.42, mainD]} radius={0.02} material={fabric} />

      {/* Main cushions */}
      {[0, 1, 2].map((i) => {
        const innerW = w - armW * 2;
        const cw = innerW / 3;
        const cx = -innerW / 2 + (i + 0.5) * cw;
        return (
          <group key={i}>
            <RoundedBlock pos={[cx, legH + 0.22, mainZ + backD / 2]} size={[cw - 0.015, 0.14, mainD - backD - 0.02]} radius={0.03} material={fabric} shade={0.04} />
            <RoundedBlock pos={[cx, legH + 0.48, -d / 2 + backD + 0.07]} size={[cw - 0.02, h - legH - 0.32, 0.13]} rot={[-0.12, 0, 0]} radius={0.035} material={fabric} shade={0.06} />
          </group>
        );
      })}

      {/* Chaise lounge extension toward +Z */}
      <group position={[chaiseX, 0, -d / 2 + mainD + (d - mainD) / 2]}>
        <BoxPart pos={[0, legH + 0.08, 0]} size={[chaiseW, 0.16, d - mainD]} material={fabric} shade={-0.06} />
        <RoundedBlock pos={[0, legH + 0.22, 0]} size={[chaiseW - 0.04, 0.14, d - mainD - 0.02]} radius={0.03} material={fabric} shade={0.04} />
        <LegSet width={chaiseW} depth={d - mainD} height={legH} inset={0.08} thickness={0.04} material={legMat} />
      </group>

      {/* Accent throw pillow */}
      <RoundedBlock
        pos={[chaiseSide * (-w / 2 + armW + 0.15), legH + 0.42, -d / 2 + backD + 0.16]}
        size={[0.34, 0.32, 0.1]}
        rot={[-0.2, chaiseSide * 0.35, -chaiseSide * 0.15]}
        radius={0.04}
        material={accent}
      />
    </group>
  );
};

const LSectional2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, params, selected }) => {
  const fill = slotHex(materials, 'primary', '#64707D', 0.35);
  const backFill = slotHex(materials, 'primary', '#64707D', 0.08);
  const chaiseSide = getStrParam(params, 'chaiseSide', 'right') === 'left' ? -1 : 1;
  const mainD = Math.min(950, depth * 0.56);
  const chaiseW = Math.min(950, width * 0.36);
  const chaiseX = chaiseSide > 0 ? width / 2 - chaiseW : -width / 2;

  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={mainD} rx={30} fill={fill} selected={selected} />
      <SvgRect x={chaiseX} y={-depth / 2 + mainD - 20} w={chaiseW} h={depth - mainD + 20} rx={30} fill={fill} selected={selected} />
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={170} rx={20} fill={backFill} selected={selected} />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Armchair                                                                */
/* -------------------------------------------------------------------------- */
const Armchair3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const fabric = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.fabricSage);
  const legMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.oakWood);
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const legH = 0.18;
  const armW = Math.min(0.11, w * 0.14);

  return (
    <group>
      <LegSet width={w} depth={d} height={legH} inset={0.07} thickness={0.04} material={legMat} />
      <BoxPart pos={[0, legH + 0.07, 0]} size={[w, 0.14, d]} material={fabric} shade={-0.06} />
      <RoundedBlock pos={[-w / 2 + armW / 2, legH + 0.25, 0.02]} size={[armW, 0.38, d - 0.05]} radius={0.025} material={fabric} />
      <RoundedBlock pos={[w / 2 - armW / 2, legH + 0.25, 0.02]} size={[armW, 0.38, d - 0.05]} radius={0.025} material={fabric} />
      <RoundedBlock pos={[0, legH + 0.21, 0.05]} size={[w - armW * 2 - 0.01, 0.14, d - 0.18]} radius={0.03} material={fabric} shade={0.04} />
      <RoundedBlock pos={[0, legH + (h - legH) * 0.56, -d / 2 + 0.11]} size={[w - 0.04, h - legH - 0.08, 0.15]} rot={[-0.14, 0, 0]} radius={0.035} material={fabric} shade={0.02} />
    </group>
  );
};

const Armchair2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const fill = slotHex(materials, 'primary', '#869A87', 0.25);
  const backFill = slotHex(materials, 'primary', '#869A87', -0.06);
  const arm = Math.min(110, width * 0.14);
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={50} fill={fill} selected={selected} />
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={160} rx={30} fill={backFill} selected={selected} />
      <SvgRect x={-width / 2} y={-depth / 2} w={arm} h={depth} rx={20} fill={backFill} selected={selected} />
      <SvgRect x={width / 2 - arm} y={-depth / 2} w={arm} h={depth} rx={20} fill={backFill} selected={selected} />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Coffee Table                                                            */
/* -------------------------------------------------------------------------- */
const CoffeeTable3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const topMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.oakWood);
  const legMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const hasShelf = getBoolParam(params, 'hasShelf', true);
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const topT = 0.038;

  return (
    <group>
      <LegSet width={w} depth={d} height={h - topT} inset={0.06} thickness={0.034} shape="square" material={legMat} />
      <RoundedBlock pos={[0, h - topT / 2, 0]} size={[w, topT, d]} radius={0.02} material={topMat} />
      {hasShelf && (
        <BoxPart pos={[0, h * 0.34, 0]} size={[w - 0.12, 0.024, d - 0.12]} material={topMat} shade={-0.06} />
      )}
    </group>
  );
};

const CoffeeTable2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => (
  <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={40} fill={slotHex(materials, 'primary', '#C8A37A', 0.25)} selected={selected} />
);

/* -------------------------------------------------------------------------- */
/* 5. TV Console                                                              */
/* -------------------------------------------------------------------------- */
const TvConsole3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const bodyMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.walnutWood);
  const accentMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const includeTv = getBoolParam(params, 'includeTv', true);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const legH = 0.14;
  const cabH = Math.min(0.46, h * 0.42);
  const doorCount = Math.max(2, Math.min(5, Math.round(width / 480)));
  const doorW = (w - 0.04) / doorCount;
  const tvW = Math.min(w * 0.84, 1.55);
  const tvH = tvW * 0.56;

  return (
    <group>
      <LegSet width={w} depth={d} height={legH} inset={0.06} thickness={0.032} shape="tapered" material={accentMat} />
      <BoxPart pos={[0, legH + cabH / 2, 0]} size={[w, cabH, d]} material={bodyMat} />
      {/* Doors & handles */}
      {Array.from({ length: doorCount }).map((_, i) => {
        const dx = -(w - 0.04) / 2 + (i + 0.5) * doorW;
        return (
          <group key={i}>
            <BoxPart pos={[dx, legH + cabH / 2, d / 2 + 0.01]} size={[doorW - 0.012, cabH - 0.03, 0.018]} material={bodyMat} shade={0.04} />
            <HandleBar pos={[dx, legH + cabH - 0.09, d / 2 + 0.025]} length={Math.min(0.12, doorW * 0.35)} material={accentMat} />
          </group>
        );
      })}
      {/* Flatscreen TV on console */}
      {includeTv && (
        <group position={[0, legH + cabH, -d * 0.08]}>
          <BoxPart pos={[0, 0.012, 0]} size={[Math.min(0.42, tvW * 0.34), 0.024, 0.18]} material={accentMat} solid />
          <BoxPart pos={[0, 0.06, -0.02]} size={[0.08, 0.1, 0.04]} material={accentMat} solid />
          <BoxPart pos={[0, 0.1 + tvH / 2, -0.02]} size={[tvW, tvH, 0.038]} material={accentMat} solid />
          <BoxPart pos={[0, 0.1 + tvH / 2, 0.002]} size={[tvW - 0.04, tvH - 0.04, 0.006]} material={{ preset: 'metal', color: '#111827' }} roughnessOverride={0.14} solid />
        </group>
      )}
    </group>
  );
};

const TvConsole2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, params, selected }) => {
  const fill = slotHex(materials, 'primary', '#7D5A40', 0.35);
  const includeTv = getBoolParam(params, 'includeTv', true);
  const tvW = Math.min(width * 0.84, 1550);
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={fill} selected={selected} />
      {includeTv && <SvgRect x={-tvW / 2} y={-depth * 0.18} w={tvW} h={50} fill="#1E293B" selected={selected} />}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Area Rug                                                                */
/* -------------------------------------------------------------------------- */
const AreaRug3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const rugMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.fabricNeutral);
  const borderMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.fabricSlate);
  const w = mm(width);
  const d = mm(depth);
  const h = Math.max(0.012, mm(height));
  const rim = Math.min(0.14, Math.min(w, d) * 0.08);

  return (
    <group>
      <BoxPart pos={[0, h / 2, 0]} size={[w, h, d]} material={borderMat} castShadow={false} />
      <BoxPart pos={[0, h / 2 + 0.002, 0]} size={[Math.max(0.1, w - rim * 2), h, Math.max(0.1, d - rim * 2)]} material={rugMat} castShadow={false} />
    </group>
  );
};

const AreaRug2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const fill = slotHex(materials, 'primary', '#C7C1B8', 0.45);
  const border = slotHex(materials, 'secondary', '#64748B', 0.2);
  const rim = Math.min(140, Math.min(width, depth) * 0.08);
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={border} fillOpacity={0.35} selected={selected} />
      <SvgRect x={-width / 2 + rim} y={-depth / 2 + rim} w={width - rim * 2} h={depth - rim * 2} fill={fill} fillOpacity={0.45} stroke="#94A3B8" strokeWidth={0.8} selected={selected} />
    </g>
  );
};

export const LIVING_ASSETS: AssetDefinition[] = [
  {
    id: 'sofa',
    name: 'Sofa',
    category: 'living',
    description: 'Modern sofa with fixed 140mm armrests and adaptive 1–4 cushions',
    tags: ['couch', 'seating', 'lounge', 'living'],
    defaultWidth: 2200,
    defaultDepth: 920,
    defaultHeight: 840,
    minWidth: 1200,
    maxWidth: 3400,
    minDepth: 750,
    maxDepth: 1150,
    minHeight: 680,
    maxHeight: 1050,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Upholstery', default: DEFAULT_MATERIALS.fabricNeutral },
      { id: 'secondary', label: 'Legs', default: DEFAULT_MATERIALS.walnutWood },
      { id: 'accent', label: 'Throw Pillows', default: DEFAULT_MATERIALS.fabricSage },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.fabricNeutral,
      secondary: DEFAULT_MATERIALS.walnutWood,
      accent: DEFAULT_MATERIALS.fabricSage,
    },
    presets: [
      { id: '2-seat', name: '2-Seater', width: 1650, depth: 900, height: 840 },
      { id: '3-seat', name: '3-Seater', width: 2200, depth: 920, height: 840 },
      { id: '4-seat', name: '4-Seater Grand', width: 2900, depth: 950, height: 840 },
    ],
    params: [{ id: 'throwPillows', label: 'Throw Pillows', type: 'boolean', default: true }],
    render3D: Sofa3D,
    render2D: Sofa2D,
  },
  {
    id: 'l-sectional-sofa',
    name: 'L-Sectional Sofa',
    category: 'living',
    description: 'Corner sectional sofa with reversible left/right chaise lounge',
    tags: ['sectional', 'couch', 'corner', 'chaise'],
    defaultWidth: 2800,
    defaultDepth: 1750,
    defaultHeight: 840,
    minWidth: 2000,
    maxWidth: 4200,
    minDepth: 1400,
    maxDepth: 2600,
    minHeight: 680,
    maxHeight: 1050,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Upholstery', default: DEFAULT_MATERIALS.fabricSlate },
      { id: 'secondary', label: 'Legs', default: DEFAULT_MATERIALS.walnutWood },
      { id: 'accent', label: 'Throw Pillow', default: DEFAULT_MATERIALS.fabricNeutral },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.fabricSlate,
      secondary: DEFAULT_MATERIALS.walnutWood,
      accent: DEFAULT_MATERIALS.fabricNeutral,
    },
    presets: [
      { id: 'chaise-r', name: 'Right Chaise', width: 2800, depth: 1750, height: 840, params: { chaiseSide: 'right' } },
      { id: 'chaise-l', name: 'Left Chaise', width: 2800, depth: 1750, height: 840, params: { chaiseSide: 'left' } },
    ],
    params: [
      {
        id: 'chaiseSide',
        label: 'Chaise Side',
        type: 'select',
        default: 'right',
        options: [
          { value: 'right', label: 'Right Side' },
          { value: 'left', label: 'Left Side' },
        ],
      },
    ],
    render3D: LSectional3D,
    render2D: LSectional2D,
  },
  {
    id: 'armchair',
    name: 'Armchair',
    category: 'living',
    description: 'Compact plush accent chair with angled backrest',
    tags: ['chair', 'accent', 'reading', 'living'],
    defaultWidth: 820,
    defaultDepth: 820,
    defaultHeight: 820,
    minWidth: 650,
    maxWidth: 1150,
    minDepth: 650,
    maxDepth: 1100,
    minHeight: 680,
    maxHeight: 1050,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Upholstery', default: DEFAULT_MATERIALS.fabricSage },
      { id: 'secondary', label: 'Legs', default: DEFAULT_MATERIALS.oakWood },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.fabricSage,
      secondary: DEFAULT_MATERIALS.oakWood,
    },
    presets: [{ id: 'std', name: 'Standard', width: 820, depth: 820, height: 820 }],
    params: [],
    render3D: Armchair3D,
    render2D: Armchair2D,
  },
  {
    id: 'coffee-table',
    name: 'Coffee Table',
    category: 'living',
    description: 'Low living room table with inset legs and optional lower shelf',
    tags: ['table', 'center', 'living', 'lounge'],
    defaultWidth: 1200,
    defaultDepth: 650,
    defaultHeight: 420,
    minWidth: 600,
    maxWidth: 2000,
    minDepth: 450,
    maxDepth: 1200,
    minHeight: 300,
    maxHeight: 600,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Tabletop', default: DEFAULT_MATERIALS.oakWood },
      { id: 'secondary', label: 'Frame & Legs', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.oakWood,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [
      { id: 'rect', name: 'Rect 120×65', width: 1200, depth: 650, height: 420 },
      { id: 'sq', name: 'Square 90×90', width: 900, depth: 900, height: 400 },
    ],
    params: [{ id: 'hasShelf', label: 'Lower Shelf', type: 'boolean', default: true }],
    render3D: CoffeeTable3D,
    render2D: CoffeeTable2D,
  },
  {
    id: 'tv-console',
    name: 'TV Console',
    category: 'living',
    description: 'Credenza cabinet with auto doors and optional flatscreen TV',
    tags: ['media', 'tv', 'cabinet', 'entertainment'],
    defaultWidth: 1800,
    defaultDepth: 420,
    defaultHeight: 1350,
    minWidth: 1000,
    maxWidth: 3200,
    minDepth: 320,
    maxDepth: 650,
    minHeight: 450,
    maxHeight: 1800,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Cabinet Wood', default: DEFAULT_MATERIALS.walnutWood },
      { id: 'secondary', label: 'TV & Hardware', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.walnutWood,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [
      { id: 'compact', name: 'Compact 1.4m', width: 1400, depth: 400, height: 1250 },
      { id: 'wide', name: 'Wide 2.2m', width: 2200, depth: 440, height: 1450 },
    ],
    params: [{ id: 'includeTv', label: 'Include Flatscreen TV', type: 'boolean', default: true }],
    render3D: TvConsole3D,
    render2D: TvConsole2D,
  },
  {
    id: 'area-rug',
    name: 'Area Rug',
    category: 'living',
    description: 'Low-profile woven rug with contrasting border',
    tags: ['carpet', 'rug', 'floor', 'decor'],
    defaultWidth: 2400,
    defaultDepth: 1700,
    defaultHeight: 16,
    minWidth: 900,
    maxWidth: 5000,
    minDepth: 700,
    maxDepth: 4500,
    minHeight: 10,
    maxHeight: 40,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Center Weave', default: DEFAULT_MATERIALS.fabricNeutral },
      { id: 'secondary', label: 'Border Trim', default: DEFAULT_MATERIALS.fabricSlate },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.fabricNeutral,
      secondary: DEFAULT_MATERIALS.fabricSlate,
    },
    presets: [
      { id: 'med', name: 'Medium 2.4×1.7m', width: 2400, depth: 1700, height: 16 },
      { id: 'large', name: 'Large 3.2×2.3m', width: 3200, depth: 2300, height: 16 },
    ],
    params: [],
    render3D: AreaRug3D,
    render2D: AreaRug2D,
  },
];
