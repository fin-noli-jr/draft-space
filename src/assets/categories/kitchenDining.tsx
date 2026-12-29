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

/* Mini reusable chair for Dining Set */
const MiniChair3D: React.FC<{
  pos: [number, number, number];
  rotY: number;
  seatMat: typeof DEFAULT_MATERIALS.oakWood;
  frameMat: typeof DEFAULT_MATERIALS.metalDark;
}> = ({ pos, rotY, seatMat, frameMat }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <LegSet width={0.44} depth={0.42} height={0.44} inset={0.04} thickness={0.028} material={frameMat} />
    <RoundedBlock pos={[0, 0.455, 0]} size={[0.45, 0.04, 0.43]} radius={0.015} material={seatMat} />
    <BoxPart pos={[-0.19, 0.65, -0.18]} size={[0.026, 0.36, 0.026]} material={frameMat} solid />
    <BoxPart pos={[0.19, 0.65, -0.18]} size={[0.026, 0.36, 0.026]} material={frameMat} solid />
    <RoundedBlock pos={[0, 0.78, -0.18]} size={[0.43, 0.14, 0.032]} radius={0.012} material={seatMat} />
  </group>
);

/* -------------------------------------------------------------------------- */
/* 1. Dining Set                                                              */
/* -------------------------------------------------------------------------- */
const DiningSet3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const topMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.oakWood);
  const frameMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const endChairs = getBoolParam(params, 'endChairs', true);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const tableW = Math.max(0.8, w - (endChairs ? 0.6 : 0.08));
  const tableD = Math.max(0.7, d - 0.64);
  const sideCount = Math.max(1, Math.min(5, Math.floor((tableW - 0.1) / 0.6)));
  const topT = 0.04;

  return (
    <group>
      {/* Dining Table */}
      <LegSet width={tableW} depth={tableD} height={h - topT} inset={0.08} thickness={0.055} shape="square" material={frameMat} />
      <RoundedBlock pos={[0, h - topT / 2, 0]} size={[tableW, topT, tableD]} radius={0.02} material={topMat} />
      <BoxPart pos={[0, h - topT - 0.04, 0]} size={[tableW - 0.16, 0.06, tableD - 0.16]} material={frameMat} solid />

      {/* Side chairs along -Z and +Z */}
      {Array.from({ length: sideCount }).map((_, i) => {
        const cx = -tableW / 2 + ((i + 0.5) / sideCount) * tableW;
        return (
          <group key={i}>
            <MiniChair3D pos={[cx, 0, -tableD / 2 - 0.16]} rotY={0} seatMat={topMat} frameMat={frameMat} />
            <MiniChair3D pos={[cx, 0, tableD / 2 + 0.16]} rotY={Math.PI} seatMat={topMat} frameMat={frameMat} />
          </group>
        );
      })}

      {/* Head chairs */}
      {endChairs && (
        <>
          <MiniChair3D pos={[-tableW / 2 - 0.16, 0, 0]} rotY={Math.PI / 2} seatMat={topMat} frameMat={frameMat} />
          <MiniChair3D pos={[tableW / 2 + 0.16, 0, 0]} rotY={-Math.PI / 2} seatMat={topMat} frameMat={frameMat} />
        </>
      )}
    </group>
  );
};

