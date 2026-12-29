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
  LegSet,
  mm,
  resolveSlot,
  RoundedBlock,
} from '../primitives3d';

/* -------------------------------------------------------------------------- */
/* 1. Bed (Single / Double / Queen / King)                                    */
/* -------------------------------------------------------------------------- */
const Bed3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const frameMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.oakWood);
  const duvetMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.fabricSlate);
  const pillowMat = resolveSlot(materials, 'accent', { preset: 'fabric', color: '#FAF8F4' });

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const hbT = 0.06;
  const baseH = 0.24;
  const mattressH = 0.22;
  const matY = baseH + mattressH / 2;
  const pillowCount = width >= 1750 ? 3 : width >= 1200 ? 2 : 1;
  const usableW = w - 0.14;
  const pillowW = Math.min(0.62, usableW / pillowCount - 0.05);

  return (
    <group>
      {/* Low plinth / legs */}
      <LegSet width={w} depth={d} height={0.08} inset={0.08} thickness={0.05} shape="square" material={frameMat} />
      {/* Fixed 60mm headboard */}
      <RoundedBlock pos={[0, h / 2, -d / 2 + hbT / 2]} size={[w, h, hbT]} radius={0.02} material={frameMat} />
      {/* Frame surround */}
      <BoxPart pos={[0, 0.08 + 0.08, hbT / 2]} size={[w, 0.16, d - hbT]} material={frameMat} />
      {/* White sheet / mattress */}
      <RoundedBlock pos={[0, matY, hbT / 2]} size={[w - 0.08, mattressH, d - hbT - 0.06]} radius={0.03} material={pillowMat} />
      {/* Folded duvet layer covering bottom 70% */}
      <RoundedBlock
        pos={[0, matY + 0.025, hbT / 2 + (d - hbT) * 0.15]}
        size={[w - 0.03, mattressH + 0.015, (d - hbT) * 0.68]}
        radius={0.035}
        material={duvetMat}
      />
      {/* Folded cuff */}
      <RoundedBlock
        pos={[0, baseH + mattressH + 0.025, hbT / 2 - (d - hbT) * 0.15]}
        size={[w - 0.02, 0.055, 0.2]}
        radius={0.025}
        material={duvetMat}
        shade={0.1}
      />
      {/* Adaptive pillow count 1 -> 2 -> 3 */}
      {Array.from({ length: pillowCount }).map((_, i) => {
        const px = -usableW / 2 + ((i + 0.5) / pillowCount) * usableW;
        return (
          <RoundedBlock
            key={i}
            pos={[px, baseH + mattressH + 0.065, -d / 2 + hbT + 0.22]}
            size={[pillowW, 0.11, 0.34]}
            rot={[0.14, 0, 0]}
            radius={0.045}
            material={pillowMat}
          />
        );
      })}
    </group>
  );
};

const Bed2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const frameHex = slotHex(materials, 'primary', '#C8A37A');
  const duvetHex = slotHex(materials, 'secondary', '#64707D', 0.45);
  const pillowCount = width >= 1750 ? 3 : width >= 1200 ? 2 : 1;
  const usableW = width - 140;
  const pillowW = Math.min(580, usableW / pillowCount - 50);

  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={30} fill="#FAF8F4" selected={selected} strokeWidth={1.4} />
      {/* Headboard */}
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={65} fill={frameHex} selected={selected} />
      {/* Duvet */}
      <SvgRect x={-width / 2 + 25} y={-depth * 0.16} w={width - 50} h={depth * 0.64} rx={25} fill={duvetHex} selected={selected} />
      {/* Pillows */}
      {Array.from({ length: pillowCount }).map((_, i) => {
        const px = -usableW / 2 + ((i + 0.5) / pillowCount) * usableW - pillowW / 2;
        return <SvgRect key={i} x={px} y={-depth / 2 + 120} w={pillowW} h={320} rx={50} fill="#FFFFFF" selected={selected} />;
      })}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Nightstand                                                              */
