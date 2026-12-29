'use client';

import type { ThreeEvent } from '@react-three/fiber';
import type { Level, WallOpening, WallSegment } from '@/types';
import { getWallDirection, getWallEndpoints } from '@/core/geometry';
import { useArchitecturalMaterial } from './materialHelper';

interface OpeningMesh3DProps {
  level: Level;
  wall: WallSegment;
  opening: WallOpening;
  selected: boolean;
  onSelect: (e: ThreeEvent<MouseEvent>) => void;
}

/**
 * Renders crisp 3D doors & windows seated cleanly inside analytic wall opening spans.
 * Local frame: +X along wall direction, +Y up from sill, +Z left side (+normal), -Z right side (-normal).
 */
export function OpeningMesh3D({
  level,
  wall,
  opening,
  selected,
  onSelect,
}: OpeningMesh3DProps) {
  const endpoints = getWallEndpoints(level, wall);
  const dir = getWallDirection(level, wall);

  const frameMat = useArchitecturalMaterial(opening.frameMaterial, {
    selected,
    repeatX: 1,
    repeatY: 1,
  });
  const panelMat = useArchitecturalMaterial(opening.panelMaterial, {
    selected,
    repeatX: 1,
    repeatY: Math.max(0.5, opening.height / 1000),
    opacityOverride: opening.panelMaterial.preset === 'glass' ? 0.36 : undefined,
  });

  if (!endpoints) return null;

  const wM = opening.width / 1000;
  const hM = opening.height / 1000;
  const sillM = opening.sillHeight / 1000;
  const wallThickM = wall.thickness / 1000;
  const frameDepth = wallThickM + 0.018;
  const frameFace = 0.048;

  const midOffsetM = (opening.offsetMm + opening.width / 2) / 1000;
  const posX = endpoints.start.x / 1000 + dir.dx * midOffsetM;
  const posZ = endpoints.start.z / 1000 + dir.dz * midOffsetM;
  // Local +X -> (dx, dz) requires rotationY = -atan2(dz, dx)
  const rotationY = -Math.atan2(dir.dz, dir.dx);

  const innerW = Math.max(0.08, wM - frameFace * 2);
  const innerH = Math.max(0.08, hM - (opening.sillHeight > 0 ? frameFace * 2 : frameFace));
  const doorThick = 0.042;
  const swingSign = opening.swingSide === 'left' ? 1 : -1;
  const hingeSign = opening.hingeEnd === 'start' ? -1 : 1;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 5) return;
    onSelect(e);
  };

  return (
    <group
      position={[posX, sillM, posZ]}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
    >
      {/* Left vertical jamb */}
      <mesh
        position={[-wM / 2 + frameFace / 2, hM / 2, 0]}
        material={frameMat}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[frameFace, hM, frameDepth]} />
      </mesh>
      {/* Right vertical jamb */}
      <mesh
        position={[wM / 2 - frameFace / 2, hM / 2, 0]}
        material={frameMat}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[frameFace, hM, frameDepth]} />
      </mesh>
      {/* Top head frame */}
      <mesh
        position={[0, hM - frameFace / 2, 0]}
        material={frameMat}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[wM, frameFace, frameDepth]} />
      </mesh>

      {/* Bottom sill / frame for windows */}
      {opening.kind === 'casement-window' || opening.kind === 'picture-window' ? (
        <>
          <mesh
            position={[0, frameFace / 2, 0]}
            material={frameMat}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[wM, frameFace, frameDepth]} />
          </mesh>
          {/* Protruding architectural sill */}
          <mesh
            position={[0, 0.014, 0]}
            material={frameMat}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[wM + 0.06, 0.028, wallThickM + 0.08]} />
          </mesh>
          {/* Glass pane */}
          <mesh position={[0, hM / 2, 0]} material={panelMat}>
            <boxGeometry args={[innerW, innerH, 0.016]} />
          </mesh>
          {/* Center mullion for casement window or wide picture window */}
          {(opening.kind === 'casement-window' || wM >= 1.5) && (
            <mesh
              position={[0, hM / 2, 0]}
              material={frameMat}
              castShadow
            >
              <boxGeometry args={[0.032, innerH, 0.042]} />
            </mesh>
          )}
        </>
      ) : opening.kind === 'sliding-door' ? (
        <>
          {/* Bottom track */}
          <mesh position={[0, 0.012, 0]} material={frameMat} receiveShadow>
            <boxGeometry args={[wM, 0.024, frameDepth]} />
          </mesh>
          {/* Rear fixed glass sash */}
          <group position={[-innerW / 4 + 0.015, hM / 2, -0.022]}>
            <mesh material={panelMat}>
              <boxGeometry args={[innerW / 2 + 0.03, innerH - 0.04, 0.014]} />
            </mesh>
            {/* Sash perimeter stiles */}
            <mesh position={[-(innerW / 4 + 0.015), 0, 0]} material={frameMat} castShadow>
              <boxGeometry args={[0.036, innerH, 0.032]} />
            </mesh>
            <mesh position={[innerW / 4 + 0.015, 0, 0]} material={frameMat} castShadow>
              <boxGeometry args={[0.036, innerH, 0.032]} />
            </mesh>
            <mesh position={[0, innerH / 2 - 0.018, 0]} material={frameMat} castShadow>
              <boxGeometry args={[innerW / 2 + 0.03, 0.036, 0.032]} />
            </mesh>
            <mesh position={[0, -innerH / 2 + 0.018, 0]} material={frameMat} castShadow>
              <boxGeometry args={[innerW / 2 + 0.03, 0.036, 0.032]} />
            </mesh>
          </group>
          {/* Front sliding glass sash */}
          <group position={[innerW / 4 - 0.015, hM / 2, 0.022]}>
            <mesh material={panelMat}>
              <boxGeometry args={[innerW / 2 + 0.03, innerH - 0.04, 0.014]} />
            </mesh>
            <mesh position={[-(innerW / 4 + 0.015), 0, 0]} material={frameMat} castShadow>
              <boxGeometry args={[0.036, innerH, 0.032]} />
            </mesh>
            <mesh position={[innerW / 4 + 0.015, 0, 0]} material={frameMat} castShadow>
              <boxGeometry args={[0.036, innerH, 0.032]} />
            </mesh>
            <mesh position={[0, innerH / 2 - 0.018, 0]} material={frameMat} castShadow>
              <boxGeometry args={[innerW / 2 + 0.03, 0.036, 0.032]} />
            </mesh>
            <mesh position={[0, -innerH / 2 + 0.018, 0]} material={frameMat} castShadow>
              <boxGeometry args={[innerW / 2 + 0.03, 0.036, 0.032]} />
            </mesh>
            {/* Slim pull handle */}
            <mesh position={[-(innerW / 4 - 0.035), -0.05, 0.024]} material={frameMat}>
              <boxGeometry args={[0.016, 0.18, 0.022]} />
            </mesh>
          </group>
        </>
      ) : opening.kind === 'single-door' ? (
        /* Single door slightly ajar (16°) so depth & swing read cleanly in 3D */
        <group
          position={[hingeSign * (innerW / 2), 0, swingSign * (wallThickM * 0.25)]}
          rotation={[0, hingeSign * swingSign * 0.26, 0]}
        >
          <mesh
            position={[-hingeSign * (innerW / 2), innerH / 2, 0]}
            material={panelMat}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[innerW - 0.008, innerH - 0.012, doorThick]} />
          </mesh>
          {/* Lever handles on both faces */}
          <mesh
            position={[-hingeSign * (innerW - 0.09), 0.98, 0]}
            castShadow
          >
            <boxGeometry args={[0.09, 0.022, doorThick + 0.085]} />
            <meshStandardMaterial color="#A6ACB3" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      ) : opening.kind === 'double-door' ? (
        /* Symmetric double door panels slightly ajar */
        <>
          <group
            position={[-innerW / 2, 0, swingSign * (wallThickM * 0.2)]}
            rotation={[0, -swingSign * 0.22, 0]}
          >
            <mesh
              position={[innerW / 4, innerH / 2, 0]}
              material={panelMat}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[innerW / 2 - 0.01, innerH - 0.012, doorThick]} />
            </mesh>
            <mesh position={[innerW / 2 - 0.08, 0.98, 0]} castShadow>
              <boxGeometry args={[0.08, 0.022, doorThick + 0.085]} />
              <meshStandardMaterial color="#A6ACB3" metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
          <group
            position={[innerW / 2, 0, swingSign * (wallThickM * 0.2)]}
            rotation={[0, swingSign * 0.22, 0]}
          >
            <mesh
              position={[-innerW / 4, innerH / 2, 0]}
              material={panelMat}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[innerW / 2 - 0.01, innerH - 0.012, doorThick]} />
            </mesh>
            <mesh position={[-(innerW / 2 - 0.08), 0.98, 0]} castShadow>
              <boxGeometry args={[0.08, 0.022, doorThick + 0.085]} />
              <meshStandardMaterial color="#A6ACB3" metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
        </>
      ) : (
        /* Archway / cased pass-through: subtle chamfered casing trim already rendered above */
        <mesh position={[0, hM - frameFace - 0.025, 0]} material={frameMat}>
          <boxGeometry args={[innerW, 0.018, frameDepth + 0.01]} />
        </mesh>
      )}
    </group>
  );
}
