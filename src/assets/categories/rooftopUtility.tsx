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

/* -------------------------------------------------------------------------- */
/* 1. BBQ Grill Station                                                       */
/* -------------------------------------------------------------------------- */
const BbqGrillStation3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const counterMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.concreteDark);
  const steelMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalBrushed);
  const topMat = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.concreteFloor);
  const hoodOpen = getBoolParam(params, 'hoodOpen', false);

  const w = mm(width);
  const d = mm(depth);
  const counterH = Math.min(0.92, mm(height) * 0.72);
  const grillW = Math.min(0.86, w * 0.48);
  const grillX = -w * 0.14;

  return (
    <group>
      {/* Stone/Concrete outdoor counter body */}
      <BoxPart pos={[0, counterH / 2, 0]} size={[w, counterH, d]} material={counterMat} />
      <BoxPart pos={[0, counterH + 0.02, 0]} size={[w + 0.03, 0.04, d + 0.03]} material={topMat} />
      {/* Cabinet doors below prep shelf */}
      <BoxPart pos={[w * 0.28, counterH * 0.48, d / 2 + 0.01]} size={[w * 0.34, counterH * 0.76, 0.02]} material={steelMat} solid />
      <HandleBar pos={[w * 0.28, counterH * 0.74, d / 2 + 0.03]} length={0.14} material={DEFAULT_MATERIALS.metalDark} />
      {/* Grill firebox + stainless knobs */}
      <BoxPart pos={[grillX, counterH + 0.08, 0.02]} size={[grillW, 0.12, d * 0.8]} material={DEFAULT_MATERIALS.metalDark} solid />
      {[-0.26, -0.13, 0, 0.13, 0.26].map((kx, i) => (
        <CylinderPart
          key={i}
          pos={[grillX + kx * grillW, counterH + 0.08, d * 0.44]}
          rot={[Math.PI / 2, 0, 0]}
          rTop={0.022}
          height={0.03}
          material={steelMat}
        />
      ))}
      {/* Grill grates */}
      <BoxPart pos={[grillX, counterH + 0.145, 0.02]} size={[grillW - 0.06, 0.015, d * 0.68]} material={{ preset: 'metal', color: '#374151' }} solid />
      {/* Stainless hood */}
      <group position={[grillX, counterH + 0.15, -d * 0.34]} rotation={[hoodOpen ? -0.95 : 0, 0, 0]}>
        <RoundedBlock pos={[0, 0.14, d * 0.34]} size={[grillW, 0.26, d * 0.72]} radius={0.04} material={steelMat} />
        <HandleBar pos={[0, 0.12, d * 0.72]} length={grillW * 0.68} material={DEFAULT_MATERIALS.metalDark} />
      </group>
    </group>
  );
};