/* -------------------------------------------------------------------------- */
const Nightstand3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const bodyMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.oakWood);
  const handleMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const legH = 0.12;
  const cabH = Math.max(0.2, h - legH);

  return (
    <group>
      <LegSet width={w} depth={d} height={legH} inset={0.05} thickness={0.03} material={handleMat} />
      <BoxPart pos={[0, legH + cabH / 2, 0]} size={[w, cabH, d]} material={bodyMat} />
      {[0.28, 0.72].map((t, i) => (
        <group key={i}>
          <BoxPart pos={[0, legH + cabH * t, d / 2 + 0.008]} size={[w - 0.04, cabH * 0.4, 0.018]} material={bodyMat} shade={0.04} />
          <HandleBar pos={[0, legH + cabH * t, d / 2 + 0.024]} length={Math.min(0.14, w * 0.35)} material={handleMat} />
        </group>
      ))}
    </group>
  );
};

const Nightstand2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => (
  <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={20} fill={slotHex(materials, 'primary', '#C8A37A', 0.3)} selected={selected} />
);

/* -------------------------------------------------------------------------- */
/* 3. Wardrobe Closet                                                         */
/* -------------------------------------------------------------------------- */
const WardrobeCloset3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const bodyMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.interiorWhite);
  const doorMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.oakWood);
  const handleMat = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.metalDark);
  const sliding = getBoolParam(params, 'sliding', false);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const doorCount = width >= 2200 ? 4 : width >= 1450 ? 3 : 2;
  const doorW = (w - 0.04) / doorCount;

  return (
    <group>
      <BoxPart pos={[0, 0.04, -0.02]} size={[w - 0.02, 0.08, d - 0.04]} material={handleMat} solid />
      <BoxPart pos={[0, 0.08 + (h - 0.08) / 2, -0.015]} size={[w, h - 0.08, d - 0.03]} material={bodyMat} />
      {Array.from({ length: doorCount }).map((_, i) => {
        const dx = -(w - 0.04) / 2 + (i + 0.5) * doorW;
        const zOff = sliding ? (i % 2 === 0 ? 0.008 : -0.008) : 0.008;
        return (
          <group key={i}>
            <BoxPart
              pos={[dx, 0.08 + (h - 0.1) / 2, d / 2 - 0.01 + zOff]}
              size={[doorW - 0.012, h - 0.11, 0.022]}
              material={doorMat}
              shade={i % 2 === 0 ? 0.02 : -0.02}
            />
            {!sliding && (
              <HandleBar
                pos={[dx + (i % 2 === 0 ? doorW * 0.34 : -doorW * 0.34), h * 0.48, d / 2 + 0.022]}
                length={0.28}
                orientation="vertical"
                material={handleMat}
              />
            )}
          </group>
        );
      })}
    </group>
  );
};

const WardrobeCloset2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const fill = slotHex(materials, 'secondary', '#C8A37A', 0.35);
  const doors = width >= 2200 ? 4 : width >= 1450 ? 3 : 2;
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={fill} selected={selected} strokeWidth={1.4} />
      <line x1={-width / 2 + 60} y1={-depth / 2 + depth * 0.45} x2={width / 2 - 60} y2={-depth / 2 + depth * 0.45} strokeDasharray="6 4" {...lineProps(selected, 0.9, '#64748B')} />
      {Array.from({ length: doors - 1 }).map((_, i) => {
        const x = -width / 2 + ((i + 1) / doors) * width;
        return <line key={i} x1={x} y1={depth / 2 - 80} x2={x} y2={depth / 2} {...lineProps(selected, 0.9, '#64748B')} />;
      })}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Desk Workstation                                                        */
