import { describe, expect, it } from 'vitest';
import { DEFAULT_MATERIALS } from '@/core/constants';
import {
  createWallBetweenPoints,
  snapAngleDeg,
  snapAssetToWalls,
  snapPointToGrid,
  snapPointToWallGraph,
  snapScalar,
} from '@/core/geometry';
import { createDefaultLevel } from '@/store/useProjectStore';
import type { Level } from '@/types/project';

function applyPatch(level: Level, patch: ReturnType<typeof createWallBetweenPoints>): Level {
  return {
    ...level,
    nodes: patch.nodes,
    walls: patch.walls,
    openings: patch.openings ?? level.openings,
  };
}

describe('snap helpers', () => {
  it('snaps scalars and points to millimeter grid', () => {
    expect(snapScalar(1240, 100)).toBe(1200);
    expect(snapScalar(1260, 100)).toBe(1300);
    expect(snapScalar(124, 50)).toBe(100);
    expect(snapScalar(126, 50)).toBe(150);
    expect(snapPointToGrid({ x: 342, z: -876 }, 100)).toEqual({ x: 300, z: -900 });
  });

  it('snaps angles with 15° steps and magnetic detents at 45° / 90°', () => {
    expect(snapAngleDeg(42, 15)).toBe(45);
    expect(snapAngleDeg(87, 15)).toBe(90);
    expect(snapAngleDeg(358, 15)).toBe(0);
    expect(snapAngleDeg(19, 15)).toBe(15);
    expect(snapAngleDeg(43, 5)).toBe(45);
    expect(snapAngleDeg(12, 0)).toBe(12);
    expect(snapAngleDeg(92, 0)).toBe(90);
  });

  it('prioritizes node > wall > align > grid when snapping to the wall graph', () => {
    const base = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-snap');
    const level = applyPatch(
      base,
      createWallBetweenPoints(base, { x: 0, z: 0 }, { x: 4000, z: 0 }, 'exterior'),
    );

    const nodeSnap = snapPointToWallGraph(level, { x: 90, z: 60 }, 100);
    expect(nodeSnap.snappedTo).toBe('node');
    expect(nodeSnap.x).toBe(0);
    expect(nodeSnap.z).toBe(0);

    const wallSnap = snapPointToWallGraph(level, { x: 2050, z: 80 }, 100);
    expect(wallSnap.snappedTo).toBe('wall');
    expect(wallSnap.x).toBe(2050);
    expect(wallSnap.z).toBe(0);

    const alignSnap = snapPointToWallGraph(level, { x: 4060, z: 1540 }, 100);
    expect(alignSnap.snappedTo).toBe('align');
    expect(alignSnap.x).toBe(4000);
    expect(alignSnap.guideX).toBe(4000);
    expect(alignSnap.z).toBe(1500);

    const gridSnap = snapPointToWallGraph(level, { x: 1230, z: 1540 }, 100);
    expect(gridSnap.snappedTo).toBe('grid');
    expect(gridSnap.x).toBe(1200);
    expect(gridSnap.z).toBe(1500);
  });

  it('flushes asset back face to wallThickness/2 + depth/2 and aligns rotation parallel to wall', () => {
    const base = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-asset-snap');
    const level = applyPatch(
      base,
      createWallBetweenPoints(base, { x: 0, z: 0 }, { x: 4000, z: 0 }, 'exterior', {
        thickness: 150,
      }),
    );

    // Sofa depth 900mm dropped inside (+z side) near the top wall (z = 0, thickness = 150)
    // Center offset must be 150/2 + 900/2 = 525mm
    const inside = snapAssetToWalls(level, { x: 2000, z: 400 }, 900, 'back-flush', 45);
    expect(inside.x).toBe(2000);
    expect(inside.z).toBe(525);
    expect(inside.rotationDeg).toBe(0);
    expect(inside.snappedWallId).toBeDefined();

    // Dropped on the -z side faces outward (180°)
    const outside = snapAssetToWalls(level, { x: 2000, z: -300 }, 900, 'back-flush', 0);
    expect(outside.z).toBe(-525);
    expect(outside.rotationDeg).toBe(180);

    // Far away -> leaves untouched
    const far = snapAssetToWalls(level, { x: 2000, z: 2000 }, 900, 'back-flush', 30);
    expect(far.x).toBe(2000);
    expect(far.z).toBe(2000);
    expect(far.rotationDeg).toBe(30);
    expect(far.snappedWallId).toBeUndefined();
  });

  it('auto-splits existing wall at T-junction and reassigns hosted openings accurately', () => {
    let level = createDefaultLevel(0, 'story', 0, 'Ground', 'lvl-tj');
    level = applyPatch(
      level,
      createWallBetweenPoints(level, { x: 0, z: 0 }, { x: 6000, z: 0 }, 'exterior', {
        thickness: 150,
      }),
    );
    const mainWallId = Object.keys(level.walls)[0];

    // Place a door on the left half (center 1450) and a window on the right half (center 4600)
    level.openings = {
      'op-left': {
        id: 'op-left',
        wallId: mainWallId,
        kind: 'single-door',
        offsetMm: 1000,
        width: 900,
        height: 2100,
        sillHeight: 0,
        swingSide: 'left',
        hingeEnd: 'start',
        frameMaterial: DEFAULT_MATERIALS.windowFrame,
        panelMaterial: DEFAULT_MATERIALS.doorWood,
      },
      'op-right': {
        id: 'op-right',
        wallId: mainWallId,
        kind: 'casement-window',
        offsetMm: 4000,
        width: 1200,
        height: 1200,
        sillHeight: 900,
        swingSide: 'left',
        hingeEnd: 'start',
        frameMaterial: DEFAULT_MATERIALS.windowFrame,
        panelMaterial: DEFAULT_MATERIALS.glassClear,
      },
    };

    // Draw interior partition meeting the main wall at x = 3000
    level = applyPatch(
      level,
      createWallBetweenPoints(level, { x: 3000, z: 0 }, { x: 3000, z: 3000 }, 'interior', {
        thickness: 100,
      }),
    );

    // 1 main wall split into 2 + 1 partition = 3 walls; 4 total nodes
    expect(Object.keys(level.walls)).toHaveLength(3);
    expect(Object.keys(level.nodes)).toHaveLength(4);

    const leftOpening = level.openings['op-left'];
    const rightOpening = level.openings['op-right'];
    expect(leftOpening.wallId).not.toBe(rightOpening.wallId);
    expect(leftOpening.offsetMm).toBe(1000);
    expect(rightOpening.offsetMm).toBe(1000); // 4000 - 3000 split offset
  });
});