const BbqGrillStation2D: React.FC<AssetRender2DProps> = ({ width, depth, selected }) => {
  const grillW = Math.min(860, width * 0.48);
  const grillX = -width * 0.14;
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill="#CBD5E1" selected={selected} strokeWidth={1.4} />
      <SvgRect x={grillX - grillW / 2} y={-depth * 0.38} w={grillW} h={depth * 0.76} fill="#64748B" selected={selected} />
      {[-0.25, 0, 0.25].map((t, i) => (
        <line key={i} x1={grillX - grillW * 0.4} y1={t * depth} x2={grillX + grillW * 0.4} y2={t * depth} {...lineProps(selected, 1, '#E2E8F0')} />
      ))}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Outdoor Bar Counter                                                     */
/* -------------------------------------------------------------------------- */
const OutdoorBarCounter3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const slatMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.woodDeck);
  const topMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.concreteFloor);
  const metalMat = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.metalDark);
  const showStools = getBoolParam(params, 'showStools', true);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const bodyD = Math.min(0.62, d * 0.66);
  const bodyZ = -d / 2 + bodyD / 2;
  const slats = Math.max(4, Math.floor(width / 110));
  const stoolCount = Math.max(2, Math.min(5, Math.floor(width / 620)));

  return (
    <group>
      {/* Core bar structure */}
      <BoxPart pos={[0, (h - 0.05) / 2, bodyZ]} size={[w - 0.04, h - 0.05, bodyD - 0.04]} material={metalMat} solid />
      {/* Vertical timber slats along front facade */}
      {Array.from({ length: slats }).map((_, i) => {
        const sx = -(w - 0.06) / 2 + ((i + 0.5) / slats) * (w - 0.06);
        return <BoxPart key={i} pos={[sx, (h - 0.05) / 2, bodyZ + bodyD / 2]} size={[0.065, h - 0.06, 0.03]} material={slatMat} />;
      })}
      {/* Bar concrete top with guest overhang */}
      <BoxPart pos={[0, h - 0.025, 0.04]} size={[w + 0.06, 0.05, bodyD + 0.24]} material={topMat} />
      {/* Brass/Dark steel footrest rail */}
      <CylinderPart pos={[0, 0.2, bodyZ + bodyD / 2 + 0.1]} rot={[0, 0, Math.PI / 2]} rTop={0.016} height={w - 0.16} material={metalMat} />

      {/* Outdoor bar stools */}
      {showStools &&
        Array.from({ length: stoolCount }).map((_, i) => {
          const sx = -(w - 0.24) / 2 + ((i + 0.5) / stoolCount) * (w - 0.24);
          const sz = d / 2 - 0.12;
          return (
            <group key={i} position={[sx, 0, sz]}>
              <CylinderPart pos={[0, 0.36, 0]} rTop={0.022} rBot={0.028} height={0.72} material={metalMat} />
              <CylinderPart pos={[0, 0.015, 0]} rTop={0.19} rBot={0.2} height={0.03} material={metalMat} />
              <CylinderPart pos={[0, 0.74, 0]} rTop={0.17} rBot={0.16} height={0.045} material={slatMat} />
            </group>
          );
        })}
    </group>
  );
};

const OutdoorBarCounter2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, params, selected }) => {
  const showStools = getBoolParam(params, 'showStools', true);
  const bodyD = Math.min(620, depth * 0.66);
  const stoolCount = Math.max(2, Math.min(5, Math.floor(width / 620)));
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={bodyD + 160} fill={slotHex(materials, 'primary', '#A97C50', 0.3)} selected={selected} strokeWidth={1.4} />
      {showStools &&
        Array.from({ length: stoolCount }).map((_, i) => {
          const sx = -(width - 240) / 2 + ((i + 0.5) / stoolCount) * (width - 240);
          return <circle key={i} cx={sx} cy={depth / 2 - 120} r={145} fill="#E2E8F0" {...lineProps(selected, 1.1)} />;
        })}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Outdoor Lounger                                                         */
/* -------------------------------------------------------------------------- */
const OutdoorLounger3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const woodMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.woodDeck);
  const cushionMat = resolveSlot(materials, 'secondary', { preset: 'fabric', color: '#EFEAE1' });
  const w = mm(width);
  const d = mm(depth);
  const deckH = Math.min(0.36, mm(height) * 0.48);

  return (
    <group>
      {/* Low frame legs */}
      <BoxPart pos={[-w / 2 + 0.06, deckH / 2, -d / 2 + 0.16]} size={[0.06, deckH, 0.06]} material={woodMat} />
      <BoxPart pos={[w / 2 - 0.06, deckH / 2, -d / 2 + 0.16]} size={[0.06, deckH, 0.06]} material={woodMat} />
      <BoxPart pos={[-w / 2 + 0.06, deckH / 2, d / 2 - 0.16]} size={[0.06, deckH, 0.06]} material={woodMat} />
      <BoxPart pos={[w / 2 - 0.06, deckH / 2, d / 2 - 0.16]} size={[0.06, deckH, 0.06]} material={woodMat} />
      {/* Slatted wood deck frame */}
      <BoxPart pos={[0, deckH, 0]} size={[w, 0.055, d]} material={woodMat} />
      {/* Flat mattress pad */}
      <RoundedBlock pos={[0, deckH + 0.065, d * 0.16]} size={[w - 0.06, 0.08, d * 0.64]} radius={0.025} material={cushionMat} />
      {/* Reclined backrest */}
      <group position={[0, deckH + 0.04, -d * 0.16]} rotation={[0.52, 0, 0]}>
        <RoundedBlock pos={[0, 0.04, -d * 0.18]} size={[w - 0.06, 0.08, d * 0.36]} radius={0.025} material={cushionMat} />
        <RoundedBlock pos={[0, 0.1, -d * 0.28]} size={[w * 0.72, 0.08, 0.22]} radius={0.03} material={cushionMat} shade={-0.06} />
      </group>
    </group>
  );
};

