import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getMaterialProperties, getProceduralTexture, darkenHex, lightenHex } from '@/core/materials';
import type { AssetParamValue, MaterialAssignment, Millimeters } from '@/types/project';

/** Convert millimeters to Three.js meters (1 unit = 1 meter). */
export const mm = (v: Millimeters): number => v / 1000;

export const FALLBACK_MATERIAL: MaterialAssignment = {
  preset: 'paint',
  color: '#E6E2DA',
};

/** Resolve a material slot safely with fallback. */
export function resolveSlot(
  materials: Record<string, MaterialAssignment> | undefined,
  slotId: string,
  fallback: MaterialAssignment = FALLBACK_MATERIAL,
): MaterialAssignment {
  return materials?.[slotId] ?? fallback;
}

/** Read numeric param safely with clamping. */
export function getNumParam(
  params: Record<string, AssetParamValue> | undefined,
  key: string,
  fallback: number,
  min?: number,
  max?: number,
): number {
  const raw = params?.[key];
  let value = typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
  if (min !== undefined) value = Math.max(min, value);
  if (max !== undefined) value = Math.min(max, value);
  return value;
}

/** Read boolean param safely. */
export function getBoolParam(
  params: Record<string, AssetParamValue> | undefined,
  key: string,
  fallback: boolean,
): boolean {
  const raw = params?.[key];
  return typeof raw === 'boolean' ? raw : fallback;
}

/** Read string param safely. */
export function getStrParam(
  params: Record<string, AssetParamValue> | undefined,
  key: string,
  fallback: string,
): string {
  const raw = params?.[key];
  return typeof raw === 'string' ? raw : fallback;
}

export interface SlotMaterialProps {
  material: MaterialAssignment;
  /** Optional subtle color adjustment (negative darkens, positive lightens, range -1..1). */
  shade?: number;
  /** Override opacity for translucent guides/glass. */
  opacity?: number;
  transparent?: boolean;
  roughnessOverride?: number;
  metalnessOverride?: number;
  side?: THREE.Side;
  /** Disable procedural canvas texture for crisp solid micro-details. */
  solid?: boolean;
}

/**
 * Memoized PBR material bound to a DraftSpace MaterialAssignment.
 * Note: Because procedural textures already bake the hex color, we set base `color` to
 * `#FFFFFF` when a texture map is active to avoid double-multiplying the tint.
 */
export const SlotMaterial: React.FC<SlotMaterialProps> = ({
  material,
  shade = 0,
  opacity,
  transparent,
  roughnessOverride,
  metalnessOverride,
  side,
  solid = false,
}) => {
  const adjustedColor = useMemo(() => {
    const base = material.color || FALLBACK_MATERIAL.color;
    if (shade === 0) return base;
    return shade > 0 ? lightenHex(base, shade) : darkenHex(base, -shade);
  }, [material.color, shade]);

  const props = useMemo(
    () => getMaterialProperties({ ...material, color: adjustedColor }),
    [material, adjustedColor],
  );

  const texture = useMemo(() => {
    if (solid || material.preset === 'glass' || material.preset === 'metal') {
      return null;
    }
    return getProceduralTexture(material.preset, adjustedColor, material.scale ?? 1);
  }, [solid, material.preset, adjustedColor, material.scale]);

  const isTransparent = transparent ?? (props.transparent || (opacity !== undefined && opacity < 1));
  const finalOpacity = opacity ?? props.opacity;
  const roughness = roughnessOverride ?? props.roughness;
  const metalness = metalnessOverride ?? props.metalness;

  if (material.preset === 'glass') {
    return (
      <meshPhysicalMaterial
        color={adjustedColor}
        roughness={roughnessOverride ?? 0.08}
        metalness={metalnessOverride ?? 0.06}
        transparent
        opacity={finalOpacity}
        depthWrite={false}
        reflectivity={0.85}
        side={side ?? THREE.DoubleSide}
      />
    );
  }

  return (
    <meshStandardMaterial
      color={texture ? '#FFFFFF' : adjustedColor}
      map={texture ?? undefined}
      roughness={roughness}
      metalness={metalness}
      transparent={isTransparent}
      opacity={finalOpacity}
      depthWrite={!isTransparent || finalOpacity >= 0.9}
      envMapIntensity={props.envMapIntensity}
      side={side}
    />
  );
};

