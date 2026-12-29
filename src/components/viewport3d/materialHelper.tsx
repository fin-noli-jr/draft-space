'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getMaterialProperties, getProceduralTexture } from '@/core/materials';
import type { MaterialAssignment, Point2D } from '@/types';

/**
 * Ensures a THREE.Shape contour in (sx, sy) space has the desired winding direction
 * (CCW = positive signed area for outer boundaries, CW = negative for holes).
 */
export function signedShapeArea(pts: THREE.Vector2[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area * 0.5;
}

/**
 * Converts world 2D horizontal points (x, z in meters) into THREE.Shape points (sx = x, sy = -z)
 * so that rotating the resulting geometry by rotation={[-Math.PI / 2, 0, 0]} restores exact world (x, y_depth, z).
 */
export function worldXZToShapePoints(
  pointsMm: Point2D[],
  winding: 'ccw' | 'cw',
): THREE.Vector2[] {
  const pts = pointsMm.map((p) => new THREE.Vector2(p.x / 1000, -p.z / 1000));
  const area = signedShapeArea(pts);
  if (winding === 'ccw' && area < 0) {
    pts.reverse();
  } else if (winding === 'cw' && area > 0) {
    pts.reverse();
  }
  return pts;
}

/**
 * Creates a cloned, properly scaled procedural texture for a material assignment.
 * The caller owns disposal of the returned texture (if non-null).
 */
export function createWorldScaledTexture(
  material: MaterialAssignment,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture | null {
  const base = getProceduralTexture(material.preset, material.color, material.scale ?? 1);
  if (!base) return null;
  const props = getMaterialProperties(material);
  const tex = base.clone();
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(props.repeatPerMeter * repeatX, props.repeatPerMeter * repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Hook returning a memoized THREE.MeshStandardMaterial / MeshPhysicalMaterial
 * synced to a DraftSpace MaterialAssignment, with clean disposal.
 */
export function useArchitecturalMaterial(
  material: MaterialAssignment,
  options?: {
    repeatX?: number;
    repeatY?: number;
    side?: THREE.Side;
    selected?: boolean;
    emissiveHex?: string;
    emissiveIntensity?: number;
    opacityOverride?: number;
    polygonOffset?: boolean;
  },
): THREE.Material {
  const preset = material.preset;
  const color = material.color || '#F6F3EE';
  const scale = material.scale ?? 1;
  const repeatX = options?.repeatX ?? 1;
  const repeatY = options?.repeatY ?? 1;
  const side = options?.side ?? THREE.FrontSide;
  const selected = options?.selected ?? false;
  const emissiveHex = options?.emissiveHex;
  const emissiveIntensity = options?.emissiveIntensity ?? 0;
  const opacityOverride = options?.opacityOverride;
  const polygonOffset = options?.polygonOffset ?? false;

  const built = useMemo(() => {
    const props = getMaterialProperties({ preset, color, scale });
    const isGlass = preset === 'glass';
    const texture = isGlass
      ? null
      : createWorldScaledTexture({ preset, color, scale }, repeatX, repeatY);

    const emissive = selected
      ? new THREE.Color('#2563EB')
      : emissiveHex
        ? new THREE.Color(emissiveHex)
        : new THREE.Color('#000000');
    const eIntensity = selected ? 0.16 : emissiveIntensity;

    const mat = isGlass
      ? new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(props.color),
          roughness: 0.06,
          metalness: 0.08,
          transparent: true,
          opacity: opacityOverride ?? 0.34,
          reflectivity: 0.9,
          clearcoat: 0.8,
          clearcoatRoughness: 0.08,
          depthWrite: false,
          side: THREE.DoubleSide,
          emissive,
          emissiveIntensity: eIntensity,
        })
      : new THREE.MeshStandardMaterial({
          color: texture ? new THREE.Color('#FFFFFF') : new THREE.Color(props.color),
          map: texture ?? undefined,
          roughness: props.roughness,
          metalness: props.metalness,
          transparent: opacityOverride !== undefined ? opacityOverride < 1 : props.transparent,
          opacity: opacityOverride ?? props.opacity,
          depthWrite: opacityOverride !== undefined ? opacityOverride >= 1 : !props.transparent,
          side,
          emissive,
          emissiveIntensity: eIntensity,
          envMapIntensity: props.envMapIntensity,
          polygonOffset,
          polygonOffsetFactor: polygonOffset ? -1 : 0,
          polygonOffsetUnits: polygonOffset ? -1 : 0,
        });

    return { mat, texture };
  }, [
    preset,
    color,
    scale,
    repeatX,
    repeatY,
    side,
    selected,
    emissiveHex,
    emissiveIntensity,
    opacityOverride,
    polygonOffset,
  ]);

  useEffect(() => {
    return () => {
      built.texture?.dispose();
      built.mat.dispose();
    };
  }, [built]);

  return built.mat;
}

/**
 * Computes sky palette, sun vector, light color, and intensity from fractional hour (6.0–18.5)
 * and northAngleDeg (0° = -Z).
 */
export interface SunAtmosphere {
  sunPosition: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  skyTopColor: string;
  skyHorizonColor: string;
  fogColor: string;
  elevationDeg: number;
}

function lerpColorHex(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  ca.lerp(cb, clamped);
  return `#${ca.getHexString()}`;
}

export function computeSunAtmosphere(
  sunHour: number,
  northAngleDeg: number,
  sceneRadius = 28,
): SunAtmosphere {
  const hour = Math.max(5.5, Math.min(19.5, sunHour));
  // Normalized daylight progress: 0 at 6:00 (sunrise East), 0.5 at 12:15 (solar noon), 1 at 18:30 (sunset West)
  const dayT = Math.max(0, Math.min(1, (hour - 6.0) / 12.5));

  // Elevation rises smoothly up to ~68° at midday, minimum 8° at sunrise/sunset so shadows stay dramatic & usable
  const sinArc = Math.sin(dayT * Math.PI);
  const elevationRad = THREE.MathUtils.degToRad(8 + sinArc * 60);
  const elevationDeg = THREE.MathUtils.radToDeg(elevationRad);

  // Azimuth: moves from East (+X) through South (+Z) to West (-X), rotated by northAngleDeg
  const baseAzimuthRad = THREE.MathUtils.lerp(Math.PI * 0.42, -Math.PI * 0.42, dayT);
  const northRad = THREE.MathUtils.degToRad(northAngleDeg);
  const azimuthRad = baseAzimuthRad + northRad;

  const horiz = Math.cos(elevationRad) * sceneRadius;
  const sunX = Math.sin(azimuthRad) * horiz;
  const sunY = Math.sin(elevationRad) * sceneRadius;
  const sunZ = Math.cos(azimuthRad) * horiz;

  // Color ramp across the day
  const goldenFactor = Math.max(0, 1 - sinArc * 1.65); // 1 near sunrise/sunset, 0 midday
  const isEvening = dayT > 0.5;
  const isTwilight = hour >= 18.0 || hour <= 6.2;

  let skyTopColor = '#6EA8DE';
  let skyHorizonColor = '#E7F0F9';
  let sunColor = '#FFF8EE';
  let sunIntensity = 2.15;
  let hemiSkyColor = '#D9ECFF';
  let hemiGroundColor = '#8C8472';
  let hemiIntensity = 0.72;

  if (isTwilight && isEvening) {
    skyTopColor = '#3A4A73';
    skyHorizonColor = '#E8B093';
    sunColor = '#FFAB78';
    sunIntensity = 1.05;
    hemiSkyColor = '#9BAED4';
    hemiGroundColor = '#5E5650';
    hemiIntensity = 0.58;
  } else if (goldenFactor > 0.01) {
    const targetTop = isEvening ? '#52689B' : '#6A94C8';
    const targetHorizon = isEvening ? '#F7C9A4' : '#FCE4C4';
    const targetSun = isEvening ? '#FFC08A' : '#FFD9A8';
    skyTopColor = lerpColorHex(skyTopColor, targetTop, goldenFactor);
    skyHorizonColor = lerpColorHex(skyHorizonColor, targetHorizon, goldenFactor);
    sunColor = lerpColorHex(sunColor, targetSun, goldenFactor);
    sunIntensity = THREE.MathUtils.lerp(2.2, 1.45, goldenFactor);
    hemiSkyColor = lerpColorHex(hemiSkyColor, isEvening ? '#FFD7BE' : '#FFEAD0', goldenFactor * 0.65);
    hemiIntensity = THREE.MathUtils.lerp(0.75, 0.58, goldenFactor);
  }

  return {
    sunPosition: [sunX, sunY, sunZ],
    sunColor,
    sunIntensity,
    hemiSkyColor,
    hemiGroundColor,
    hemiIntensity,
    skyTopColor,
    skyHorizonColor,
    fogColor: skyHorizonColor,
    elevationDeg,
  };
}