const OutdoorLounger2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={40} fill={slotHex(materials, 'secondary', '#EFEAE1')} selected={selected} />
    <line x1={-width / 2 + 40} y1={-depth * 0.14} x2={width / 2 - 40} y2={-depth * 0.14} {...lineProps(selected, 1, '#64748B')} />
    <SvgRect x={-width * 0.35} y={-depth / 2 + 90} w={width * 0.7} h={180} rx={40} fill="#CBD5E1" selected={selected} />
  </g>
);

/* -------------------------------------------------------------------------- */
/* 4. Washing Machine                                                         */
/* -------------------------------------------------------------------------- */
const WashingMachine3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const bodyMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.metalWhite);
  const trimMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const drumR = Math.min(0.22, w * 0.34, h * 0.26);

  return (
    <group>
      <BoxPart pos={[0, h / 2, 0]} size={[w, h, d]} material={bodyMat} solid />
      {/* Control strip & detergent drawer */}
      <BoxPart pos={[0, h - 0.08, d / 2 + 0.008]} size={[w - 0.02, 0.12, 0.018]} material={bodyMat} shade={-0.06} solid />
      <BoxPart pos={[-w * 0.3, h - 0.08, d / 2 + 0.018]} size={[w * 0.26, 0.075, 0.012]} material={bodyMat} shade={-0.1} solid />
      {/* Control dial */}
      <CylinderPart pos={[0, h - 0.08, d / 2 + 0.024]} rot={[Math.PI / 2, 0, 0]} rTop={0.028} height={0.02} material={trimMat} />
      {/* Front-load glass drum door */}
      <CylinderPart pos={[0, h * 0.44, d / 2 + 0.016]} rot={[Math.PI / 2, 0, 0]} rTop={drumR + 0.032} height={0.03} material={trimMat} segments={24} />
      <CylinderPart pos={[0, h * 0.44, d / 2 + 0.022]} rot={[Math.PI / 2, 0, 0]} rTop={drumR} height={0.022} material={{ preset: 'glass', color: '#475569' }} segments={24} opacity={0.78} transparent />
    </group>
  );
};

const WashingMachine2D: React.FC<AssetRender2DProps> = ({ width, depth, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={30} fill="#F1F5F9" selected={selected} strokeWidth={1.4} />
    <circle cx={0} cy={0} r={Math.min(width, depth) * 0.32} fill="#CBD5E1" {...lineProps(selected, 1.1)} />
    <line x1={-width / 2} y1={depth / 2 - 120} x2={width / 2} y2={depth / 2 - 120} {...lineProps(selected, 1, '#64748B')} />
  </g>
);

/* -------------------------------------------------------------------------- */
/* 5. Utility Sink                                                            */
/* -------------------------------------------------------------------------- */
const UtilitySink3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const baseMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.concreteFloor);
  const basinMat = resolveSlot(materials, 'secondary', { preset: 'tile', color: '#F5F5F4' });
  const faucetMat = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.metalBrushed);
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);

  return (
    <group>
      {/* Heavy-duty legs */}
      {[
        [-w / 2 + 0.05, -d / 2 + 0.05],
        [w / 2 - 0.05, -d / 2 + 0.05],
        [-w / 2 + 0.05, d / 2 - 0.05],
        [w / 2 - 0.05, d / 2 - 0.05],
      ].map(([lx, lz], i) => (
        <BoxPart key={i} pos={[lx, (h - 0.32) / 2, lz]} size={[0.05, h - 0.32, 0.05]} material={baseMat} />
      ))}
      {/* Deep laundry scrub basin */}
      <BoxPart pos={[0, h - 0.16, 0]} size={[w, 0.32, d]} material={basinMat} />
      <BoxPart pos={[0, h + 0.005, 0.02]} size={[w - 0.1, 0.012, d - 0.14]} material={{ preset: 'concrete', color: '#94A3B8' }} solid />
      {/* Tall gooseneck faucet */}
      <CylinderPart pos={[0, h + 0.16, -d / 2 + 0.06]} rTop={0.015} height={0.32} material={faucetMat} />
      <BoxPart pos={[0, h + 0.31, -d / 2 + 0.14]} size={[0.024, 0.024, 0.16]} material={faucetMat} solid />
    </group>
  );
};