const DiningSet2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, params, selected }) => {
  const fill = slotHex(materials, 'primary', '#C8A37A', 0.3);
  const endChairs = getBoolParam(params, 'endChairs', true);
  const tableW = Math.max(800, width - (endChairs ? 600 : 80));
  const tableD = Math.max(700, depth - 640);
  const sideCount = Math.max(1, Math.min(5, Math.floor((tableW - 100) / 600)));

  return (
    <g>
      {Array.from({ length: sideCount }).map((_, i) => {
        const cx = -tableW / 2 + ((i + 0.5) / sideCount) * tableW;
        return (
          <g key={i}>
            <SvgRect x={cx - 190} y={-tableD / 2 - 310} w={380} h={340} rx={50} fill="#E2E8F0" selected={selected} />
            <SvgRect x={cx - 190} y={tableD / 2 - 30} w={380} h={340} rx={50} fill="#E2E8F0" selected={selected} />
          </g>
        );
      })}
      {endChairs && (
        <>
          <SvgRect x={-tableW / 2 - 310} y={-190} w={340} h={380} rx={50} fill="#E2E8F0" selected={selected} />
          <SvgRect x={tableW / 2 - 30} y={-190} w={340} h={380} rx={50} fill="#E2E8F0" selected={selected} />
        </>
      )}
      <SvgRect x={-tableW / 2} y={-tableD / 2} w={tableW} h={tableD} rx={40} fill={fill} selected={selected} strokeWidth={1.5} />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Dining Chair                                                            */
/* -------------------------------------------------------------------------- */
const DiningChair3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const seatMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.oakWood);
  const frameMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const seatY = Math.min(0.46, h * 0.55);

  return (
    <group>
      <LegSet width={w} depth={d} height={seatY} inset={0.04} thickness={0.03} material={frameMat} />
      <RoundedBlock pos={[0, seatY + 0.02, 0]} size={[w, 0.042, d]} radius={0.02} material={seatMat} />
      <BoxPart pos={[-w / 2 + 0.04, (seatY + h) / 2, -d / 2 + 0.035]} size={[0.028, h - seatY, 0.028]} material={frameMat} solid />
      <BoxPart pos={[w / 2 - 0.04, (seatY + h) / 2, -d / 2 + 0.035]} size={[0.028, h - seatY, 0.028]} material={frameMat} solid />
      <RoundedBlock pos={[0, h - 0.09, -d / 2 + 0.04]} size={[w - 0.02, 0.16, 0.038]} radius={0.015} material={seatMat} />
    </group>
  );
};

const DiningChair2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={50} fill={slotHex(materials, 'primary', '#C8A37A', 0.35)} selected={selected} />
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={75} rx={20} fill={slotHex(materials, 'secondary', '#2E343B')} selected={selected} />
  </g>
);

/* -------------------------------------------------------------------------- */
/* 3. Kitchen Counter                                                         */
/* -------------------------------------------------------------------------- */
const KitchenCounter3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const bodyMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.interiorWhite);
  const topMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.concreteFloor);
  const hardwareMat = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.metalDark);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const kickH = 0.1;
  const topT = 0.038;
  const bodyH = Math.max(0.2, h - kickH - topT);
  const doorCount = Math.max(1, Math.round(width / 600));
  const doorW = (w - 0.02) / doorCount;

  return (
    <group>
      {/* Recessed toe-kick */}
      <BoxPart pos={[0, kickH / 2, -0.04]} size={[w - 0.02, kickH, d - 0.08]} material={hardwareMat} solid />
      {/* Cabinet carcass */}
      <BoxPart pos={[0, kickH + bodyH / 2, -0.01]} size={[w, bodyH, d - 0.02]} material={bodyMat} />
      {/* Auto cabinet doors every ~600mm */}
      {Array.from({ length: doorCount }).map((_, i) => {
        const dx = -(w - 0.02) / 2 + (i + 0.5) * doorW;
        return (
          <group key={i}>
            <BoxPart pos={[dx, kickH + bodyH / 2, d / 2 - 0.004]} size={[doorW - 0.01, bodyH - 0.02, 0.02]} material={bodyMat} shade={0.03} />
            <HandleBar pos={[dx, kickH + bodyH - 0.1, d / 2 + 0.014]} length={Math.min(0.14, doorW * 0.35)} material={hardwareMat} />
          </group>
        );
      })}
      {/* 38mm Countertop */}
      <BoxPart pos={[0, h - topT / 2, 0.01]} size={[w + 0.02, topT, d + 0.03]} material={topMat} />
      {/* Subtle backsplash lip */}
      <BoxPart pos={[0, h + 0.04, -d / 2 + 0.015]} size={[w + 0.02, 0.08, 0.022]} material={topMat} />
    </group>
  );
};

const KitchenCounter2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const fill = slotHex(materials, 'secondary', '#CBC8C2', 0.35);
  const doors = Math.max(1, Math.round(width / 600));
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={fill} selected={selected} />
      {Array.from({ length: doors - 1 }).map((_, i) => {
        const x = -width / 2 + ((i + 1) / doors) * width;
        return <line key={i} x1={x} y1={depth / 2 - 120} x2={x} y2={depth / 2} {...lineProps(selected, 0.9, '#64748B')} />;
      })}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Kitchen Island                                                          */
