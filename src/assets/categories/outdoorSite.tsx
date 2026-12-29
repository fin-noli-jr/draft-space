import React from 'react';
import { DEFAULT_MATERIALS } from '@/core/constants';
import type { AssetDefinition, AssetRender2DProps, AssetRender3DProps } from '@/types/assets';
import { lineProps, slotHex, SvgRect } from '../primitives2d';
import {
  BoxPart,
  CylinderPart,
  getStrParam,
  mm,
  resolveSlot,
  RoundedBlock,
  SpherePart,
} from '../primitives3d';

/* -------------------------------------------------------------------------- */
/* 1. Car Guide (Sedan / SUV)                                                 */
/* -------------------------------------------------------------------------- */
const CarGuide3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const bodyMat = resolveSlot(materials, 'primary', { preset: 'metal', color: '#94A3B8' });
  const glassMat = resolveSlot(materials, 'secondary', { preset: 'glass', color: '#CBD5E1' });
  const style = getStrParam(params, 'bodyStyle', 'suv');
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const wheelR = style === 'suv' ? 0.36 : 0.31;
  const wheelT = 0.22;
  const bodyH = style === 'suv' ? h * 0.44 : h * 0.38;
  const cabinD = style === 'suv' ? d * 0.62 : d * 0.48;
  const cabinZ = style === 'suv' ? d * 0.08 : d * 0.04;

  return (
    <group>
      {/* 4 Wheels */}
      {[
        [-w / 2 + 0.08, -d * 0.31],
        [w / 2 - 0.08, -d * 0.31],
        [-w / 2 + 0.08, d * 0.31],
        [w / 2 - 0.08, d * 0.31],
      ].map(([wx, wz], i) => (
        <CylinderPart
          key={i}
          pos={[wx, wheelR, wz]}
          rot={[0, 0, Math.PI / 2]}
          rTop={wheelR}
          height={wheelT}
          segments={18}
          material={{ preset: 'concrete', color: '#1F2937' }}
          opacity={0.78}
          transparent
        />
      ))}
      {/* Lower body shell */}
      <RoundedBlock
        pos={[0, wheelR * 0.8 + bodyH / 2, 0]}
        size={[w, bodyH, d]}
        radius={0.14}
        material={bodyMat}
        opacity={0.62}
        transparent
      />
      {/* Upper greenhouse cabin */}
      <RoundedBlock
        pos={[0, wheelR * 0.8 + bodyH + (h - wheelR * 0.8 - bodyH) / 2 - 0.02, cabinZ]}
        size={[w * 0.84, h - wheelR * 0.8 - bodyH + 0.04, cabinD]}
        radius={0.12}
        material={glassMat}
        opacity={0.48}
        transparent
      />
      {/* Subtle windshield / headlight markers at -Z front */}
      <BoxPart pos={[-w * 0.34, wheelR * 0.8 + bodyH * 0.68, -d / 2 + 0.02]} size={[0.32, 0.1, 0.05]} material={{ preset: 'paint', color: '#FEF08A' }} solid castShadow={false} />
      <BoxPart pos={[w * 0.34, wheelR * 0.8 + bodyH * 0.68, -d / 2 + 0.02]} size={[0.32, 0.1, 0.05]} material={{ preset: 'paint', color: '#FEF08A' }} solid castShadow={false} />
    </group>
  );
};

