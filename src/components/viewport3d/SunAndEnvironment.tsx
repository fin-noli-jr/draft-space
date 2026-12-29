'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import type { LotConfig } from '@/types';
import { computeSunAtmosphere, useArchitecturalMaterial } from './materialHelper';

interface SunAndEnvironmentProps {
  sunHour: number;
  northAngleDeg: number;
  lot: LotConfig;
  showLot: boolean;
  onBackgroundClick: () => void;
}

/**
 * Sky gradient dome, directional shadow-casting sun, hemisphere fill light,
 * ground plane, and optional architectural lot boundary + setback lines.
 */
export function SunAndEnvironment({
  sunHour,
  northAngleDeg,
  lot,
  showLot,
  onBackgroundClick,
}: SunAndEnvironmentProps) {
  const atmosphere = useMemo(
    () => computeSunAtmosphere(sunHour, northAngleDeg, 30),
    [sunHour, northAngleDeg],
  );

  // Subtle vertical sky gradient shader dome
  const skyUniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color(atmosphere.skyTopColor) },
      uHorizonColor: { value: new THREE.Color(atmosphere.skyHorizonColor) },
      uBottomColor: { value: new THREE.Color('#E8E4DC') },
    }),
    [],
  );

  useEffect(() => {
    skyUniforms.uTopColor.value.set(atmosphere.skyTopColor);
    skyUniforms.uHorizonColor.value.set(atmosphere.skyHorizonColor);
  }, [atmosphere.skyTopColor, atmosphere.skyHorizonColor, skyUniforms]);

  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          vec3 col = h >= 0.0
            ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55))
            : mix(uHorizonColor, uBottomColor, clamp(-h * 3.5, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
    });
  }, [skyUniforms]);

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
    };
  }, [skyMaterial]);

  const lotWidthM = lot.width / 1000;
  const lotDepthM = lot.depth / 1000;
  const halfW = lotWidthM / 2;
  const halfD = lotDepthM / 2;

  const groundMaterial = useArchitecturalMaterial(lot.groundMaterial, {
    repeatX: Math.max(4, lotWidthM),
    repeatY: Math.max(4, lotDepthM),
  });

  // Lot boundary rectangle points (y = -0.012m, 10mm cleanly above grass at -0.022m)
  const boundaryPoints = useMemo<[number, number, number][]>(() => {
    const y = -0.012;
    return [
      [-halfW, y, -halfD],
      [halfW, y, -halfD],
      [halfW, y, halfD],
      [-halfW, y, halfD],
      [-halfW, y, -halfD],
    ];
  }, [halfW, halfD]);

  // Buildable setback rectangle (front = +Z, rear = -Z matching standard blueprint orientation)
  const setbackPoints = useMemo<[number, number, number][] | null>(() => {
    const sideM = lot.setbackSides / 1000;
    const frontM = lot.setbackFront / 1000;
    const rearM = lot.setbackRear / 1000;
    const x0 = -halfW + sideM;
    const x1 = halfW - sideM;
    const z0 = -halfD + rearM;
    const z1 = halfD - frontM;
    if (x1 <= x0 + 0.1 || z1 <= z0 + 0.1) return null;
    const y = -0.01;
    return [
      [x0, y, z0],
      [x1, y, z0],
      [x1, y, z1],
      [x0, y, z1],
      [x0, y, z0],
    ];
  }, [halfW, halfD, lot.setbackSides, lot.setbackFront, lot.setbackRear]);

  return (
    <group>
      {/* Distant horizon fog for crisp architectural maquette depth */}
      <fog attach="fog" args={[atmosphere.fogColor, 38, 120]} />

      {/* Sky dome */}
      <mesh material={skyMaterial} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[110, 24, 16]} />
      </mesh>

      {/* Hemisphere sky/ground ambient fill */}
      <hemisphereLight
        args={[atmosphere.hemiSkyColor, atmosphere.hemiGroundColor, atmosphere.hemiIntensity]}
      />

      {/* Subtle neutral fill from opposite side so interior rooms stay legible */}
      <directionalLight
        position={[-atmosphere.sunPosition[0] * 0.6, 14, -atmosphere.sunPosition[2] * 0.6]}
        intensity={0.42}
        color="#DCE9F8"
      />

      {/* Primary shadow-casting sunlight */}
      <directionalLight
        position={atmosphere.sunPosition}
        intensity={atmosphere.sunIntensity}
        color={atmosphere.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={95}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.00045}
        shadow-normalBias={0.025}
        shadow-radius={2.5}
      />

      {/* Infinite soft horizon backdrop plane cleanly below lot plinth (plinth bottom = -0.095m) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.11, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          onBackgroundClick();
        }}
      >
        <circleGeometry args={[105, 48]} />
        <meshStandardMaterial color="#DFDDD6" roughness={0.98} metalness={0} />
      </mesh>

      {/* Main lot turf / ground surface */}
      {showLot && (
        <group>
          {/* Grass plane at y = -0.022m (13mm above plinth top at -0.035m, 10mm below lot lines at -0.012m) */}
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -0.022, 0]}
            material={groundMaterial}
            receiveShadow
            onClick={(e) => {
              e.stopPropagation();
              if (e.delta > 5) return;
              onBackgroundClick();
            }}
          >
            <planeGeometry args={[lotWidthM, lotDepthM]} />
          </mesh>

          {/* Subtle plinth edge around the lot: top = -0.065 + 0.03 = -0.035m, bottom = -0.095m */}
          <mesh position={[0, -0.065, 0]} receiveShadow>
            <boxGeometry args={[lotWidthM + 0.08, 0.06, lotDepthM + 0.08]} />
            <meshStandardMaterial color="#C8C3B8" roughness={0.92} metalness={0} />
          </mesh>

          {/* Lot boundary outline */}
          <Line
            points={boundaryPoints}
            color="#334155"
            lineWidth={1.6}
            transparent
            opacity={0.65}
          />

          {/* Buildable setback outline (dashed) */}
          {setbackPoints && (
            <Line
              points={setbackPoints}
              color="#2563EB"
              lineWidth={1.2}
              dashed
              dashSize={0.45}
              gapSize={0.3}
              transparent
              opacity={0.55}
            />
          )}
        </group>
      )}
    </group>
  );
}
