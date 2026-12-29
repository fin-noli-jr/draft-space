import React from 'react';
import { DEFAULT_MATERIALS } from '@/core/constants';
import type { AssetDefinition, AssetRender2DProps, AssetRender3DProps } from '@/types/assets';
import { lineProps, slotHex, SvgRect } from '../primitives2d';
import {
  BoxPart,
  CylinderPart,
  getBoolParam,
  getStrParam,
  HandleBar,
  mm,
  resolveSlot,
  RoundedBlock,
} from '../primitives3d';

const CERAMIC = { preset: 'tile' as const, color: '#FAF9F6' };

/* -------------------------------------------------------------------------- */
/* 1. Toilet                                                                  */
/* -------------------------------------------------------------------------- */
const Toilet3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const ceramic = resolveSlot(materials, 'primary', CERAMIC);
  const chrome = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalBrushed);
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const tankD = Math.min(0.22, d * 0.32);

  return (
    <group>
      {/* Rear tank */}
      <RoundedBlock pos={[0, h * 0.62, -d / 2 + tankD / 2]} size={[w * 0.92, h * 0.56, tankD]} radius={0.025} material={ceramic} />
      <BoxPart pos={[0, h * 0.92, -d / 2 + tankD / 2]} size={[w * 0.96, 0.03, tankD + 0.02]} material={ceramic} />
      {/* Flush button */}
      <CylinderPart pos={[0, h * 0.945, -d / 2 + tankD / 2]} rTop={0.025} height={0.015} material={chrome} />
      {/* Pedestal base */}
      <CylinderPart pos={[0, 0.19, 0.04]} rTop={w * 0.34} rBot={w * 0.28} height={0.38} segments={20} material={ceramic} />
      {/* Bowl & lid */}
      <RoundedBlock pos={[0, 0.38, 0.08]} size={[w * 0.88, 0.12, d - tankD]} radius={0.14} material={ceramic} />
      <RoundedBlock pos={[0, 0.445, 0.08]} size={[w * 0.84, 0.035, d - tankD - 0.03]} radius={0.13} material={ceramic} shade={-0.02} />
    </group>
  );
};

const Toilet2D: React.FC<AssetRender2DProps> = ({ width, depth, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth * 0.3} rx={35} fill="#FFFFFF" selected={selected} />
    <ellipse cx={0} cy={depth * 0.12} rx={width * 0.42} ry={depth * 0.34} fill="#FFFFFF" {...lineProps(selected, 1.25)} />
    <ellipse cx={0} cy={depth * 0.14} rx={width * 0.28} ry={depth * 0.22} fill="#E2E8F0" {...lineProps(selected, 0.9)} />
  </g>
);

/* -------------------------------------------------------------------------- */
/* 2. Sink Vanity                                                             */
/* -------------------------------------------------------------------------- */
const SinkVanity3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const cabMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.oakWood);
  const topMat = resolveSlot(materials, 'secondary', CERAMIC);
  const metalMat = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.metalBrushed);
  const showMirror = getBoolParam(params, 'showMirror', true);

  const w = mm(width);
  const d = mm(depth);
  const cabH = Math.min(0.85, mm(height) * 0.48);

  return (
    <group>
      {/* Floating or leg vanity cabinet */}
      <BoxPart pos={[0, 0.14 + (cabH - 0.18) / 2, 0]} size={[w, cabH - 0.18, d]} material={cabMat} />
      <BoxPart pos={[0, cabH - 0.02, 0]} size={[w + 0.02, 0.04, d + 0.02]} material={topMat} />
      <HandleBar pos={[0, cabH * 0.56, d / 2 + 0.018]} length={Math.min(0.24, w * 0.35)} material={metalMat} />
      {/* Basin & faucet */}
      <RoundedBlock pos={[0, cabH + 0.008, 0.02]} size={[Math.min(0.56, w * 0.62), 0.022, d * 0.62]} radius={0.05} material={topMat} shade={-0.06} />
      <CylinderPart pos={[0, cabH + 0.08, -d * 0.28]} rTop={0.014} rBot={0.016} height={0.16} material={metalMat} />
      <BoxPart pos={[0, cabH + 0.14, -d * 0.28 + 0.05]} size={[0.02, 0.02, 0.1]} material={metalMat} solid />
      {/* Wall mirror */}
      {showMirror && (
        <group position={[0, cabH + 0.62, -d / 2 + 0.025]}>
          <BoxPart pos={[0, 0, 0]} size={[w * 0.88, 0.78, 0.026]} material={metalMat} solid />
          <BoxPart pos={[0, 0, 0.016]} size={[w * 0.82, 0.72, 0.006]} material={{ preset: 'metal', color: '#E0F2FE' }} roughnessOverride={0.06} solid />
        </group>
      )}
    </group>
  );
};