const UtilitySink2D: React.FC<AssetRender2DProps> = ({ width, depth, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={25} fill="#F8FAFC" selected={selected} />
    <SvgRect x={-width / 2 + 60} y={-depth / 2 + 90} w={width - 120} h={depth - 150} rx={30} fill="#E2E8F0" selected={selected} />
    <circle cx={0} cy={30} r={24} fill="#64748B" />
  </g>
);

/* -------------------------------------------------------------------------- */
/* 6. Clothes Drying Rack                                                     */
/* -------------------------------------------------------------------------- */
const ClothesDryingRack3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const frameMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.metalBrushed);
  const accentMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.fabricNeutral);
  const style = getStrParam(params, 'style', 'x-frame');
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const lines = Math.max(4, Math.floor(depth / 110));

  return (
    <group>
      {style === 'x-frame' ? (
        <>
          {[-w * 0.42, w * 0.42].map((lx, i) => (
            <group key={i}>
              <CylinderPart pos={[lx, h / 2, 0]} rot={[0.42, 0, 0]} rTop={0.014} height={h * 1.08} material={frameMat} />
              <CylinderPart pos={[lx, h / 2, 0]} rot={[-0.42, 0, 0]} rTop={0.014} height={h * 1.08} material={frameMat} />
            </group>
          ))}
        </>
      ) : (
        <>
          <CylinderPart pos={[-w * 0.46, h / 2, 0]} rTop={0.018} height={h} material={frameMat} />
          <CylinderPart pos={[w * 0.46, h / 2, 0]} rTop={0.018} height={h} material={frameMat} />
          <BoxPart pos={[-w * 0.46, 0.02, 0]} size={[0.04, 0.04, d]} material={frameMat} solid />
          <BoxPart pos={[w * 0.46, 0.02, 0]} size={[0.04, 0.04, d]} material={frameMat} solid />
        </>
      )}

      {/* Side rails & horizontal drying rods */}
      <CylinderPart pos={[0, h - 0.04, -d / 2 + 0.04]} rot={[0, 0, Math.PI / 2]} rTop={0.012} height={w} material={frameMat} />
      <CylinderPart pos={[0, h - 0.04, d / 2 - 0.04]} rot={[0, 0, Math.PI / 2]} rTop={0.012} height={w} material={frameMat} />
      {Array.from({ length: lines }).map((_, i) => {
        const lz = -d / 2 + 0.06 + (i / Math.max(1, lines - 1)) * (d - 0.12);
        return (
          <group key={i}>
            <CylinderPart pos={[0, h - 0.04, lz]} rot={[0, 0, Math.PI / 2]} rTop={0.006} height={w - 0.04} material={frameMat} />
            {i === 1 && (
              <BoxPart pos={[-w * 0.18, h - 0.26, lz]} size={[0.42, 0.44, 0.018]} material={accentMat} />
            )}
            {i === Math.max(0, lines - 2) && (
              <BoxPart pos={[w * 0.2, h - 0.22, lz]} size={[0.36, 0.36, 0.018]} material={DEFAULT_MATERIALS.fabricSage} />
            )}
          </group>
        );
      })}
    </group>
  );
};