export interface BoxPartProps {
  /** Center position in meters. */
  pos?: [number, number, number];
  /** Box dimensions [widthX, heightY, depthZ] in meters. */
  size: [number, number, number];
  /** Rotation [rx, ry, rz] in radians. */
  rot?: [number, number, number];
  material: MaterialAssignment;
  shade?: number;
  opacity?: number;
  transparent?: boolean;
  roughnessOverride?: number;
  metalnessOverride?: number;
  solid?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  side?: THREE.Side;
}

export const BoxPart: React.FC<BoxPartProps> = ({
  pos = [0, 0, 0],
  size,
  rot,
  material,
  shade,
  opacity,
  transparent,
  roughnessOverride,
  metalnessOverride,
  solid,
  castShadow = true,
  receiveShadow = true,
  side,
}) => (
  <mesh
    position={pos}
    rotation={rot}
    castShadow={castShadow}
    receiveShadow={receiveShadow}
  >
    <boxGeometry args={[Math.max(0.002, size[0]), Math.max(0.002, size[1]), Math.max(0.002, size[2])]} />
    <SlotMaterial
      material={material}
      shade={shade}
      opacity={opacity}
      transparent={transparent}
      roughnessOverride={roughnessOverride}
      metalnessOverride={metalnessOverride}
      solid={solid}
      side={side}
    />
  </mesh>
);

export interface CylinderPartProps {
  pos?: [number, number, number];
  rot?: [number, number, number];
  rTop: number;
  rBot?: number;
  height: number;
  segments?: number;
  material: MaterialAssignment;
  shade?: number;
  opacity?: number;
  transparent?: boolean;
  solid?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  openEnded?: boolean;
  side?: THREE.Side;
}

export const CylinderPart: React.FC<CylinderPartProps> = ({
  pos = [0, 0, 0],
  rot,
  rTop,
  rBot,
  height,
  segments = 16,
  material,
  shade,
  opacity,
  transparent,
  solid = true,
  castShadow = true,
  receiveShadow = true,
  openEnded = false,
  side,
}) => (
  <mesh position={pos} rotation={rot} castShadow={castShadow} receiveShadow={receiveShadow}>
    <cylinderGeometry
      args={[Math.max(0.002, rTop), Math.max(0.002, rBot ?? rTop), Math.max(0.002, height), segments, 1, openEnded]}
    />
    <SlotMaterial
      material={material}
      shade={shade}
      opacity={opacity}
      transparent={transparent}
      solid={solid}
      side={side}
    />
  </mesh>
);