const CarGuide2D: React.FC<AssetRender2DProps> = ({ width, depth, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={220} fill="#E2E8F0" fillOpacity={0.65} strokeDasharray="8 5" selected={selected} strokeWidth={1.3} />
    <SvgRect x={-width * 0.4} y={-depth * 0.18} w={width * 0.8} h={depth * 0.48} rx={140} fill="#CBD5E1" fillOpacity={0.75} selected={selected} />
    <line x1={-width * 0.32} y1={-depth * 0.18} x2={width * 0.32} y2={-depth * 0.18} {...lineProps(selected, 1.2, '#475569')} />
    <text
      x={0}
      y={depth * 0.08}
      textAnchor="middle"
      fontSize={Math.max(180, width * 0.14)}
      fill="#475569"
      fontWeight={600}
    >
      CAR
    </text>
  </g>
);

/* -------------------------------------------------------------------------- */
/* 2. Fence Segment                                                           */
/* -------------------------------------------------------------------------- */
const FenceSegment3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const postMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.metalDark);
  const slatMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.woodDeck);
  const style = getStrParam(params, 'style', 'horizontal-slats');
  const w = mm(width);
  const d = Math.max(0.06, mm(depth));
  const h = mm(height);
  const spans = Math.max(1, Math.ceil(width / 2000));
  const spanW = w / spans;

  return (
    <group>
      {Array.from({ length: spans + 1 }).map((_, i) => (
        <BoxPart key={`p-${i}`} pos={[-w / 2 + i * spanW, h / 2, 0]} size={[0.09, h, 0.09]} material={postMat} solid />
      ))}
      {style === 'horizontal-slats' ? (
        Array.from({ length: Math.max(4, Math.floor((h - 0.15) / 0.14)) }).map((_, i, arr) => {
          const sy = 0.14 + (i / Math.max(1, arr.length - 1)) * (h - 0.24);
          return <BoxPart key={i} pos={[0, sy, 0]} size={[w - 0.06, 0.095, d * 0.35]} material={slatMat} />;
        })
      ) : (
        Array.from({ length: Math.max(4, Math.floor(width / 120)) }).map((_, i, arr) => {
          const sx = -w / 2 + ((i + 0.5) / arr.length) * w;
          return <BoxPart key={i} pos={[sx, h / 2 + 0.04, 0]} size={[0.075, h - 0.12, d * 0.35]} material={slatMat} />;
        })
      )}
    </group>
  );
};

const FenceSegment2D: React.FC<AssetRender2DProps> = ({ width, depth, selected }) => (
  <SvgRect x={-width / 2} y={-Math.max(80, depth) / 2} w={width} h={Math.max(80, depth)} fill="#64748B" selected={selected} />
);

/* -------------------------------------------------------------------------- */
/* 3. Stylized Architectural Tree                                             */
/* -------------------------------------------------------------------------- */
const TreeStylized3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const foliageMat = resolveSlot(materials, 'primary', { preset: 'grass', color: '#6E9356' });
  const trunkMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.walnutWood);
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const r = Math.min(w, d) / 2;
  const trunkH = h * 0.44;

  return (
    <group>
      {/* Tapered architectural trunk */}
      <CylinderPart pos={[0, trunkH / 2, 0]} rTop={Math.max(0.06, r * 0.08)} rBot={Math.max(0.09, r * 0.13)} height={trunkH} segments={10} material={trunkMat} />
      {/* Multi-tier soft canopy spheres */}
      <SpherePart pos={[0, trunkH + r * 0.55, 0]} radius={r * 0.62} scale={[1, 0.85, 1]} segments={14} material={foliageMat} />
      <SpherePart pos={[r * 0.32, trunkH + r * 0.35, r * 0.18]} radius={r * 0.42} segments={12} material={foliageMat} shade={0.08} />
      <SpherePart pos={[-r * 0.3, trunkH + r * 0.38, -r * 0.2]} radius={r * 0.44} segments={12} material={foliageMat} shade={-0.06} />
      <SpherePart pos={[0, trunkH + r * 0.92, -r * 0.08]} radius={r * 0.4} segments={12} material={foliageMat} shade={0.12} />
    </group>
  );
};

const TreeStylized2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const r = Math.min(width, depth) / 2;
  return (
    <g>
      <circle cx={0} cy={0} r={r} fill={slotHex(materials, 'primary', '#6E9356', 0.28)} fillOpacity={0.62} {...lineProps(selected, 1.3, '#4D7C0F')} />
      <circle cx={0} cy={0} r={r * 0.14} fill="#7D5A40" />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Planter Box                                                             */
/* -------------------------------------------------------------------------- */
const PlanterBox3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const boxMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.concreteFloor);
  const foliageMat = resolveSlot(materials, 'secondary', { preset: 'grass', color: '#5E7C4B' });
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const boxH = Math.min(0.55, h * 0.56);
  const shrubs = Math.max(2, Math.round(width / 380));

  return (
    <group>
      <BoxPart pos={[0, boxH / 2, 0]} size={[w, boxH, d]} material={boxMat} />
      <BoxPart pos={[0, boxH - 0.02, 0]} size={[w - 0.08, 0.05, d - 0.08]} material={{ preset: 'concrete', color: '#4B3629' }} solid />
      {/* Lush shrubs inside trough */}
      {Array.from({ length: shrubs }).map((_, i) => {
        const sx = -(w - 0.28) / 2 + (shrubs === 1 ? 0 : (i / (shrubs - 1)) * (w - 0.28));
        const r = Math.min(d * 0.36, 0.24) + (i % 2) * 0.04;
        return (
          <SpherePart
            key={i}
            pos={[sx, boxH + r * 0.62, ((i % 2) - 0.5) * 0.06]}
            radius={r}
            scale={[1, 0.85 + (i % 2) * 0.18, 1]}
            segments={12}
            material={foliageMat}
            shade={(i % 3 - 1) * 0.08}
          />
        );
      })}
    </group>
  );
};