/* -------------------------------------------------------------------------- */
const KitchenIsland3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const baseMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.oakWood);
  const topMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.tileLight);
  const metalMat = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.metalDark);
  const showStools = getBoolParam(params, 'showStools', true);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const overhang = showStools ? 0.28 : 0.04;
  const bodyD = Math.max(0.55, d - overhang);
  const topT = 0.045;
  const stoolCount = Math.max(2, Math.min(4, Math.floor(width / 620)));

  return (
    <group>
      {/* Base island cabinet shifted slightly toward -Z for front stool legroom */}
      <BoxPart pos={[0, (h - topT) / 2, -overhang / 2]} size={[w - 0.08, h - topT, bodyD]} material={baseMat} />
      {/* Waterfall countertop */}
      <BoxPart pos={[0, h - topT / 2, 0]} size={[w, topT, d]} material={topMat} />
      <BoxPart pos={[-w / 2 + 0.025, (h - topT) / 2, 0]} size={[0.05, h - topT, d]} material={topMat} />
      <BoxPart pos={[w / 2 - 0.025, (h - topT) / 2, 0]} size={[0.05, h - topT, d]} material={topMat} />

      {/* Bar stools on +Z overhang side */}
      {showStools &&
        Array.from({ length: stoolCount }).map((_, i) => {
          const sx = -(w - 0.24) / 2 + ((i + 0.5) / stoolCount) * (w - 0.24);
          const sz = d / 2 - 0.1;
          return (
            <group key={i} position={[sx, 0, sz]}>
              <CylinderPart pos={[0, 0.31, 0]} rTop={0.022} rBot={0.025} height={0.62} material={metalMat} />
              <CylinderPart pos={[0, 0.015, 0]} rTop={0.18} rBot={0.19} height={0.03} material={metalMat} />
              <CylinderPart pos={[0, 0.64, 0]} rTop={0.16} rBot={0.15} height={0.045} material={baseMat} />
            </group>
          );
        })}
    </group>
  );
};

const KitchenIsland2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, params, selected }) => {
  const fill = slotHex(materials, 'secondary', '#E9E6DF');
  const showStools = getBoolParam(params, 'showStools', true);
  const stoolCount = Math.max(2, Math.min(4, Math.floor(width / 620)));
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={fill} selected={selected} strokeWidth={1.4} />
      {showStools &&
        Array.from({ length: stoolCount }).map((_, i) => {
          const sx = -(width - 240) / 2 + ((i + 0.5) / stoolCount) * (width - 240);
          return <circle key={i} cx={sx} cy={depth / 2 - 110} r={150} fill="#F1F5F9" {...lineProps(selected, 1.1)} />;
        })}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Kitchen Sink Counter                                                    */
/* -------------------------------------------------------------------------- */
const KitchenSinkCounter3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const bodyMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.interiorWhite);
  const topMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.concreteFloor);
  const steelMat = resolveSlot(materials, 'accent', DEFAULT_MATERIALS.metalBrushed);

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const kickH = 0.1;
  const topT = 0.038;
  const bodyH = h - kickH - topT;
  const basinW = Math.min(0.68, w * 0.62);
  const basinD = Math.min(0.42, d * 0.62);

  return (
    <group>
      <BoxPart pos={[0, kickH / 2, -0.04]} size={[w - 0.02, kickH, d - 0.08]} material={DEFAULT_MATERIALS.metalDark} solid />
      <BoxPart pos={[0, kickH + bodyH / 2, -0.01]} size={[w, bodyH, d - 0.02]} material={bodyMat} />
      {/* Double doors */}
      <BoxPart pos={[-w / 4, kickH + bodyH / 2, d / 2 - 0.004]} size={[w / 2 - 0.015, bodyH - 0.02, 0.02]} material={bodyMat} shade={0.03} />
      <BoxPart pos={[w / 4, kickH + bodyH / 2, d / 2 - 0.004]} size={[w / 2 - 0.015, bodyH - 0.02, 0.02]} material={bodyMat} shade={0.03} />
      <HandleBar pos={[-0.06, kickH + bodyH - 0.1, d / 2 + 0.014]} length={0.12} orientation="vertical" material={steelMat} />
      <HandleBar pos={[0.06, kickH + bodyH - 0.1, d / 2 + 0.014]} length={0.12} orientation="vertical" material={steelMat} />
      {/* Countertop rim */}
      <BoxPart pos={[0, h - topT / 2, 0.01]} size={[w + 0.02, topT, d + 0.03]} material={topMat} />
      {/* Recessed steel basin simulation */}
      <BoxPart pos={[0, h + 0.004, 0.02]} size={[basinW + 0.05, 0.01, basinD + 0.05]} material={steelMat} solid />
      <BoxPart pos={[0, h + 0.006, 0.02]} size={[basinW, 0.008, basinD]} material={{ preset: 'metal', color: '#4B5563' }} solid />
      {/* Gooseneck faucet */}
      <CylinderPart pos={[0, h + 0.13, -basinD / 2 - 0.02]} rTop={0.014} rBot={0.018} height={0.26} material={steelMat} />
      <CylinderPart pos={[0, h + 0.26, -basinD / 2 + 0.04]} rTop={0.012} rBot={0.012} height={0.14} rot={[Math.PI / 2, 0, 0]} material={steelMat} />
      <CylinderPart pos={[0, h + 0.22, -basinD / 2 + 0.1]} rTop={0.011} rBot={0.011} height={0.08} material={steelMat} />
    </group>
  );
};