export interface SpherePartProps {
  pos?: [number, number, number];
  scale?: [number, number, number];
  radius: number;
  segments?: number;
  material: MaterialAssignment;
  shade?: number;
  solid?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

export const SpherePart: React.FC<SpherePartProps> = ({
  pos = [0, 0, 0],
  scale,
  radius,
  segments = 16,
  material,
  shade,
  solid = true,
  castShadow = true,
  receiveShadow = true,
}) => (
  <mesh position={pos} scale={scale} castShadow={castShadow} receiveShadow={receiveShadow}>
    <sphereGeometry args={[Math.max(0.005, radius), segments, Math.max(8, Math.floor(segments * 0.75))]} />
    <SlotMaterial material={material} shade={shade} solid={solid} />
  </mesh>
);

export interface LegSetProps {
  /** Span width (X) in meters. */
  width: number;
  /** Span depth (Z) in meters. */
  depth: number;
  /** Leg height in meters. */
  height: number;
  /** Inset distance from edges in meters. */
  inset?: number;
  /** Leg thickness or diameter in meters. */
  thickness?: number;
  /** Tapered round or square legs. */
  shape?: 'round' | 'square' | 'tapered';
  /** Base Y offset in meters (default 0). */
  baseY?: number;
  material: MaterialAssignment;
  shade?: number;
}

export const LegSet: React.FC<LegSetProps> = ({
  width,
  depth,
  height,
  inset = 0.055,
  thickness = 0.042,
  shape = 'tapered',
  baseY = 0,
  material,
  shade = -0.05,
}) => {
  const lx = Math.max(0.02, width / 2 - inset);
  const lz = Math.max(0.02, depth / 2 - inset);
  const cy = baseY + height / 2;
  const corners: Array<[number, number]> = [
    [-lx, -lz],
    [lx, -lz],
    [-lx, lz],
    [lx, lz],
  ];

  return (
    <group>
      {corners.map(([cx, cz], idx) =>
        shape === 'square' ? (
          <BoxPart
            key={idx}
            pos={[cx, cy, cz]}
            size={[thickness, height, thickness]}
            material={material}
            shade={shade}
            solid
          />
        ) : (
          <CylinderPart
            key={idx}
            pos={[cx, cy, cz]}
            rTop={thickness / 2}
            rBot={shape === 'tapered' ? (thickness / 2) * 0.62 : thickness / 2}
            height={height}
            segments={12}
            material={material}
            shade={shade}
          />
        ),
      )}
    </group>
  );
};

export interface HandleBarProps {
  pos: [number, number, number];
  length?: number;
  orientation?: 'horizontal' | 'vertical';
  material: MaterialAssignment;
  thickness?: number;
}

export const HandleBar: React.FC<HandleBarProps> = ({
  pos,
  length = 0.14,
  orientation = 'horizontal',
  material,
  thickness = 0.012,
}) => {
  const size: [number, number, number] =
    orientation === 'horizontal'
      ? [length, thickness, thickness * 1.4]
      : [thickness, length, thickness * 1.4];
  return <BoxPart pos={pos} size={size} material={material} solid castShadow={false} />;
};

export interface SelectedHighlightProps {
  width: number;
  depth: number;
  selected?: boolean;
}

/** Subtle crisp blueprint outline ring drawn on floor when selected in 3D. */
export const SelectionHalo: React.FC<SelectedHighlightProps> = ({ width, depth, selected }) => {
  if (!selected) return null;
  const pad = 0.04;
  return (
    <mesh position={[0, 0.004, 0]}>
      <boxGeometry args={[width + pad * 2, 0.004, depth + pad * 2]} />
      <meshBasicMaterial color="#2563EB" transparent opacity={0.16} depthWrite={false} />
    </mesh>
  );
};

/** Helper to safely memoize extruded THREE.Shape geometry. */
export function useExtrudedGeometry(
  buildShape: () => THREE.Shape,
  depth: number,
  deps: React.DependencyList,
  bevel = false,
): THREE.ExtrudeGeometry {
  return useMemo(() => {
    const shape = buildShape();
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.004, depth),
      bevelEnabled: bevel,
      bevelThickness: bevel ? 0.008 : 0,
      bevelSize: bevel ? 0.008 : 0,
      bevelSegments: bevel ? 2 : 0,
    });
    return geom;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Helper for clean rounded cushion blocks (subtle bevel so upholstery catches light). */
export const RoundedBlock: React.FC<{
  pos?: [number, number, number];
  size: [number, number, number];
  rot?: [number, number, number];
  radius?: number;
  material: MaterialAssignment;
  shade?: number;
  opacity?: number;
  transparent?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
}> = ({
  pos = [0, 0, 0],
  size,
  rot,
  radius = 0.025,
  material,
  shade,
  opacity,
  transparent,
  castShadow = true,
  receiveShadow = true,
}) => {
  const [w, h, d] = size;
  const r = Math.min(radius, w * 0.25, d * 0.25, h * 0.35);

  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const hw = Math.max(0.005, w / 2 - r);
    const hd = Math.max(0.005, d / 2 - r);
    shape.moveTo(-hw, -hd - r);
    shape.lineTo(hw, -hd - r);
    shape.quadraticCurveTo(hw + r, -hd - r, hw + r, -hd);
    shape.lineTo(hw + r, hd);
    shape.quadraticCurveTo(hw + r, hd + r, hw, hd + r);
    shape.lineTo(-hw, hd + r);
    shape.quadraticCurveTo(-hw - r, hd + r, -hw - r, hd);
    shape.lineTo(-hw - r, -hd);
    shape.quadraticCurveTo(-hw - r, -hd - r, -hw, -hd - r);

    const extrudeDepth = Math.max(0.004, h - r * 0.6);
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelThickness: r * 0.3,
      bevelSize: r * 0.22,
      bevelSegments: 2,
    });
    geom.rotateX(-Math.PI / 2);
    geom.translate(0, -extrudeDepth / 2, 0);
    geom.computeVertexNormals();
    return geom;
  }, [w, h, d, r]);

  return (
    <mesh
      position={pos}
      rotation={rot}
      geometry={geometry}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <SlotMaterial material={material} shade={shade} opacity={opacity} transparent={transparent} />
    </mesh>
  );
};