const PlanterBox2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const shrubs = Math.max(2, Math.round(width / 380));
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={slotHex(materials, 'primary', '#CBC8C2')} selected={selected} />
      {Array.from({ length: shrubs }).map((_, i) => {
        const sx = -(width - 240) / 2 + (shrubs === 1 ? 0 : (i / (shrubs - 1)) * (width - 240));
        return <circle key={i} cx={sx} cy={0} r={Math.min(depth * 0.34, 180)} fill={slotHex(materials, 'secondary', '#5E7C4B', 0.15)} {...lineProps(selected, 0.8, '#3F6212')} />;
      })}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Patio Pad / Deck                                                        */
/* -------------------------------------------------------------------------- */
const PatioPad3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const padMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.woodDeck);
  const trimMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const w = mm(width);
  const d = mm(depth);
  const h = Math.max(0.03, mm(height));

  return (
    <group>
      <BoxPart pos={[0, h / 2, 0]} size={[w, h, d]} material={padMat} />
      <BoxPart pos={[0, h / 2 - 0.004, 0]} size={[w + 0.04, h * 0.72, d + 0.04]} material={trimMat} solid />
    </group>
  );
};

const PatioPad2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => (
  <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={slotHex(materials, 'primary', '#A97C50', 0.35)} selected={selected} />
);