const SinkVanity2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={slotHex(materials, 'primary', '#C8A37A', 0.4)} selected={selected} />
    <ellipse cx={0} cy={20} rx={Math.min(260, width * 0.3)} ry={depth * 0.3} fill="#FFFFFF" {...lineProps(selected, 1.1)} />
    <circle cx={0} cy={20} r={24} fill="#64748B" />
  </g>
);

/* -------------------------------------------------------------------------- */
/* 3. Shower Enclosure                                                        */
/* -------------------------------------------------------------------------- */
const ShowerEnclosure3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const trayMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.tileLight);
  const frameMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const glassMat = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.glassRailing);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const trayH = 0.09;

  return (
    <group>
      {/* Tiled curb tray */}
      <BoxPart pos={[0, trayH / 2, 0]} size={[w, trayH, d]} material={trayMat} />
      {/* Drain cover */}
      <BoxPart pos={[0, trayH + 0.004, -d * 0.25]} size={[0.14, 0.006, 0.14]} material={frameMat} solid />
      {/* Frameless glass front + right side */}
      <BoxPart pos={[0, trayH + (h - trayH) / 2, d / 2 - 0.015]} size={[w, h - trayH, 0.016]} material={{ preset: 'glass', color: glassMat.color }} opacity={0.34} transparent castShadow={false} />
      <BoxPart pos={[w / 2 - 0.015, trayH + (h - trayH) / 2, 0]} size={[0.016, h - trayH, d]} material={{ preset: 'glass', color: glassMat.color }} opacity={0.34} transparent castShadow={false} />
      {/* Minimal top trim + corner post */}
      <BoxPart pos={[w / 2 - 0.015, h - 0.02, 0]} size={[0.032, 0.032, d]} material={frameMat} solid />
      <BoxPart pos={[0, h - 0.02, d / 2 - 0.015]} size={[w, 0.032, 0.032]} material={frameMat} solid />
      <BoxPart pos={[w / 2 - 0.015, trayH + (h - trayH) / 2, d / 2 - 0.015]} size={[0.032, h - trayH, 0.032]} material={frameMat} solid />
      {/* Door handle */}
      <HandleBar pos={[-w * 0.18, 1.05, d / 2 + 0.012]} length={0.32} orientation="vertical" material={frameMat} />
      {/* Rain showerhead */}
      <CylinderPart pos={[0, h - 0.35, -d / 2 + 0.06]} rTop={0.016} height={0.35} material={frameMat} />
      <BoxPart pos={[0, h - 0.18, -d / 2 + 0.2]} size={[0.024, 0.024, 0.32]} material={frameMat} solid />
      <CylinderPart pos={[0, h - 0.2, -d / 2 + 0.34]} rTop={0.13} rBot={0.13} height={0.016} material={frameMat} />
    </group>
  );
};

const ShowerEnclosure2D: React.FC<AssetRender2DProps> = ({ width, depth, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill="#E0F2FE" fillOpacity={0.5} selected={selected} strokeWidth={1.4} />
    <line x1={-width / 2} y1={-depth / 2} x2={width / 2} y2={depth / 2} {...lineProps(selected, 0.85, '#64748B')} />
    <line x1={width / 2} y1={-depth / 2} x2={-width / 2} y2={depth / 2} {...lineProps(selected, 0.85, '#64748B')} />
    <circle cx={0} cy={0} r={45} fill="#64748B" />
  </g>
);

/* -------------------------------------------------------------------------- */
/* 4. Bathtub                                                                 */
/* -------------------------------------------------------------------------- */
const Bathtub3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const tubMat = resolveSlot(materials, 'primary', CERAMIC);
  const metalMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalBrushed);
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const wall = 0.08;

  return (
    <group>
      {/* Tub floor */}
      <RoundedBlock pos={[0, 0.08, 0]} size={[w, 0.16, d]} radius={0.14} material={tubMat} />
      {/* Raised walls forming hollow basin */}
      <BoxPart pos={[0, h / 2, -d / 2 + wall / 2]} size={[w - 0.1, h, wall]} material={tubMat} />
      <BoxPart pos={[0, h / 2, d / 2 - wall / 2]} size={[w - 0.1, h, wall]} material={tubMat} />
      <BoxPart pos={[-w / 2 + wall / 2, h / 2, 0]} size={[wall, h, d - 0.06]} material={tubMat} />
      <BoxPart pos={[w / 2 - wall / 2, h / 2, 0]} size={[wall, h, d - 0.06]} material={tubMat} />
      {/* Water surface hint */}
      <BoxPart pos={[0, h * 0.72, 0]} size={[w - wall * 2, 0.01, d - wall * 2]} material={{ preset: 'glass', color: '#BAE6FD' }} opacity={0.45} transparent castShadow={false} />
      {/* Floor-mounted filler faucet */}
      <CylinderPart pos={[w / 2 - 0.08, (h + 0.25) / 2, -d / 2 - 0.05]} rTop={0.02} rBot={0.024} height={h + 0.25} material={metalMat} />
      <BoxPart pos={[w / 2 - 0.14, h + 0.23, -d / 2 - 0.02]} size={[0.16, 0.022, 0.04]} material={metalMat} solid />
    </group>
  );
};