const KitchenSinkCounter2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => {
  const fill = slotHex(materials, 'secondary', '#CBC8C2', 0.35);
  const bw = Math.min(680, width * 0.62);
  const bd = Math.min(420, depth * 0.62);
  return (
    <g>
      <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill={fill} selected={selected} />
      <SvgRect x={-bw / 2} y={-bd / 2 + 20} w={bw} h={bd} rx={40} fill="#E2E8F0" selected={selected} />
      <circle cx={0} cy={20} r={26} fill="#64748B" />
      <circle cx={0} cy={-bd / 2 - 20} r={22} fill="#334155" />
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Stove Range                                                             */
/* -------------------------------------------------------------------------- */
const StoveRange3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials }) => {
  const bodyMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.metalBrushed);
  const trimMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);

  return (
    <group>
      <BoxPart pos={[0, h / 2, 0]} size={[w, h, d]} material={bodyMat} solid />
      {/* Cooktop glass surface */}
      <BoxPart pos={[0, h + 0.008, 0]} size={[w - 0.03, 0.016, d - 0.06]} material={trimMat} roughnessOverride={0.18} solid />
      {/* 4 Burners */}
      {[
        [-w * 0.24, -d * 0.16, 0.095],
        [w * 0.24, -d * 0.16, 0.08],
        [-w * 0.24, d * 0.16, 0.08],
        [w * 0.24, d * 0.16, 0.105],
      ].map(([bx, bz, r], i) => (
        <CylinderPart key={i} pos={[bx, h + 0.02, bz]} rTop={r} rBot={r} height={0.014} material={{ preset: 'metal', color: '#1F2937' }} />
      ))}
      {/* Control panel & knobs */}
      <BoxPart pos={[0, h - 0.06, d / 2 + 0.008]} size={[w - 0.02, 0.1, 0.02]} material={trimMat} solid />
      {[-0.22, -0.08, 0.08, 0.22].map((kx, i) => (
        <CylinderPart key={i} pos={[kx * (w / 0.76), h - 0.06, d / 2 + 0.028]} rot={[Math.PI / 2, 0, 0]} rTop={0.022} height={0.024} material={bodyMat} />
      ))}
      {/* Oven glass door + handle */}
      <BoxPart pos={[0, h * 0.42, d / 2 + 0.01]} size={[w - 0.08, h * 0.52, 0.022]} material={{ preset: 'metal', color: '#1E293B' }} roughnessOverride={0.12} solid />
      <HandleBar pos={[0, h * 0.72, d / 2 + 0.04]} length={w * 0.72} material={bodyMat} />
    </group>
  );
};