export const OUTDOOR_SITE_ASSETS: AssetDefinition[] = [
  {
    id: 'car-guide',
    name: 'Carport Vehicle Guide',
    category: 'outdoor-site',
    description: 'Translucent SUV or sedan silhouette (1850×4600mm) to check real carport clearance',
    tags: ['car', 'vehicle', 'suv', 'sedan', 'garage', 'carport', 'parking'],
    defaultWidth: 1850,
    defaultDepth: 4600,
    defaultHeight: 1680,
    minWidth: 1500,
    maxWidth: 2300,
    minDepth: 3500,
    maxDepth: 5800,
    minHeight: 1300,
    maxHeight: 2200,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Body Tint', default: { preset: 'metal', color: '#94A3B8' } },
      { id: 'secondary', label: 'Cabin Glass', default: { preset: 'glass', color: '#CBD5E1' } },
    ],
    defaultMaterials: {
      primary: { preset: 'metal', color: '#94A3B8' },
      secondary: { preset: 'glass', color: '#CBD5E1' },
    },
    presets: [
      { id: 'suv', name: 'SUV 1.85×4.6m', width: 1850, depth: 4600, height: 1680, params: { bodyStyle: 'suv' } },
      { id: 'sedan', name: 'Sedan 1.8×4.5m', width: 1800, depth: 4500, height: 1450, params: { bodyStyle: 'sedan' } },
      { id: 'pickup', name: 'Pickup 1.9×5.3m', width: 1900, depth: 5300, height: 1820, params: { bodyStyle: 'suv' } },
    ],
    params: [
      {
        id: 'bodyStyle',
        label: 'Body Style',
        type: 'select',
        default: 'suv',
        options: [
          { value: 'suv', label: 'SUV' },
          { value: 'sedan', label: 'Sedan' },
        ],
      },
    ],
    render3D: CarGuide3D,
    render2D: CarGuide2D,
  },
  {
    id: 'fence-segment',
    name: 'Fence Segment',
    category: 'outdoor-site',
    description: 'Boundary fence with steel posts and horizontal or vertical timber slats',
    tags: ['fence', 'gate', 'privacy', 'yard', 'boundary'],
    defaultWidth: 3000,
    defaultDepth: 100,
    defaultHeight: 1600,
    minWidth: 800,
    maxWidth: 10000,
    minDepth: 60,
    maxDepth: 250,
    minHeight: 800,
    maxHeight: 2600,
    defaultElevationMm: 0,
    wallSnap: 'center',
    materialSlots: [
      { id: 'primary', label: 'Posts', default: DEFAULT_MATERIALS.metalDark },
      { id: 'secondary', label: 'Slats', default: DEFAULT_MATERIALS.woodDeck },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.metalDark,
      secondary: DEFAULT_MATERIALS.woodDeck,
    },
    presets: [
      { id: 'horiz', name: 'Horizontal Slats', width: 3000, depth: 100, height: 1600, params: { style: 'horizontal-slats' } },
      { id: 'vert', name: 'Vertical Pickets', width: 3000, depth: 100, height: 1600, params: { style: 'vertical-slats' } },
    ],
    params: [
      {
        id: 'style',
        label: 'Slat Orientation',
        type: 'select',
        default: 'horizontal-slats',
        options: [
          { value: 'horizontal-slats', label: 'Horizontal' },
          { value: 'vertical-slats', label: 'Vertical' },
        ],
      },
    ],
    render3D: FenceSegment3D,
    render2D: FenceSegment2D,
  },
  {
    id: 'tree-stylized',
    name: 'Architectural Tree',
    category: 'outdoor-site',
    description: 'Stylized maquette tree with tapered trunk and layered canopy',
    tags: ['tree', 'landscape', 'garden', 'yard', 'plant'],
    defaultWidth: 2600,
    defaultDepth: 2600,
    defaultHeight: 4200,
    minWidth: 1200,
    maxWidth: 6000,
    minDepth: 1200,
    maxDepth: 6000,
    minHeight: 2000,
    maxHeight: 9000,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Canopy Foliage', default: { preset: 'grass', color: '#6E9356' } },
      { id: 'secondary', label: 'Trunk', default: DEFAULT_MATERIALS.walnutWood },
    ],
    defaultMaterials: {
      primary: { preset: 'grass', color: '#6E9356' },
      secondary: DEFAULT_MATERIALS.walnutWood,
    },
    presets: [
      { id: 'small', name: 'Ornamental 3m', width: 1800, depth: 1800, height: 3000 },
      { id: 'shade', name: 'Shade Tree 4.8m', width: 3200, depth: 3200, height: 4800 },
    ],
    params: [],
    render3D: TreeStylized3D,
    render2D: TreeStylized2D,
  },
  {
    id: 'planter-box',
    name: 'Planter Box',
    category: 'outdoor-site',
    description: 'Concrete or wood trough filled with lush evergreen shrubs',
    tags: ['planter', 'plant', 'garden', 'rooftop', 'shrub'],
    defaultWidth: 1400,
    defaultDepth: 480,
    defaultHeight: 900,
    minWidth: 450,
    maxWidth: 3600,
    minDepth: 320,
    maxDepth: 1000,
    minHeight: 450,
    maxHeight: 1600,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Planter Trough', default: DEFAULT_MATERIALS.concreteFloor },
      { id: 'secondary', label: 'Foliage', default: { preset: 'grass', color: '#5E7C4B' } },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.concreteFloor,
      secondary: { preset: 'grass', color: '#5E7C4B' },
    },
    presets: [
      { id: 'std', name: 'Long Trough 1.4m', width: 1400, depth: 480, height: 900 },
      { id: 'cube', name: 'Square Pot 60cm', width: 600, depth: 600, height: 950 },
    ],
    params: [],
    render3D: PlanterBox3D,
    render2D: PlanterBox2D,
  },
  {
    id: 'patio-pad',
    name: 'Patio / Deck Pad',
    category: 'outdoor-site',
    description: 'Low timber deck or concrete stepping pad for yards and rooftops',
    tags: ['patio', 'deck', 'pad', 'outdoor', 'rooftop'],
    defaultWidth: 3200,
    defaultDepth: 2400,
    defaultHeight: 80,
    minWidth: 600,
    maxWidth: 10000,
    minDepth: 600,
    maxDepth: 8000,
    minHeight: 30,
    maxHeight: 300,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Deck Surface', default: DEFAULT_MATERIALS.woodDeck },
      { id: 'secondary', label: 'Border Trim', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.woodDeck,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [
      { id: 'wood-deck', name: 'Timber Deck 3.2×2.4m', width: 3200, depth: 2400, height: 80 },
      { id: 'concrete', name: 'Stepping Pad 1.2×0.9m', width: 1200, depth: 900, height: 60, materials: { primary: DEFAULT_MATERIALS.concreteFloor, secondary: DEFAULT_MATERIALS.concreteDark } },
    ],
    params: [],
    render3D: PatioPad3D,
    render2D: PatioPad2D,
  },
];
