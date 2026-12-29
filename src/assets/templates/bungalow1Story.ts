import {
  DEFAULT_MATERIALS,
  DEFAULT_PROJECT_SETTINGS,
  DEFAULT_SLAB_THICKNESS,
  DEFAULT_STORY_WALL_HEIGHT,
  SCHEMA_VERSION,
} from '@/core/constants';
import type { Level, ProjectDocument } from '@/types/project';
import { assignRoomMetas, buildNodes, indexById, makeAsset, makeOpening, makeRectZone, makeWall } from './helpers';

export function createBungalow1StoryProject(): ProjectDocument {
  const nodes = buildNodes([
    // Rear exterior wall (Z = -5500)
    { id: 'n-nw', x: -4500, z: -5500 },
    { id: 'n-n1', x: -500, z: -5500 },
    { id: 'n-n2', x: 1500, z: -5500 },
    { id: 'n-ne', x: 4500, z: -5500 },
    // Middle divider (Z = -1500)
    { id: 'n-m0', x: -4500, z: -1500 },
    { id: 'n-m1', x: -500, z: -1500 },
    { id: 'n-m2', x: 1500, z: -1500 },
    { id: 'n-m3', x: 4500, z: -1500 },
    // Front exterior wall (Z = +2500)
    { id: 'n-sw', x: -4500, z: 2500 },
    { id: 'n-se', x: 4500, z: 2500 },
  ]);

  const walls = indexById([
    // Outer envelope
    makeWall('w-north-1', 'n-nw', 'n-n1', 'exterior'),
    makeWall('w-north-2', 'n-n1', 'n-n2', 'exterior'),
    makeWall('w-north-3', 'n-n2', 'n-ne', 'exterior'),
    makeWall('w-east-1', 'n-ne', 'n-m3', 'exterior'),
    makeWall('w-east-2', 'n-m3', 'n-se', 'exterior'),
    makeWall('w-south', 'n-se', 'n-sw', 'exterior'),
    makeWall('w-west-1', 'n-sw', 'n-m0', 'exterior'),
    makeWall('w-west-2', 'n-m0', 'n-nw', 'exterior'),
    // Interior partitions
    makeWall('w-mid-1', 'n-m0', 'n-m1', 'interior'),
    makeWall('w-mid-2', 'n-m1', 'n-m2', 'interior'),
    makeWall('w-mid-3', 'n-m2', 'n-m3', 'interior'),
    makeWall('w-div-bath-l', 'n-n1', 'n-m1', 'interior'),
    makeWall('w-div-bath-r', 'n-n2', 'n-m2', 'interior'),
  ]);

  const openings = indexById([
    // Front entry & living sliding glass door (on w-south from +4500 to -4500)
    makeOpening('o-main-door', 'w-south', 'single-door', 4600, { width: 1000, swingSide: 'right', hingeEnd: 'start' }),
    makeOpening('o-patio-slide', 'w-south', 'sliding-door', 1500, { width: 2200 }),
    makeOpening('o-front-win', 'w-south', 'picture-window', 6400, { width: 1800 }),
    // Windows on rear & side walls
    makeOpening('o-master-win', 'w-north-1', 'casement-window', 1400, { width: 1400 }),
    makeOpening('o-bath-win', 'w-north-2', 'casement-window', 600, { width: 800, height: 600, sillHeight: 1500 }),
    makeOpening('o-bed2-win', 'w-north-3', 'casement-window', 900, { width: 1200 }),
    makeOpening('o-kitchen-win', 'w-east-2', 'casement-window', 1200, { width: 1400 }),
    makeOpening('o-living-win', 'w-west-1', 'casement-window', 1300, { width: 1400 }),
    // Interior bedroom & bathroom doors
    makeOpening('o-master-door', 'w-mid-1', 'single-door', 2800, { width: 850, swingSide: 'left' }),
    makeOpening('o-bath-door', 'w-mid-2', 'single-door', 550, { width: 750, swingSide: 'left' }),
    makeOpening('o-bed2-door', 'w-mid-3', 'single-door', 300, { width: 850, swingSide: 'right' }),
  ]);

  const floorZones = indexById([
    makeRectZone('fz-carport', 'Carport Pad', -4500, 2500, -1000, 8200, DEFAULT_MATERIALS.concreteFloor, {
      elevationOffsetMm: -20,
    }),
    makeRectZone('fz-porch', 'Front Timber Deck', -1000, 2500, 4500, 4900, DEFAULT_MATERIALS.woodDeck, {
      elevationOffsetMm: -10,
    }),
    makeRectZone('fz-kitchen-tile', 'Kitchen Tile Zone', 1600, -1450, 4425, 2425, DEFAULT_MATERIALS.tileLight, {
      elevationOffsetMm: 2,
    }),
  ]);

  const assets = indexById([
    // Master Bedroom (X: -4500..-500, Z: -5500..-1500)
    makeAsset('a-master-bed', 'bed', -2600, -4400, { width: 1520, depth: 2030, rotationDeg: 0 }),
    makeAsset('a-master-ns-l', 'nightstand', -3680, -5180, { rotationDeg: 0 }),
    makeAsset('a-master-ns-r', 'nightstand', -1520, -5180, { rotationDeg: 0 }),
    makeAsset('a-master-wardrobe', 'wardrobe-closet', -4120, -2800, { width: 1800, depth: 600, rotationDeg: 90 }),
    // Bathroom (X: -500..+1500, Z: -5500..-1500)
    makeAsset('a-bath-shower', 'shower-enclosure', 900, -4900, { width: 1000, depth: 1000, rotationDeg: 0 }),
    makeAsset('a-bath-toilet', 'toilet', -100, -5040, { rotationDeg: 0 }),
    makeAsset('a-bath-vanity', 'sink-vanity', 950, -3200, { width: 900, depth: 500, rotationDeg: 270 }),
    // Bedroom 2 (X: +1500..+4500, Z: -5500..-1500)
    makeAsset('a-bed2-bed', 'bed', 3200, -4450, { width: 1370, depth: 1900, rotationDeg: 0 }),
    makeAsset('a-bed2-desk', 'desk-workstation', 2200, -3000, { width: 1200, depth: 1000, rotationDeg: 90 }),
    // Living Room (West half of open front room)
    makeAsset('a-living-rug', 'area-rug', -2350, 750, { width: 2600, depth: 1800 }),
    makeAsset('a-living-sofa', 'sofa', -2350, -900, { width: 2200, depth: 920, rotationDeg: 0 }),
    makeAsset('a-living-coffee', 'coffee-table', -2350, 450, { width: 1200, depth: 650, rotationDeg: 0 }),
    makeAsset('a-living-tv', 'tv-console', -2350, 2120, { width: 1800, depth: 420, rotationDeg: 180 }),
    // Dining & Kitchen (East half of open front room)
    makeAsset('a-dining-set', 'dining-set', 450, 500, { width: 2000, depth: 1500, params: { endChairs: false } }),
    makeAsset('a-kitchen-counter', 'kitchen-counter', 4100, -100, { width: 1800, depth: 600, rotationDeg: 270 }),
    makeAsset('a-kitchen-sink', 'kitchen-sink-counter', 4100, 1400, { width: 1200, depth: 600, rotationDeg: 270 }),
    makeAsset('a-kitchen-stove', 'stove-range', 2950, -1100, { width: 760, depth: 640, rotationDeg: 0 }),
    makeAsset('a-kitchen-fridge', 'refrigerator', 2050, -1050, { width: 910, depth: 740, rotationDeg: 0 }),
    // Carport & Front Yard
    makeAsset('a-carport-suv', 'car-guide', -2750, 5350, { width: 1850, depth: 4600, rotationDeg: 0 }),
    makeAsset('a-carport-canopy', 'semi-roof-canopy', -2750, 5350, { width: 3500, depth: 5600, height: 2600, rotationDeg: 0 }),
    makeAsset('a-porch-lounger', 'outdoor-lounger', 3100, 3800, { width: 780, depth: 2000, rotationDeg: 90 }),
    makeAsset('a-tree-1', 'tree-stylized', -4600, -7600, { width: 2800, depth: 2800, height: 4400 }),
    makeAsset('a-tree-2', 'tree-stylized', 4500, 7200, { width: 2500, depth: 2500, height: 4000 }),
    makeAsset('a-planter-1', 'planter-box', 1200, 4600, { width: 1600, depth: 460 }),
  ]);

  const groundLevel: Level = assignRoomMetas(
    {
      id: 'level-ground',
      name: 'Ground Floor',
      index: 0,
      kind: 'story',
      elevation: 0,
      wallHeight: DEFAULT_STORY_WALL_HEIGHT,
      slabThickness: DEFAULT_SLAB_THICKNESS,
      hasCeiling: true,
      nodes,
      walls,
      openings,
      floorZones,
      roomMetas: {},
      assets,
    },
    [
      { x: -2500, z: -3500, name: 'Master Bedroom', floorMaterial: DEFAULT_MATERIALS.oakWood },
      { x: 500, z: -3500, name: 'Bathroom', floorMaterial: DEFAULT_MATERIALS.tileLight },
      { x: 3000, z: -3500, name: 'Bedroom 2', floorMaterial: DEFAULT_MATERIALS.oakWood },
      { x: 0, z: 500, name: 'Living · Dining · Kitchen', floorMaterial: DEFAULT_MATERIALS.tileWarm },
    ],
  );

  return {
    schemaVersion: SCHEMA_VERSION,
    id: 'template-bungalow-1story',
    name: '1-Story Modern Bungalow',
    updatedAt: new Date().toISOString(),
    settings: {
      ...DEFAULT_PROJECT_SETTINGS,
      sunHour: 10.5,
      lot: {
        width: 12000,
        depth: 20000,
        setbackFront: 3000,
        setbackSides: 1500,
        setbackRear: 2000,
        groundMaterial: { ...DEFAULT_MATERIALS.grassLawn },
        visible: true,
      },
    },
    levels: [groundLevel],
  };
}