/* -------------------------------------------------------------------------- */
const DeskWorkstation3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const topMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.oakWood);
  const frameMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const includeMonitor = getBoolParam(params, 'includeMonitor', true);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const deskD = Math.min(0.75, d * 0.65);
  const deskZ = -d / 2 + deskD / 2;

  return (
    <group>
      {/* Desktop */}
      <BoxPart pos={[0, h - 0.018, deskZ]} size={[w, 0.036, deskD]} material={topMat} />
      {/* Frame legs */}
      <BoxPart pos={[-w / 2 + 0.05, (h - 0.036) / 2, deskZ]} size={[0.04, h - 0.036, deskD - 0.08]} material={frameMat} solid />
      <BoxPart pos={[w / 2 - 0.05, (h - 0.036) / 2, deskZ]} size={[0.04, h - 0.036, deskD - 0.08]} material={frameMat} solid />
      {/* Side drawer pedestal */}
      {width >= 1100 && (
        <BoxPart pos={[w / 2 - 0.24, h * 0.56, deskZ]} size={[0.34, h * 0.55, deskD - 0.08]} material={topMat} shade={-0.06} />
      )}
      {/* Slim monitor */}
      {includeMonitor && (
        <group position={[0, h, -d / 2 + 0.16]}>
          <BoxPart pos={[0, 0.01, 0]} size={[0.18, 0.02, 0.14]} material={frameMat} solid />
          <BoxPart pos={[0, 0.12, -0.02]} size={[0.04, 0.22, 0.03]} material={frameMat} solid />
          <BoxPart pos={[0, 0.28, 0]} size={[Math.min(0.62, w * 0.45), 0.34, 0.025]} material={frameMat} solid />
          <BoxPart pos={[0, 0.28, 0.014]} size={[Math.min(0.58, w * 0.42), 0.3, 0.005]} material={{ preset: 'metal', color: '#1E293B' }} roughnessOverride={0.15} solid />
        </group>
      )}
      {/* Tucked task chair */}
      <group position={[0, 0, deskZ + deskD / 2 + 0.1]}>
        <CylinderPart pos={[0, 0.24, 0]} rTop={0.026} height={0.44} material={frameMat} />
        <CylinderPart pos={[0, 0.03, 0]} rTop={0.24} rBot={0.24} height={0.03} material={frameMat} />
        <RoundedBlock pos={[0, 0.47, 0]} size={[0.46, 0.055, 0.44]} radius={0.02} material={DEFAULT_MATERIALS.fabricSlate} />
        <RoundedBlock pos={[0, 0.72, 0.19]} size={[0.44, 0.38, 0.05]} radius={0.02} material={DEFAULT_MATERIALS.fabricSlate} />
      </group>
    </group>
  );
};

const DeskWorkstation2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const deskD = Math.min(750, depth * 0.65);
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={deskD} fill={slotHex(materials, 'primary', '#C8A37A', 0.3)} selected={selected} />
      <SvgRect x={-220} y={-depth / 2 + deskD - 80} w={440} h={380} rx={80} fill="#94A3B8" fillOpacity={0.55} selected={selected} />
      <SvgRect x={-260} y={-depth / 2 + 120} w={520} h={45} fill="#1E293B" selected={selected} />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Dresser with Mirror                                                     */
/* -------------------------------------------------------------------------- */
const DresserMirror3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const bodyMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.oakWood);
  const frameMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const chestH = Math.min(0.84, h * 0.52);

  return (
    <group>
      <LegSet width={w} depth={d} height={0.1} inset={0.06} thickness={0.032} material={frameMat} />
      <BoxPart pos={[0, 0.1 + (chestH - 0.1) / 2, 0]} size={[w, chestH - 0.1, d]} material={bodyMat} />
      {[0.24, 0.54, 0.84].map((t, i) => (
        <group key={i}>
          <BoxPart pos={[0, 0.1 + (chestH - 0.1) * t, d / 2 + 0.008]} size={[w - 0.04, (chestH - 0.1) * 0.26, 0.018]} material={bodyMat} shade={0.04} />
          <HandleBar pos={[0, 0.1 + (chestH - 0.1) * t, d / 2 + 0.025]} length={0.18} material={frameMat} />
        </group>
      ))}
      {/* Mirror mounted above chest */}
      <BoxPart pos={[0, chestH + (h - chestH) / 2, -d / 2 + 0.04]} size={[w * 0.68, h - chestH - 0.04, 0.032]} material={frameMat} solid />
      <BoxPart pos={[0, chestH + (h - chestH) / 2, -d / 2 + 0.058]} size={[w * 0.63, h - chestH - 0.09, 0.008]} material={{ preset: 'metal', color: '#DBEAFE' }} roughnessOverride={0.06} solid />
    </group>
  );
};

const DresserMirror2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={slotHex(materials, 'primary', '#C8A37A', 0.3)} selected={selected} />
    <SvgRect x={-width * 0.34} y={-depth / 2 + 25} w={width * 0.68} h={35} fill="#BAE6FD" selected={selected} />
  </g>
);

/* -------------------------------------------------------------------------- */
/* 6. Bookshelf                                                               */
/* -------------------------------------------------------------------------- */
const BOOK_COLORS = ['#64748B', '#869A87', '#A85C45', '#C8A37A', '#344256', '#DDD3C4'];

