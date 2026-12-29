import { describe, expect, it } from 'vitest';
import { DEFAULT_MATERIALS } from '@/core/constants';
import {
  clampOpeningOffset,
  computeWallSpans,
  createWallBetweenPoints,
  findOpeningPositionOnWall,
} from '@/core/geometry';
import { createDefaultLevel } from '@/store/useProjectStore';
import type { Level, WallOpening } from '@/types/project';

function makeOpening(
  id: string,
  offsetMm: number,
  width: number,
  height: number,
  sillHeight: number,
  kind: WallOpening['kind'] = 'single-door',
): WallOpening {
  return {
    id,
    wallId: 'w1',
    kind,
    offsetMm,
    width,
    height,
    sillHeight,
    swingSide: 'left',
    hingeEnd: 'start',
    frameMaterial: DEFAULT_MATERIALS.windowFrame,
    panelMaterial: DEFAULT_MATERIALS.doorWood,
  };
}

describe('wallOpenings', () => {
  it('partitions a wall with a door (sill = 0) into solid left, lintel, and solid right', () => {
    const door = makeOpening('d1', 1000, 900, 2100, 0, 'single-door');
    const { solidSpans, openingIntervals } = computeWallSpans(4000, 2800, [door]);

    expect(openingIntervals).toHaveLength(1);
    expect(openingIntervals[0]).toMatchObject({
      openingId: 'd1',
      startMm: 1000,
      endMm: 1900,
      bottomMm: 0,
      topMm: 2100,
    });

    expect(solidSpans).toEqual([
      { startMm: 0, endMm: 1000, bottomMm: 0, topMm: 2800, role: 'solid' },
      { startMm: 1000, endMm: 1900, bottomMm: 2100, topMm: 2800, role: 'lintel' },
      { startMm: 1900, endMm: 4000, bottomMm: 0, topMm: 2800, role: 'solid' },
    ]);
  });

  it('partitions a wall with a window (sill = 900) into solid, sill, lintel, and solid spans', () => {
    const win = makeOpening('win1', 1400, 1200, 1200, 900, 'casement-window');
    const { solidSpans, openingIntervals } = computeWallSpans(4000, 2800, [win]);

    expect(openingIntervals).toHaveLength(1);
    expect(openingIntervals[0]).toMatchObject({
      startMm: 1400,
      endMm: 2600,
      bottomMm: 900,
      topMm: 2100,
    });

    expect(solidSpans).toEqual([
      { startMm: 0, endMm: 1400, bottomMm: 0, topMm: 2800, role: 'solid' },
      { startMm: 1400, endMm: 2600, bottomMm: 0, topMm: 900, role: 'sill' },
      { startMm: 1400, endMm: 2600, bottomMm: 2100, topMm: 2800, role: 'lintel' },
      { startMm: 2600, endMm: 4000, bottomMm: 0, topMm: 2800, role: 'solid' },
    ]);
  });

  it('partitions multiple unsorted openings with zero overlap and preserves total area', () => {
    const win = makeOpening('win1', 2600, 1000, 1200, 900, 'casement-window');
    const door = makeOpening('d1', 400, 900, 2100, 0, 'single-door');

    const { solidSpans, openingIntervals } = computeWallSpans(4000, 2800, [win, door]);

    expect(openingIntervals.map((o) => o.openingId)).toEqual(['d1', 'win1']);

    const totalWallArea = 4000 * 2800;
    const solidArea = solidSpans.reduce(
      (sum, s) => sum + (s.endMm - s.startMm) * (s.topMm - s.bottomMm),
      0,
    );
    const openingArea = openingIntervals.reduce(
      (sum, o) => sum + (o.endMm - o.startMm) * (o.topMm - o.bottomMm),
      0,
    );

    expect(solidArea + openingArea).toBe(totalWallArea);
  });

  it('clamps opening offsets with minimum corner clearance', () => {
    expect(clampOpeningOffset(4000, 900, -50, 100)).toBe(100);
    expect(clampOpeningOffset(4000, 900, 3500, 100)).toBe(3000);
    expect(clampOpeningOffset(4000, 900, 1500, 100)).toBe(1500);
    // Wall too narrow for full clearance on both sides: centers cleanly
    expect(clampOpeningOffset(1000, 900, 0, 100)).toBe(50);
    expect(clampOpeningOffset(800, 900, 100, 100)).toBe(0);
  });

  it('finds centered opening offset from a 2D point on a wall', () => {
    const base = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-op');
    const patch = createWallBetweenPoints(base, { x: 0, z: 0 }, { x: 4000, z: 0 }, 'exterior');
    const level: Level = { ...base, nodes: patch.nodes, walls: patch.walls };
    const wallId = Object.keys(level.walls)[0];

    expect(findOpeningPositionOnWall(level, wallId, { x: 2000, z: 120 }, 1000)).toBe(1500);
    expect(findOpeningPositionOnWall(level, wallId, { x: 0, z: 0 }, 1000)).toBe(100);
    expect(findOpeningPositionOnWall(level, 'missing', { x: 0, z: 0 }, 900)).toBeNull();
  });
});
