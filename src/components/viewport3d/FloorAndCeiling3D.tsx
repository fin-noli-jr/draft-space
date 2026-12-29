'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { DEFAULT_MATERIALS } from '@/core/constants';
import { polygonsOverlap, type DetectedRoom } from '@/core/geometry';
import type { FloorZone, Level } from '@/types';
import { useArchitecturalMaterial, worldXZToShapePoints } from './materialHelper';

interface RoomSlabProps {
  level: Level;
  room: DetectedRoom;
  cutouts: FloorZone[];
  selected: boolean;
  showCeiling: boolean;
  onSelect: (cycleKey: string) => void;
  onFloorDoubleClick?: (point: THREE.Vector3) => void;
}

/**
 * Builds ceiling points in (sx = x, sy = z) so rotation={[Math.PI / 2, 0, 0]} keeps normal pointing -Y (down)
 * with positive winding and zero negative scale!
 */
function buildCeilingPoints(pointsMm: { x: number; z: number }[]): THREE.Vector2[] {
  const pts = pointsMm.map((p) => new THREE.Vector2(p.x / 1000, p.z / 1000));
  let area = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  if (area < 0) pts.reverse();
  return pts;
}

function buildCeilingHolePoints(pointsMm: { x: number; z: number }[]): THREE.Vector2[] {
  const pts = pointsMm.map((p) => new THREE.Vector2(p.x / 1000, p.z / 1000));
  let area = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  if (area > 0) pts.reverse();
  return pts;
}

function RoomSlabMesh({
  level,
  room,
  cutouts,
  selected,
  showCeiling,
  onSelect,
  onFloorDoubleClick,
}: RoomSlabProps) {
  const roomMeta = level.roomMetas[room.cycleKey];
  const floorMaterial =
    roomMeta?.floorMaterial ??
    (level.kind === 'rooftop' ? DEFAULT_MATERIALS.concreteFloor : DEFAULT_MATERIALS.oakWood);

  const slabMat = useArchitecturalMaterial(floorMaterial, {
    selected,
    repeatX: 1,
    repeatY: 1,
  });

  const ceilingMat = useArchitecturalMaterial(DEFAULT_MATERIALS.interiorWhite, {
    repeatX: 1,
    repeatY: 1,
  });

  const slabThicknessM = Math.max(0.06, level.slabThickness / 1000);
  const wallHeightM = level.wallHeight / 1000;

  const overlappingCutouts = useMemo(
    () =>
      cutouts.filter(
        (z) => z.points.length >= 3 && polygonsOverlap(room.innerPolygon, z.points),
      ),
    [cutouts, room.innerPolygon],
  );

  // Build extruded slab shape with stairwell cutout holes subtracted cleanly!
  const slabGeometry = useMemo(() => {
    const outerPts = worldXZToShapePoints(
      room.innerPolygon.length >= 3 ? room.innerPolygon : room.centerPolygon,
      'ccw',
    );
    if (outerPts.length < 3) return null;

    const shape = new THREE.Shape(outerPts);
    for (const cutout of overlappingCutouts) {
      const holePts = worldXZToShapePoints(cutout.points, 'cw');
      if (holePts.length >= 3) {
        const hole = new THREE.Path(holePts);
        shape.holes.push(hole);
      }
    }

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: slabThicknessM,
      bevelEnabled: false,
      curveSegments: 1,
    });
    // ExtrudeGeometry already outputs planar UVs in shape units (meters)!
    geo.computeVertexNormals();
    return geo;
  }, [room.innerPolygon, room.centerPolygon, overlappingCutouts, slabThicknessM]);

  // Ceiling plane geometry (with same stairwell cutout holes, facing downward!)
  const ceilingGeometry = useMemo(() => {
    if (!showCeiling || !level.hasCeiling) return null;
    const outerPts = buildCeilingPoints(
      room.innerPolygon.length >= 3 ? room.innerPolygon : room.centerPolygon,
    );
    if (outerPts.length < 3) return null;

    const shape = new THREE.Shape(outerPts);
    for (const cutout of overlappingCutouts) {
      const holePts = buildCeilingHolePoints(cutout.points);
      if (holePts.length >= 3) {
        shape.holes.push(new THREE.Path(holePts));
      }
    }
    return new THREE.ShapeGeometry(shape);
  }, [showCeiling, level.hasCeiling, room.innerPolygon, room.centerPolygon, overlappingCutouts]);

  useEffect(() => {
    return () => {
      slabGeometry?.dispose();
    };
  }, [slabGeometry]);

  useEffect(() => {
    return () => {
      ceilingGeometry?.dispose();
    };
  }, [ceilingGeometry]);

  if (!slabGeometry) return null;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 5) return;
    onSelect(room.cycleKey);
  };

  const handleDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onFloorDoubleClick) return;
    e.stopPropagation();
    onFloorDoubleClick(e.point.clone());
  };

  return (
    <group>
      {/* Top of slab lands exactly at local y = 0 (level.elevation) */}
      <mesh
        geometry={slabGeometry}
        material={slabMat}
        position={[0, -slabThicknessM, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        castShadow
        receiveShadow
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
      />

      {/* Underside ceiling plane (rendered facing downward so looking from inside sees a crisp ceiling) */}
      {ceilingGeometry && (
        <mesh
          geometry={ceilingGeometry}
          material={ceilingMat}
          position={[0, wallHeightM - 0.004, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          receiveShadow
        />
      )}
    </group>
  );
}

interface FloorZoneMeshProps {
  zone: FloorZone;
  selected: boolean;
  onSelect: (zoneId: string) => void;
  onFloorDoubleClick?: (point: THREE.Vector3) => void;
}

function FloorZoneMesh({
  zone,
  selected,
  onSelect,
  onFloorDoubleClick,
}: FloorZoneMeshProps) {
  const mat = useArchitecturalMaterial(zone.material, {
    selected,
    repeatX: 1,
    repeatY: 1,
    polygonOffset: true,
  });

  const elevationOffsetM = zone.elevationOffsetMm / 1000;
  // Stagger zone tops cleanly above grass (-0.022m), room slab (0.000m), and each other
  const thicknessM = elevationOffsetM > 0.02 ? elevationOffsetM : 0.014;
  const topY =
    elevationOffsetM > 0.02
      ? elevationOffsetM + 0.004
      : elevationOffsetM > 0
        ? 0.004 + elevationOffsetM
        : 0.004 + Math.max(-0.002, elevationOffsetM * 0.05);
  const baseY = topY - thicknessM;

  const geometry = useMemo(() => {
    if (zone.points.length < 3) return null;
    const pts = worldXZToShapePoints(zone.points, 'ccw');
    const shape = new THREE.Shape(pts);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thicknessM,
      bevelEnabled: false,
      curveSegments: 1,
    });
    geo.computeVertexNormals();
    return geo;
  }, [zone.points, thicknessM]);

  useEffect(() => {
    return () => {
      geometry?.dispose();
    };
  }, [geometry]);

  if (!geometry) return null;

  return (
    <mesh
      geometry={geometry}
      material={mat}
      position={[0, baseY, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      castShadow
      receiveShadow
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 5) return;
        onSelect(zone.id);
      }}
      onDoubleClick={(e) => {
        if (!onFloorDoubleClick) return;
        e.stopPropagation();
        onFloorDoubleClick(e.point.clone());
      }}
    />
  );
}

