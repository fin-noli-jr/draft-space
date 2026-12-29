import { describe, expect, it } from 'vitest';
import { DEFAULT_MATERIALS } from '@/core/constants';
import {
  clipPolygonBoundsOverlapAreaMm2,
  createRectRoomPatch,
  createWallBetweenPoints,
  detectRooms,
  polygonAreaMm2,
} from '@/core/geometry';
import { createDefaultLevel } from '@/store/useProjectStore';
import type { Level } from '@/types/project';

function applyPatch(level: Level, patch: ReturnType<typeof createRectRoomPatch>): Level {
  return {
    ...level,
    nodes: patch.nodes,
    walls: patch.walls,
    openings: patch.openings ?? level.openings,
  };
}

describe('roomDetection', () => {
  it('detects a single rectangular room excluding exterior wall thickness', () => {
    const base = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-rect');
    const level = applyPatch(
      base,
      createRectRoomPatch(base, { x: 0, z: 0 }, { x: 4000, z: 3000 }, 'exterior', {
        thickness: 150,
      }),
    );

    const rooms = detectRooms(level);
    expect(rooms).toHaveLength(1);
    expect(rooms[0].areaMm2).toBe(3850 * 2850); // 10,972,500 mm²
    expect(rooms[0].cutoutAreaMm2).toBe(0);
    expect(rooms[0].netAreaMm2).toBe(3850 * 2850);
    expect(rooms[0].centroid).toEqual({ x: 2000, z: 1500 });
    expect(rooms[0].bounds).toEqual({
      minX: 75,
      minZ: 75,
      maxX: 3925,
      maxZ: 2925,
      width: 3850,
      depth: 2850,
    });
  });

  it('detects an L-shaped room accurately', () => {
    let level = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-l');
    const pts = [
      { x: 0, z: 0 },
      { x: 6000, z: 0 },
      { x: 6000, z: 3000 },
      { x: 3000, z: 3000 },
      { x: 3000, z: 6000 },
      { x: 0, z: 6000 },
    ];
    for (let i = 0; i < pts.length; i++) {
      level = applyPatch(
        level,
        createWallBetweenPoints(level, pts[i], pts[(i + 1) % pts.length], 'exterior', {
          thickness: 150,
        }),
      );
    }

    const rooms = detectRooms(level);
    expect(rooms).toHaveLength(1);

    // Centerline area = 6000*3000 + 3000*3000 = 27,000,000 mm²
    expect(polygonAreaMm2(rooms[0].centerPolygon)).toBe(27_000_000);
    // Exact inner mitered area:
    // Top wing (75..5925) x (75..2925) = 5850 * 2850 = 16,672,500
    // Bottom wing (75..2925) x (2925..5925) = 2850 * 3000 = 8,550,000
    // Total = 25,222,500 mm²
    expect(rooms[0].areaMm2).toBe(25_222_500);
  });

  it('detects two rooms sharing a 100mm interior partition wall', () => {
    let level = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-two');
    level = applyPatch(
      level,
      createRectRoomPatch(level, { x: 0, z: 0 }, { x: 8000, z: 4000 }, 'exterior', {
        thickness: 150,
      }),
    );
    level = applyPatch(
      level,
      createWallBetweenPoints(level, { x: 4000, z: 0 }, { x: 4000, z: 4000 }, 'interior', {
        thickness: 100,
      }),
    );

    const rooms = detectRooms(level).sort((a, b) => a.centroid.x - b.centroid.x);
    expect(rooms).toHaveLength(2);

    // Each room inner width = 4000 - 75 (exterior half) - 50 (partition half) = 3875
    // Each room inner depth = 4000 - 150 = 3850
    expect(rooms[0].areaMm2).toBe(3875 * 3850);
    expect(rooms[1].areaMm2).toBe(3875 * 3850);
    expect(rooms[0].bounds.maxX).toBe(3950);
    expect(rooms[1].bounds.minX).toBe(4050);
    expect(rooms[0].cycleKey).not.toBe(rooms[1].cycleKey);
  });

  it('ignores dangling 1-degree wall spurs inside and outside a room', () => {
    let level = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-spur');
    level = applyPatch(
      level,
      createRectRoomPatch(level, { x: 0, z: 0 }, { x: 5000, z: 4000 }, 'exterior', {
        thickness: 150,
      }),
    );
    // Exterior spur attached to top-right corner
    level = applyPatch(
      level,
      createWallBetweenPoints(level, { x: 5000, z: 0 }, { x: 7000, z: 0 }, 'exterior', {
        thickness: 150,
      }),
    );
    // Interior spur hanging inside the room
    level = applyPatch(
      level,
      createWallBetweenPoints(level, { x: 2500, z: 0 }, { x: 2500, z: 1500 }, 'interior', {
        thickness: 100,
      }),
    );

    const rooms = detectRooms(level);
    expect(rooms).toHaveLength(1);
    expect(rooms[0].areaMm2).toBe(4850 * 3850);
  });

  it('subtracts stairwell cutout FloorZone area from room netAreaMm2', () => {
    let level = createDefaultLevel(1, 'story', 2800, '2nd Floor', 'lvl-cutout');
    level = applyPatch(
      level,
      createRectRoomPatch(level, { x: 0, z: 0 }, { x: 6000, z: 4000 }, 'exterior', {
        thickness: 150,
      }),
    );
    level.floorZones = {
      'zone-stair': {
        id: 'zone-stair',
        name: 'Stairwell Void',
        points: [
          { x: 1000, z: 1000 },
          { x: 3000, z: 1000 },
          { x: 3000, z: 2200 },
          { x: 1000, z: 2200 },
        ],
        isCutout: true,
        elevationOffsetMm: 0,
        material: DEFAULT_MATERIALS.concreteDark,
      },
      'zone-rug': {
        id: 'zone-rug',
        name: 'Non-cutout Tile Zone',
        points: [
          { x: 3500, z: 1000 },
          { x: 5000, z: 1000 },
          { x: 5000, z: 2500 },
          { x: 3500, z: 2500 },
        ],
        isCutout: false,
        elevationOffsetMm: 0,
        material: DEFAULT_MATERIALS.tileLight,
      },
    };

    const rooms = detectRooms(level);
    expect(rooms).toHaveLength(1);

    const gross = 5850 * 3850;
    const stairVoid = 2000 * 1200; // 2,400,000 mm²
    expect(rooms[0].areaMm2).toBe(gross);
    expect(rooms[0].cutoutAreaMm2).toBe(stairVoid);
    expect(rooms[0].netAreaMm2).toBe(gross - stairVoid);
  });

  it('clips partial overlap between a room polygon and a cutout polygon accurately', () => {
    const room = [
      { x: 0, z: 0 },
      { x: 4000, z: 0 },
      { x: 4000, z: 3000 },
      { x: 0, z: 3000 },
    ];
    const cutout = [
      { x: 3000, z: 1000 },
      { x: 5000, z: 1000 },
      { x: 5000, z: 2000 },
      { x: 3000, z: 2000 },
    ];
    expect(clipPolygonBoundsOverlapAreaMm2(room, cutout)).toBe(1000 * 1000);
  });
});