const Bathtub2D: React.FC<AssetRender2DProps> = ({ width, depth, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={120} fill="#FFFFFF" selected={selected} strokeWidth={1.4} />
    <SvgRect x={-width / 2 + 80} y={-depth / 2 + 80} w={width - 160} h={depth - 160} rx={140} fill="#E0F2FE" selected={selected} />
    <circle cx={width / 2 - 180} cy={0} r={32} fill="#64748B" />
  </g>
);

/* -------------------------------------------------------------------------- */
/* 5. Towel Rack                                                              */
/* -------------------------------------------------------------------------- */
const TowelRack3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const frameMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.metalDark);
  const towelMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.fabricNeutral);
  const style = getStrParam(params, 'style', 'ladder');
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);

  if (style === 'bar') {
    return (
      <group>
        <BoxPart pos={[-w / 2 + 0.03, h * 0.78, -d / 2 + 0.04]} size={[0.025, 0.025, 0.08]} material={frameMat} solid />
        <BoxPart pos={[w / 2 - 0.03, h * 0.78, -d / 2 + 0.04]} size={[0.025, 0.025, 0.08]} material={frameMat} solid />
        <CylinderPart pos={[0, h * 0.78, -d / 2 + 0.08]} rot={[0, 0, Math.PI / 2]} rTop={0.012} height={w} material={frameMat} />
        <RoundedBlock pos={[0, h * 0.52, -d / 2 + 0.08]} size={[w * 0.65, h * 0.52, 0.04]} radius={0.015} material={towelMat} />
      </group>
    );
  }

  // Leaning ladder rack
  return (
    <group rotation={[-0.14, 0, 0]}>
      <CylinderPart pos={[-w / 2 + 0.03, h / 2, 0]} rTop={0.016} height={h} material={frameMat} />
      <CylinderPart pos={[w / 2 - 0.03, h / 2, 0]} rTop={0.016} height={h} material={frameMat} />
      {[0.25, 0.48, 0.71, 0.9].map((t, i) => (
        <group key={i}>
          <CylinderPart pos={[0, h * t, 0]} rot={[0, 0, Math.PI / 2]} rTop={0.012} height={w - 0.06} material={frameMat} />
          {(i === 1 || i === 2) && (
            <RoundedBlock
              pos={[i === 1 ? -w * 0.08 : w * 0.1, h * t - 0.16, 0.012]}
              size={[w * 0.54, 0.34, 0.045]}
              radius={0.018}
              material={towelMat}
              shade={i === 1 ? 0 : -0.1}
            />
          )}
        </group>
      ))}
    </group>
  );
};

const TowelRack2D: React.FC<AssetRender2DProps> = ({ width, depth, selected }) => (
  <SvgRect x={-width / 2} y={-Math.max(80, depth) / 2} w={width} h={Math.max(80, depth)} rx={20} fill="#E2E8F0" selected={selected} />
);