interface FloorAndCeiling3DProps {
  level: Level;
  rooms: DetectedRoom[];
  showCeiling: boolean;
  selectedRoomKey: string | null;
  selectedZoneId: string | null;
  onSelectRoom: (cycleKey: string) => void;
  onSelectZone: (zoneId: string) => void;
  onFloorDoubleClick?: (point: THREE.Vector3) => void;
}

export function FloorAndCeiling3D({
  level,
  rooms,
  showCeiling,
  selectedRoomKey,
  selectedZoneId,
  onSelectRoom,
  onSelectZone,
  onFloorDoubleClick,
}: FloorAndCeiling3DProps) {
  const { cutouts, pads } = useMemo(() => {
    const allZones = Object.values(level.floorZones);
    return {
      cutouts: allZones.filter((z) => z.isCutout),
      pads: allZones.filter((z) => !z.isCutout),
    };
  }, [level.floorZones]);

  return (
    <group>
      {rooms.map((room) => (
        <RoomSlabMesh
          key={room.cycleKey}
          level={level}
          room={room}
          cutouts={cutouts}
          selected={selectedRoomKey === room.cycleKey}
          showCeiling={showCeiling}
          onSelect={onSelectRoom}
          onFloorDoubleClick={onFloorDoubleClick}
        />
      ))}

      {pads.map((zone) => (
        <FloorZoneMesh
          key={zone.id}
          zone={zone}
          selected={selectedZoneId === zone.id}
          onSelect={onSelectZone}
          onFloorDoubleClick={onFloorDoubleClick}
        />
      ))}
    </group>
  );
}
