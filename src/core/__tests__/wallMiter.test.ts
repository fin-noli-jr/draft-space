import { describe, expect, it } from 'vitest';
import { DEFAULT_MATERIALS } from '@/core/constants';
import {
  computeWallPolygons,
  createRectRoomPatch,
  createWallBetweenPoints,
  getWallLengthMm,
  resizeWallInteriorClearLength,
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

describe('wallMiter', () => {
  it('computes 3850×2850 interior clear lengths for a 4000×3000 centerline rect with 150mm walls', () => {
    const base = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-0');
    const patch = createRectRoomPatch(
      base,
      { x: 0, z: 0 },
      { x: 4000, z: 3000 },
      'exterior',
      { thickness: 150 },
    );
    const level = applyPatch(base, patch);
    const polygons = computeWallPolygons(level);
    const walls = Object.values(polygons);

    expect(walls).toHaveLength(4);

    const horizontal = walls.filter((w) => w.centerlineLengthMm === 4000);
    const vertical = walls.filter((w) => w.centerlineLengthMm === 3000);

    expect(horizontal).toHaveLength(2);
    expect(vertical).toHaveLength(2);

    for (const w of horizontal) {
      expect(w.interiorClearLengthMm).toBe(3850);
    }
    for (const w of vertical) {
      expect(w.interiorClearLengthMm).toBe(2850);
    }

    // Top wall (0,0 -> 4000,0) inner face is left (+z = 75) and outer face is right (-z = -75)
    const topWall = horizontal.find((w) => w.centerStart.z === 0 && w.centerEnd.z === 0)!;
    expect(topWall.startLeft).toEqual({ x: 75, z: 75 });
    expect(topWall.endLeft).toEqual({ x: 3925, z: 75 });
    expect(topWall.leftClearLengthMm).toBe(3850);
    expect(topWall.rightClearLengthMm).toBe(4150);
  });

  it('resizes a wall interior clear width to 4000mm producing a 4150mm centerline', () => {
    const base = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-0');
    const patch = createRectRoomPatch(
      base,
      { x: 0, z: 0 },
      { x: 4000, z: 3000 },
      'exterior',
      { thickness: 150 },
    );
    const level = applyPatch(base, patch);

    const topWall = Object.values(level.walls).find((w) => {
      const s = level.nodes[w.startNodeId];
      const e = level.nodes[w.endNodeId];
      return s.z === 0 && e.z === 0;
    })!;

    const resizedPatch = resizeWallInteriorClearLength(level, topWall.id, 4000, 'start');
    expect(resizedPatch).not.toBeNull();
    const resizedLevel = applyPatch(level, resizedPatch!);

    expect(getWallLengthMm(resizedLevel, resizedLevel.walls[topWall.id])).toBe(4150);
    expect(resizedLevel.nodes[topWall.startNodeId]).toEqual({
      id: topWall.startNodeId,
      x: 0,
      z: 0,
    });
    expect(resizedLevel.nodes[topWall.endNodeId]).toEqual({
      id: topWall.endNodeId,
      x: 4150,
      z: 0,
    });
  });

  it('clamps miter spikes on acute angles (< 25°)', () => {
    const level = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-acute');
    level.nodes = {
      n0: { id: 'n0', x: 0, z: 0 },
      n1: { id: 'n1', x: 3000, z: 0 },
      // ~10 degree acute corner back from n0
      n2: { id: 'n2', x: 3000, z: 530 },
    };
    level.walls = {
      w1: {
        id: 'w1',
        startNodeId: 'n0',
        endNodeId: 'n1',
        kind: 'exterior',
        thickness: 150,
        leftMaterial: DEFAULT_MATERIALS.interiorWhite,
        rightMaterial: DEFAULT_MATERIALS.exteriorPlaster,
      },
      w2: {
        id: 'w2',
        startNodeId: 'n0',
        endNodeId: 'n2',
        kind: 'exterior',
        thickness: 150,
        leftMaterial: DEFAULT_MATERIALS.interiorWhite,
        rightMaterial: DEFAULT_MATERIALS.exteriorPlaster,
      },
    };

    const polys = computeWallPolygons(level);
    const maxBevel = 75 / Math.sin(((25 * Math.PI) / 180) * 0.5);
    const distLeft = Math.hypot(polys.w1.startLeft.x, polys.w1.startLeft.z);
    const distRight = Math.hypot(polys.w2.startRight.x, polys.w2.startRight.z);

    expect(Number.isFinite(distLeft)).toBe(true);
    expect(Number.isFinite(distRight)).toBe(true);
    expect(distLeft).toBeLessThanOrEqual(maxBevel + 2);
    expect(distRight).toBeLessThanOrEqual(maxBevel + 2);
  });

  it('computes clean miter joints when a partition wall meets an exterior wall at a T-junction', () => {
    let level = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-t');
    level = applyPatch(
      level,
      createRectRoomPatch(level, { x: 0, z: 0 }, { x: 6000, z: 4000 }, 'exterior', {
        thickness: 150,
      }),
    );
    level = applyPatch(
      level,
      createWallBetweenPoints(level, { x: 3000, z: 0 }, { x: 3000, z: 4000 }, 'interior', {
        thickness: 100,
      }),
    );

    const polys = computeWallPolygons(level);
    const partition = Object.values(level.walls).find((w) => w.kind === 'interior')!;
    expect(polys[partition.id].interiorClearLengthMm).toBe(3850);
  });
});