const Bookshelf3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const woodMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.walnutWood);
  const backMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.interiorWhite);
  const showBooks = getBoolParam(params, 'showBooks', true);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const t = 0.028;
  const shelves = Math.max(2, Math.round(height / 360));
  const shelfStep = (h - t * 2) / shelves;

  return (
    <group>
      {/* Frame sides, back, top & bottom */}
      <BoxPart pos={[-w / 2 + t / 2, h / 2, 0]} size={[t, h, d]} material={woodMat} />
      <BoxPart pos={[w / 2 - t / 2, h / 2, 0]} size={[t, h, d]} material={woodMat} />
      <BoxPart pos={[0, h / 2, -d / 2 + 0.01]} size={[w - t * 2, h - t * 2, 0.02]} material={backMat} />
      <BoxPart pos={[0, t / 2, 0]} size={[w, t, d]} material={woodMat} />
      <BoxPart pos={[0, h - t / 2, 0]} size={[w, t, d]} material={woodMat} />

      {/* Shelves + stylized book clusters */}
      {Array.from({ length: shelves }).map((_, i) => {
        const sy = t + i * shelfStep;
        return (
          <group key={i}>
            {i > 0 && <BoxPart pos={[0, sy, 0]} size={[w - t * 2, t, d - 0.02]} material={woodMat} />}
            {showBooks && i < shelves && (
              <>
                {[0, 1, 2].map((b) => {
                  const clusterX = -w * 0.3 + ((i + b) % 3) * (w * 0.28);
                  const bh = Math.min(shelfStep * 0.72, 0.22 + ((i + b) % 2) * 0.04);
                  return (
                    <BoxPart
                      key={b}
                      pos={[clusterX, sy + t / 2 + bh / 2, 0.02]}
                      size={[Math.min(0.18, w * 0.2), bh, Math.min(0.18, d * 0.58)]}
                      material={{ preset: 'paint', color: BOOK_COLORS[(i * 2 + b) % BOOK_COLORS.length] }}
                      solid
                    />
                  );
                })}
              </>
            )}
          </group>
        );
      })}
    </group>
  );
};

const Bookshelf2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => (
  <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={slotHex(materials, 'primary', '#7D5A40', 0.35)} selected={selected} />
);