const StoveRange2D: React.FC<AssetRender2DProps> = ({ width, depth, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} fill="#E2E8F0" selected={selected} />
    {[
      [-width * 0.24, -depth * 0.18, 85],
      [width * 0.24, -depth * 0.18, 70],
      [-width * 0.24, depth * 0.18, 70],
      [width * 0.24, depth * 0.18, 95],
    ].map(([cx, cy, r], i) => (
      <circle key={i} cx={cx} cy={cy} r={Math.min(r, width * 0.16)} fill="#334155" {...lineProps(selected, 1)} />
    ))}
  </g>
);

/* -------------------------------------------------------------------------- */
/* 7. Refrigerator                                                            */
/* -------------------------------------------------------------------------- */
const Refrigerator3D: React.FC<AssetRender3DProps> = ({ width, depth, height, materials, params }) => {
  const bodyMat = resolveSlot(materials, 'primary', DEFAULT_MATERIALS.metalBrushed);
  const handleMat = resolveSlot(materials, 'secondary', DEFAULT_MATERIALS.metalDark);
  const style = getStrParam(params, 'style', 'french-door'); // 'french-door' | 'single-door'

  const w = mm(width);
  const d = mm(depth);
  const h = mm(height);
  const doorT = 0.055;
  const freezerH = h * 0.32;
  const fridgeH = h - freezerH - 0.03;

  return (
    <group>
      {/* Main carcass */}
      <BoxPart pos={[0, h / 2, -doorT / 2]} size={[w, h, d - doorT]} material={bodyMat} shade={-0.08} solid />
      {style === 'french-door' ? (
        <>
          <BoxPart pos={[-w / 4, freezerH + 0.015 + fridgeH / 2, d / 2 - doorT / 2]} size={[w / 2 - 0.01, fridgeH, doorT]} material={bodyMat} solid />
          <BoxPart pos={[w / 4, freezerH + 0.015 + fridgeH / 2, d / 2 - doorT / 2]} size={[w / 2 - 0.01, fridgeH, doorT]} material={bodyMat} solid />
          <BoxPart pos={[0, freezerH / 2, d / 2 - doorT / 2]} size={[w - 0.01, freezerH - 0.01, doorT]} material={bodyMat} solid />
          {/* Vertical fridge handles */}
          <HandleBar pos={[-0.045, freezerH + fridgeH * 0.48, d / 2 + 0.025]} length={fridgeH * 0.56} orientation="vertical" material={handleMat} thickness={0.018} />
          <HandleBar pos={[0.045, freezerH + fridgeH * 0.48, d / 2 + 0.025]} length={fridgeH * 0.56} orientation="vertical" material={handleMat} thickness={0.018} />
          {/* Horizontal freezer handle */}
          <HandleBar pos={[0, freezerH - 0.06, d / 2 + 0.025]} length={w * 0.72} orientation="horizontal" material={handleMat} thickness={0.018} />
        </>
      ) : (
        <>
          <BoxPart pos={[0, h / 2, d / 2 - doorT / 2]} size={[w - 0.01, h - 0.02, doorT]} material={bodyMat} solid />
          <HandleBar pos={[w / 2 - 0.07, h * 0.56, d / 2 + 0.025]} length={h * 0.34} orientation="vertical" material={handleMat} thickness={0.018} />
        </>
      )}
    </group>
  );
};

const Refrigerator2D: React.FC<AssetRender2DProps> = ({ width, depth, materials, selected }) => (
  <g>
    <SvgRect x={-width / 2} y={-depth / 2} w={width} h={depth} rx={25} fill={slotHex(materials, 'primary', '#A6ACB3', 0.45)} selected={selected} strokeWidth={1.4} />
    <line x1={-width / 2 + 40} y1={depth / 2 - 70} x2={width / 2 - 40} y2={depth / 2 - 70} {...lineProps(selected, 1, '#475569')} />
    <line x1={0} y1={depth / 2 - 70} x2={0} y2={depth / 2} {...lineProps(selected, 1, '#475569')} />
  </g>
);