export const BATHROOM_ASSETS: AssetDefinition[] = [
  {
    id: 'toilet',
    name: 'Toilet',
    category: 'bathroom',
    description: 'Modern ceramic toilet with tank, flush button, and contoured bowl',
    tags: ['wc', 'toilet', 'bathroom', 'bath'],
    defaultWidth: 400,
    defaultDepth: 680,
    defaultHeight: 780,
    minWidth: 340,
    maxWidth: 520,
    minDepth: 550,
    maxDepth: 800,
    minHeight: 650,
    maxHeight: 900,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Ceramic', default: CERAMIC },
      { id: 'secondary', label: 'Flush Trim', default: DEFAULT_MATERIALS.metalBrushed },
    ],
    defaultMaterials: {
      primary: CERAMIC,
      secondary: DEFAULT_MATERIALS.metalBrushed,
    },
    presets: [{ id: 'std', name: 'Standard', width: 400, depth: 680, height: 780 }],
    params: [],
    render3D: Toilet3D,
    render2D: Toilet2D,
  },
  {
    id: 'sink-vanity',
    name: 'Sink Vanity',
    category: 'bathroom',
    description: 'Bathroom vanity cabinet with basin, faucet, and optional wall mirror',
    tags: ['sink', 'vanity', 'basin', 'mirror', 'bath'],
    defaultWidth: 900,
    defaultDepth: 500,
    defaultHeight: 1800,
    minWidth: 500,
    maxWidth: 2000,
    minDepth: 380,
    maxDepth: 650,
    minHeight: 850,
    maxHeight: 2200,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Cabinet Wood', default: DEFAULT_MATERIALS.oakWood },
      { id: 'secondary', label: 'Counter & Basin', default: CERAMIC },
      { id: 'accent', label: 'Faucet & Frame', default: DEFAULT_MATERIALS.metalBrushed },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.oakWood,
      secondary: CERAMIC,
      accent: DEFAULT_MATERIALS.metalBrushed,
    },
    presets: [
      { id: 'compact', name: 'Compact 60cm', width: 600, depth: 460, height: 1750 },
      { id: 'double', name: 'Wide 1.4m', width: 1400, depth: 520, height: 1800 },
    ],
    params: [{ id: 'showMirror', label: 'Show Wall Mirror', type: 'boolean', default: true }],
    render3D: SinkVanity3D,
    render2D: SinkVanity2D,
  },
  {
    id: 'shower-enclosure',
    name: 'Shower Enclosure',
    category: 'bathroom',
    description: 'Tiled curb tray with frameless glass panels and rain showerhead',
    tags: ['shower', 'glass', 'bath', 'wet'],
    defaultWidth: 1000,
    defaultDepth: 1000,
    defaultHeight: 2150,
    minWidth: 750,
    maxWidth: 2200,
    minDepth: 750,
    maxDepth: 1800,
    minHeight: 1900,
    maxHeight: 2500,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Tray Tile', default: DEFAULT_MATERIALS.tileLight },
      { id: 'secondary', label: 'Hardware', default: DEFAULT_MATERIALS.metalDark },
      { id: 'accent', label: 'Glass Panels', default: DEFAULT_MATERIALS.glassRailing },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.tileLight,
      secondary: DEFAULT_MATERIALS.metalDark,
      accent: DEFAULT_MATERIALS.glassRailing,
    },
    presets: [
      { id: 'sq', name: 'Square 1.0×1.0m', width: 1000, depth: 1000, height: 2150 },
      { id: 'walkin', name: 'Walk-in 1.4×0.9m', width: 1400, depth: 900, height: 2150 },
    ],
    params: [],
    render3D: ShowerEnclosure3D,
    render2D: ShowerEnclosure2D,
  },
  {
    id: 'bathtub',
    name: 'Bathtub',
    category: 'bathroom',
    description: 'Modern freestanding soaking tub with floor-mounted filler faucet',
    tags: ['tub', 'bath', 'soak', 'bathroom'],
    defaultWidth: 1650,
    defaultDepth: 780,
    defaultHeight: 580,
    minWidth: 1250,
    maxWidth: 2100,
    minDepth: 650,
    maxDepth: 1100,
    minHeight: 450,
    maxHeight: 750,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Tub Shell', default: CERAMIC },
      { id: 'secondary', label: 'Faucet', default: DEFAULT_MATERIALS.metalBrushed },
    ],
    defaultMaterials: {
      primary: CERAMIC,
      secondary: DEFAULT_MATERIALS.metalBrushed,
    },
    presets: [{ id: 'std', name: 'Standard 1.65m', width: 1650, depth: 780, height: 580 }],
    params: [],
    render3D: Bathtub3D,
    render2D: Bathtub2D,
  },
  {
    id: 'towel-rack',
    name: 'Towel Rack',
    category: 'bathroom',
    description: 'Leaning ladder or wall-mounted towel bar with draped towels',
    tags: ['towel', 'ladder', 'rack', 'bath', 'laundry'],
    defaultWidth: 550,
    defaultDepth: 220,
    defaultHeight: 1600,
    minWidth: 350,
    maxWidth: 1100,
    minDepth: 100,
    maxDepth: 400,
    minHeight: 600,
    maxHeight: 2000,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Frame', default: DEFAULT_MATERIALS.metalDark },
      { id: 'secondary', label: 'Towels', default: DEFAULT_MATERIALS.fabricNeutral },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.metalDark,
      secondary: DEFAULT_MATERIALS.fabricNeutral,
    },
    presets: [
      { id: 'ladder', name: 'Leaning Ladder', width: 550, depth: 220, height: 1600, params: { style: 'ladder' } },
      { id: 'bar', name: 'Wall Bar', width: 650, depth: 120, height: 1150, params: { style: 'bar' } },
    ],
    params: [
      {
        id: 'style',
        label: 'Mount Style',
        type: 'select',
        default: 'ladder',
        options: [
          { value: 'ladder', label: 'Ladder Rack' },
          { value: 'bar', label: 'Wall Bar' },
        ],
      },
    ],
    render3D: TowelRack3D,
    render2D: TowelRack2D,
  },
];