export const BEDROOM_ASSETS: AssetDefinition[] = [
  {
    id: 'bed',
    name: 'Bed',
    category: 'bedroom',
    description: 'Platform bed with Single, Double, Queen & King presets and adaptive pillows',
    tags: ['bed', 'bedroom', 'mattress', 'sleep', 'queen', 'king'],
    defaultWidth: 1520,
    defaultDepth: 2030,
    defaultHeight: 1050,
    minWidth: 900,
    maxWidth: 2200,
    minDepth: 1800,
    maxDepth: 2300,
    minHeight: 750,
    maxHeight: 1400,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Frame & Headboard', default: DEFAULT_MATERIALS.oakWood },
      { id: 'secondary', label: 'Duvet', default: DEFAULT_MATERIALS.fabricSlate },
      { id: 'accent', label: 'Sheets & Pillows', default: { preset: 'fabric', color: '#FAF8F4' } },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.oakWood,
      secondary: DEFAULT_MATERIALS.fabricSlate,
      accent: { preset: 'fabric', color: '#FAF8F4' },
    },
    presets: [
      { id: 'single', name: 'Single 99×190', width: 990, depth: 1900, height: 1000 },
      { id: 'double', name: 'Double 137×190', width: 1370, depth: 1900, height: 1050 },
      { id: 'queen', name: 'Queen 152×203', width: 1520, depth: 2030, height: 1050 },
      { id: 'king', name: 'King 193×203', width: 1930, depth: 2030, height: 1100 },
    ],
    params: [],
    render3D: Bed3D,
    render2D: Bed2D,
  },
  {
    id: 'nightstand',
    name: 'Nightstand',
    category: 'bedroom',
    description: 'Compact 2-drawer bedside cabinet',
    tags: ['bedside', 'table', 'drawer', 'bedroom'],
    defaultWidth: 500,
    defaultDepth: 420,
    defaultHeight: 540,
    minWidth: 350,
    maxWidth: 800,
    minDepth: 320,
    maxDepth: 600,
    minHeight: 420,
    maxHeight: 720,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Wood Body', default: DEFAULT_MATERIALS.oakWood },
      { id: 'secondary', label: 'Legs & Pulls', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.oakWood,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [{ id: 'std', name: 'Standard', width: 500, depth: 420, height: 540 }],
    params: [],
    render3D: Nightstand3D,
    render2D: Nightstand2D,
  },
  {
    id: 'wardrobe-closet',
    name: 'Wardrobe Closet',
    category: 'bedroom',
    description: 'Tall closet with auto 2/3/4 hinged or sliding doors',
    tags: ['closet', 'wardrobe', 'cabinet', 'storage'],
    defaultWidth: 1800,
    defaultDepth: 600,
    defaultHeight: 2200,
    minWidth: 800,
    maxWidth: 3600,
    minDepth: 450,
    maxDepth: 800,
    minHeight: 1600,
    maxHeight: 2700,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Carcass', default: DEFAULT_MATERIALS.interiorWhite },
      { id: 'secondary', label: 'Doors', default: DEFAULT_MATERIALS.oakWood },
      { id: 'accent', label: 'Handles', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.interiorWhite,
      secondary: DEFAULT_MATERIALS.oakWood,
      accent: DEFAULT_MATERIALS.metalDark,
    },
    presets: [
      { id: '2-door', name: '2-Door 1.2m', width: 1200, depth: 600, height: 2200 },
      { id: '3-door', name: '3-Door 1.8m', width: 1800, depth: 600, height: 2200 },
      { id: '4-door', name: '4-Door 2.4m', width: 2400, depth: 600, height: 2200 },
    ],
    params: [{ id: 'sliding', label: 'Sliding Doors', type: 'boolean', default: false }],
    render3D: WardrobeCloset3D,
    render2D: WardrobeCloset2D,
  },
  {
    id: 'desk-workstation',
    name: 'Desk Workstation',
    category: 'bedroom',
    description: 'Study/office desk with optional monitor and tucked task chair',
    tags: ['desk', 'office', 'study', 'computer', 'work'],
    defaultWidth: 1400,
    defaultDepth: 1100,
    defaultHeight: 750,
    minWidth: 900,
    maxWidth: 2400,
    minDepth: 850,
    maxDepth: 1400,
    minHeight: 680,
    maxHeight: 860,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Desktop Wood', default: DEFAULT_MATERIALS.oakWood },
      { id: 'secondary', label: 'Frame & Monitor', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.oakWood,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [{ id: 'std', name: 'Standard 1.4m', width: 1400, depth: 1100, height: 750 }],
    params: [{ id: 'includeMonitor', label: 'Include Monitor', type: 'boolean', default: true }],
    render3D: DeskWorkstation3D,
    render2D: DeskWorkstation2D,
  },
  {
    id: 'dresser-mirror',
    name: 'Dresser & Mirror',
    category: 'bedroom',
    description: '3-drawer chest topped with a framed wall mirror',
    tags: ['dresser', 'vanity', 'mirror', 'chest'],
    defaultWidth: 1200,
    defaultDepth: 480,
    defaultHeight: 1650,
    minWidth: 700,
    maxWidth: 2000,
    minDepth: 380,
    maxDepth: 650,
    minHeight: 1200,
    maxHeight: 2000,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Cabinet', default: DEFAULT_MATERIALS.oakWood },
      { id: 'secondary', label: 'Frame & Pulls', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.oakWood,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [{ id: 'std', name: 'Standard 1.2m', width: 1200, depth: 480, height: 1650 }],
    params: [],
    render3D: DresserMirror3D,
    render2D: DresserMirror2D,
  },
  {
    id: 'bookshelf',
    name: 'Bookshelf',
    category: 'bedroom',
    description: 'Tall open shelving unit with adaptive shelf count and book clusters',
    tags: ['shelf', 'bookcase', 'storage', 'study'],
    defaultWidth: 900,
    defaultDepth: 340,
    defaultHeight: 1900,
    minWidth: 450,
    maxWidth: 2200,
    minDepth: 240,
    maxDepth: 550,
    minHeight: 800,
    maxHeight: 2600,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Frame & Shelves', default: DEFAULT_MATERIALS.walnutWood },
      { id: 'secondary', label: 'Back Panel', default: DEFAULT_MATERIALS.interiorWhite },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.walnutWood,
      secondary: DEFAULT_MATERIALS.interiorWhite,
    },
    presets: [
      { id: 'tall', name: 'Tall 1.9m', width: 900, depth: 340, height: 1900 },
      { id: 'wide', name: 'Wide 1.6m', width: 1600, depth: 360, height: 1900 },
    ],
    params: [{ id: 'showBooks', label: 'Stylized Books', type: 'boolean', default: true }],
    render3D: Bookshelf3D,
    render2D: Bookshelf2D,
  },
];