const ClothesDryingRack2D: React.FC<AssetRender2DProps> = ({ width, depth, selected }) => {
  const lines = Math.max(4, Math.floor(depth / 120));
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill="#F8FAFC" fillOpacity={0.5} strokeDasharray="5 3" selected={selected} />
      {Array.from({ length: lines }).map((_, i) => {
        const y = -depth / 2 + ((i + 0.5) / lines) * depth;
        return <line key={i} x1={-width / 2 + 30} y1={y} x2={width / 2 - 30} y2={y} {...lineProps(selected, 0.85, '#64748B')} />;
      })}
    </g>
  );
};

export const ROOFTOP_UTILITY_ASSETS: AssetDefinition[] = [
  {
    id: 'bbq-grill-station',
    name: 'BBQ Grill Station',
    category: 'rooftop-utility',
    description: 'Built-in outdoor BBQ counter with stainless hood grill and prep shelf',
    tags: ['bbq', 'grill', 'rooftop', 'party', 'outdoor', 'kitchen'],
    defaultWidth: 1800,
    defaultDepth: 680,
    defaultHeight: 1220,
    minWidth: 1000,
    maxWidth: 3600,
    minDepth: 550,
    maxDepth: 950,
    minHeight: 1000,
    maxHeight: 1450,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Counter Base', default: DEFAULT_MATERIALS.concreteDark },
      { id: 'secondary', label: 'Grill Steel', default: DEFAULT_MATERIALS.metalBrushed },
      { id: 'accent', label: 'Countertop', default: DEFAULT_MATERIALS.concreteFloor },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.concreteDark,
      secondary: DEFAULT_MATERIALS.metalBrushed,
      accent: DEFAULT_MATERIALS.concreteFloor,
    },
    presets: [
      { id: 'std', name: 'Standard 1.8m', width: 1800, depth: 680, height: 1220 },
      { id: 'party', name: 'Party Island 2.6m', width: 2600, depth: 740, height: 1220 },
    ],
    params: [{ id: 'hoodOpen', label: 'Open Grill Hood', type: 'boolean', default: false }],
    render3D: BbqGrillStation3D,
    render2D: BbqGrillStation2D,
  },
  {
    id: 'outdoor-bar-counter',
    name: 'Outdoor Bar Counter',
    category: 'rooftop-utility',
    description: 'Slatted wood rooftop bar counter with concrete top, footrest & stools',
    tags: ['bar', 'rooftop', 'party', 'drinks', 'stools', 'outdoor'],
    defaultWidth: 2400,
    defaultDepth: 1100,
    defaultHeight: 1050,
    minWidth: 1200,
    maxWidth: 4200,
    minDepth: 750,
    maxDepth: 1400,
    minHeight: 920,
    maxHeight: 1180,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Wood Slats', default: DEFAULT_MATERIALS.woodDeck },
      { id: 'secondary', label: 'Bar Top', default: DEFAULT_MATERIALS.concreteFloor },
      { id: 'accent', label: 'Frame & Footrest', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.woodDeck,
      secondary: DEFAULT_MATERIALS.concreteFloor,
      accent: DEFAULT_MATERIALS.metalDark,
    },
    presets: [
      { id: 'compact', name: '2-Stool Bar', width: 1600, depth: 1050, height: 1050 },
      { id: 'party', name: 'Party Bar 2.8m', width: 2800, depth: 1150, height: 1050 },
    ],
    params: [{ id: 'showStools', label: 'Include Bar Stools', type: 'boolean', default: true }],
    render3D: OutdoorBarCounter3D,
    render2D: OutdoorBarCounter2D,
  },
  {
    id: 'outdoor-lounger',
    name: 'Outdoor Lounger',
    category: 'rooftop-utility',
    description: 'Reclining sun daybed/chaise with slatted teak frame and cushion',
    tags: ['lounger', 'sun', 'chaise', 'rooftop', 'relax', 'pool'],
    defaultWidth: 780,
    defaultDepth: 2000,
    defaultHeight: 720,
    minWidth: 620,
    maxWidth: 1500,
    minDepth: 1650,
    maxDepth: 2300,
    minHeight: 550,
    maxHeight: 950,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Wood Frame', default: DEFAULT_MATERIALS.woodDeck },
      { id: 'secondary', label: 'Cushion', default: { preset: 'fabric', color: '#EFEAE1' } },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.woodDeck,
      secondary: { preset: 'fabric', color: '#EFEAE1' },
    },
    presets: [
      { id: 'single', name: 'Single Lounger', width: 780, depth: 2000, height: 720 },
      { id: 'daybed', name: 'Double Daybed', width: 1450, depth: 2050, height: 720 },
    ],
    params: [],
    render3D: OutdoorLounger3D,
    render2D: OutdoorLounger2D,
  },
  {
    id: 'washing-machine',
    name: 'Washing Machine',
    category: 'rooftop-utility',
    description: 'Front-load washer with recessed glass drum door and detergent drawer',
    tags: ['washer', 'laundry', 'machine', 'utility', 'rooftop'],
    defaultWidth: 600,
    defaultDepth: 620,
    defaultHeight: 850,
    minWidth: 500,
    maxWidth: 850,
    minDepth: 500,
    maxDepth: 850,
    minHeight: 750,
    maxHeight: 1100,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Cabinet Body', default: DEFAULT_MATERIALS.metalWhite },
      { id: 'secondary', label: 'Drum Trim & Dial', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.metalWhite,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [{ id: 'std', name: 'Standard 60cm', width: 600, depth: 620, height: 850 }],
    params: [],
    render3D: WashingMachine3D,
    render2D: WashingMachine2D,
  },
  {
    id: 'utility-sink',
    name: 'Utility Sink',
    category: 'rooftop-utility',
    description: 'Deep laundry scrub basin on sturdy legs with tall faucet',
    tags: ['sink', 'laundry', 'scrub', 'utility', 'wash'],
    defaultWidth: 680,
    defaultDepth: 560,
    defaultHeight: 900,
    minWidth: 480,
    maxWidth: 1200,
    minDepth: 450,
    maxDepth: 750,
    minHeight: 780,
    maxHeight: 1050,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Frame Legs', default: DEFAULT_MATERIALS.concreteFloor },
      { id: 'secondary', label: 'Scrub Basin', default: { preset: 'tile', color: '#F5F5F4' } },
      { id: 'accent', label: 'Faucet', default: DEFAULT_MATERIALS.metalBrushed },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.concreteFloor,
      secondary: { preset: 'tile', color: '#F5F5F4' },
      accent: DEFAULT_MATERIALS.metalBrushed,
    },
    presets: [{ id: 'std', name: 'Standard', width: 680, depth: 560, height: 900 }],
    params: [],
    render3D: UtilitySink3D,
    render2D: UtilitySink2D,
  },
  {
    id: 'clothes-drying-rack',
    name: 'Clothes Drying Rack',
    category: 'rooftop-utility',
    description: 'Collapsible X-frame or dual-pole rack with horizontal drying lines',
    tags: ['drying', 'laundry', 'clothes', 'rack', 'rooftop'],
    defaultWidth: 1400,
    defaultDepth: 600,
    defaultHeight: 1100,
    minWidth: 800,
    maxWidth: 2600,
    minDepth: 400,
    maxDepth: 950,
    minHeight: 850,
    maxHeight: 1850,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Frame & Lines', default: DEFAULT_MATERIALS.metalBrushed },
      { id: 'secondary', label: 'Towel Accent', default: DEFAULT_MATERIALS.fabricNeutral },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.metalBrushed,
      secondary: DEFAULT_MATERIALS.fabricNeutral,
    },
    presets: [
      { id: 'xframe', name: 'Folding X-Frame', width: 1400, depth: 600, height: 1100, params: { style: 'x-frame' } },
      { id: 'poles', name: 'Dual-Pole 1.8m', width: 1800, depth: 650, height: 1550, params: { style: 'poles' } },
    ],
    params: [
      {
        id: 'style',
        label: 'Frame Style',
        type: 'select',
        default: 'x-frame',
        options: [
          { value: 'x-frame', label: 'X-Frame Folding' },
          { value: 'poles', label: 'Dual-Pole Stand' },
        ],
      },
    ],
    render3D: ClothesDryingRack3D,
    render2D: ClothesDryingRack2D,
  },
];