export const KITCHEN_DINING_ASSETS: AssetDefinition[] = [
  {
    id: 'dining-set',
    name: 'Dining Table Set',
    category: 'kitchen-dining',
    description: 'Table with auto-spaced chairs adapting to width and depth',
    tags: ['dining', 'table', 'chairs', 'eat', 'kitchen'],
    defaultWidth: 2400,
    defaultDepth: 1600,
    defaultHeight: 760,
    minWidth: 1200,
    maxWidth: 3800,
    minDepth: 1100,
    maxDepth: 2000,
    minHeight: 680,
    maxHeight: 840,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Wood Top & Seats', default: DEFAULT_MATERIALS.oakWood },
      { id: 'secondary', label: 'Frame & Legs', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.oakWood,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [
      { id: '4-seat', name: '4-Seater', width: 1800, depth: 1500, height: 760, params: { endChairs: false } },
      { id: '6-seat', name: '6-Seater', width: 2400, depth: 1600, height: 760, params: { endChairs: true } },
      { id: '8-seat', name: '8-Seater', width: 3000, depth: 1650, height: 760, params: { endChairs: true } },
    ],
    params: [{ id: 'endChairs', label: 'Include Head Chairs', type: 'boolean', default: true }],
    render3D: DiningSet3D,
    render2D: DiningSet2D,
  },
  {
    id: 'dining-chair',
    name: 'Dining Chair',
    category: 'kitchen-dining',
    description: 'Single side chair matching the architectural dining set',
    tags: ['chair', 'seat', 'dining'],
    defaultWidth: 460,
    defaultDepth: 460,
    defaultHeight: 820,
    minWidth: 380,
    maxWidth: 620,
    minDepth: 380,
    maxDepth: 620,
    minHeight: 720,
    maxHeight: 980,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Seat & Back', default: DEFAULT_MATERIALS.oakWood },
      { id: 'secondary', label: 'Legs', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.oakWood,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [{ id: 'std', name: 'Standard', width: 460, depth: 460, height: 820 }],
    params: [],
    render3D: DiningChair3D,
    render2D: DiningChair2D,
  },
  {
    id: 'kitchen-counter',
    name: 'Kitchen Counter',
    category: 'kitchen-dining',
    description: 'Base cabinet with toe-kick, 38mm top, and auto ~600mm doors',
    tags: ['cabinet', 'counter', 'kitchen', 'storage'],
    defaultWidth: 1800,
    defaultDepth: 600,
    defaultHeight: 900,
    minWidth: 450,
    maxWidth: 4800,
    minDepth: 450,
    maxDepth: 900,
    minHeight: 750,
    maxHeight: 1050,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Cabinets', default: DEFAULT_MATERIALS.interiorWhite },
      { id: 'secondary', label: 'Countertop', default: DEFAULT_MATERIALS.concreteFloor },
      { id: 'accent', label: 'Hardware', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.interiorWhite,
      secondary: DEFAULT_MATERIALS.concreteFloor,
      accent: DEFAULT_MATERIALS.metalDark,
    },
    presets: [
      { id: '1200', name: '1.2m Module', width: 1200, depth: 600, height: 900 },
      { id: '2400', name: '2.4m Run', width: 2400, depth: 600, height: 900 },
    ],
    params: [],
    render3D: KitchenCounter3D,
    render2D: KitchenCounter2D,
  },
  {
    id: 'kitchen-island',
    name: 'Kitchen Island',
    category: 'kitchen-dining',
    description: 'Waterfall countertop island with overhang and optional bar stools',
    tags: ['island', 'bar', 'kitchen', 'breakfast'],
    defaultWidth: 2200,
    defaultDepth: 1050,
    defaultHeight: 900,
    minWidth: 1200,
    maxWidth: 4000,
    minDepth: 750,
    maxDepth: 1500,
    minHeight: 820,
    maxHeight: 1050,
    defaultElevationMm: 0,
    wallSnap: 'none',
    materialSlots: [
      { id: 'primary', label: 'Base Wood', default: DEFAULT_MATERIALS.oakWood },
      { id: 'secondary', label: 'Waterfall Top', default: DEFAULT_MATERIALS.tileLight },
      { id: 'accent', label: 'Stool Frames', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.oakWood,
      secondary: DEFAULT_MATERIALS.tileLight,
      accent: DEFAULT_MATERIALS.metalDark,
    },
    presets: [
      { id: 'compact', name: 'Compact 1.6m', width: 1600, depth: 950, height: 900 },
      { id: 'grand', name: 'Entertainer 2.6m', width: 2600, depth: 1100, height: 900 },
    ],
    params: [{ id: 'showStools', label: 'Include Bar Stools', type: 'boolean', default: true }],
    render3D: KitchenIsland3D,
    render2D: KitchenIsland2D,
  },
  {
    id: 'kitchen-sink-counter',
    name: 'Kitchen Sink Counter',
    category: 'kitchen-dining',
    description: 'Sink base cabinet with stainless basin and gooseneck faucet',
    tags: ['sink', 'faucet', 'kitchen', 'counter'],
    defaultWidth: 1200,
    defaultDepth: 600,
    defaultHeight: 900,
    minWidth: 650,
    maxWidth: 2400,
    minDepth: 500,
    maxDepth: 850,
    minHeight: 800,
    maxHeight: 1020,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Cabinet', default: DEFAULT_MATERIALS.interiorWhite },
      { id: 'secondary', label: 'Countertop', default: DEFAULT_MATERIALS.concreteFloor },
      { id: 'accent', label: 'Basin & Faucet', default: DEFAULT_MATERIALS.metalBrushed },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.interiorWhite,
      secondary: DEFAULT_MATERIALS.concreteFloor,
      accent: DEFAULT_MATERIALS.metalBrushed,
    },
    presets: [{ id: 'std', name: 'Standard 1.2m', width: 1200, depth: 600, height: 900 }],
    params: [],
    render3D: KitchenSinkCounter3D,
    render2D: KitchenSinkCounter2D,
  },
  {
    id: 'stove-range',
    name: 'Stove & Oven Range',
    category: 'kitchen-dining',
    description: '4-burner cooktop with glass oven door and rotary knobs',
    tags: ['stove', 'oven', 'cooker', 'range', 'appliance'],
    defaultWidth: 760,
    defaultDepth: 640,
    defaultHeight: 900,
    minWidth: 550,
    maxWidth: 1200,
    minDepth: 550,
    maxDepth: 800,
    minHeight: 820,
    maxHeight: 1000,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Stainless Body', default: DEFAULT_MATERIALS.metalBrushed },
      { id: 'secondary', label: 'Cooktop Glass', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.metalBrushed,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [
      { id: 'std', name: 'Standard 76cm', width: 760, depth: 640, height: 900 },
      { id: 'pro', name: 'Chef Range 90cm', width: 900, depth: 680, height: 900 },
    ],
    params: [],
    render3D: StoveRange3D,
    render2D: StoveRange2D,
  },
  {
    id: 'refrigerator',
    name: 'Refrigerator',
    category: 'kitchen-dining',
    description: 'French-door or single-door fridge with crisp metallic finish',
    tags: ['fridge', 'freezer', 'kitchen', 'appliance'],
    defaultWidth: 910,
    defaultDepth: 740,
    defaultHeight: 1800,
    minWidth: 580,
    maxWidth: 1200,
    minDepth: 580,
    maxDepth: 900,
    minHeight: 1450,
    maxHeight: 2200,
    defaultElevationMm: 0,
    wallSnap: 'back-flush',
    materialSlots: [
      { id: 'primary', label: 'Doors & Body', default: DEFAULT_MATERIALS.metalBrushed },
      { id: 'secondary', label: 'Handles', default: DEFAULT_MATERIALS.metalDark },
    ],
    defaultMaterials: {
      primary: DEFAULT_MATERIALS.metalBrushed,
      secondary: DEFAULT_MATERIALS.metalDark,
    },
    presets: [
      { id: 'french', name: 'French Door', width: 910, depth: 740, height: 1800, params: { style: 'french-door' } },
      { id: 'single', name: 'Slim Single', width: 650, depth: 680, height: 1750, params: { style: 'single-door' } },
    ],
    params: [
      {
        id: 'style',
        label: 'Door Layout',
        type: 'select',
        default: 'french-door',
        options: [
          { value: 'french-door', label: 'French Door' },
          { value: 'single-door', label: 'Single Door' },
        ],
      },
    ],
    render3D: Refrigerator3D,
    render2D: Refrigerator2D,
  },
];
