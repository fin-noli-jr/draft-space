import {
  DEFAULT_MATERIALS,
  DEFAULT_PARAPET_HEIGHT,
  DEFAULT_PROJECT_SETTINGS,
  DEFAULT_SLAB_THICKNESS,
  DEFAULT_STORY_WALL_HEIGHT,
  SCHEMA_VERSION,
} from '@/core/constants';
import type { Level, ProjectDocument } from '@/types/project';
import { assignRoomMetas, buildNodes, indexById, makeAsset, makeOpening, makeRectZone, makeWall } from './helpers';

export function createModern2StoryRooftopProject(): ProjectDocument {
  /* ------------------------------------------------------------------------ */
  /* Level 0 — Ground Floor (8.0m × 8.0m footprint: X -4000..4000, Z -5000..3000) */
  /* ------------------------------------------------------------------------ */
  const gNodes = buildNodes([
    { id: 'g-nw', x: -4000, z: -5000 },
    { id: 'g-n1', x: -1600, z: -5000 },
    { id: 'g-ne', x: 4000, z: -5000 },
    { id: 'g-p0', x: -4000, z: -2600 },
    { id: 'g-p1', x: -1600, z: -2600 },
    { id: 'g-sw', x: -4000, z: 3000 },
    { id: 'g-se', x: 4000, z: 3000 },
  ]);

  const gWalls = indexById([
    makeWall('gw-n1', 'g-nw', 'g-n1', 'exterior'),
    makeWall('gw-n2', 'g-n1', 'g-ne', 'exterior'),
    makeWall('gw-e', 'g-ne', 'g-se', 'exterior'),
    makeWall('gw-s', 'g-se', 'g-sw', 'exterior'),
    makeWall('gw-w1', 'g-sw', 'g-p0', 'exterior'),
    makeWall('gw-w2', 'g-p0', 'g-nw', 'exterior'),
    // Powder / utility closet behind stairs
    makeWall('gw-pw-s', 'g-p0', 'g-p1', 'interior'),
    makeWall('gw-pw-e', 'g-n1', 'g-p1', 'interior'),
  ]);

  const gOpenings = indexById([
    makeOpening('go-main-door', 'gw-s', 'single-door', 4500, { width: 1000, swingSide: 'right' }),
    makeOpening('go-patio-slide', 'gw-s', 'sliding-door', 1100, { width: 2600 }),
    makeOpening('go-kitchen-win', 'gw-n2', 'picture-window', 2100, { width: 2200, sillHeight: 1050, height: 1100 }),
    makeOpening('go-east-win', 'gw-e', 'picture-window', 3000, { width: 2200 }),
    makeOpening('go-powder-win', 'gw-n1', 'casement-window', 800, { width: 700, height: 600, sillHeight: 1500 }),
    makeOpening('go-powder-door', 'gw-pw-e', 'single-door', 1200, { width: 750, swingSide: 'right' }),
  ]);

  const gZones = indexById([
    makeRectZone('gfz-carport', 'Carport Pad', -4000, 3000, -500, 8400, DEFAULT_MATERIALS.concreteFloor, {
      elevationOffsetMm: -25,
    }),
    makeRectZone('gfz-patio', 'Front Garden Deck', -500, 3000, 4000, 5600, DEFAULT_MATERIALS.woodDeck, {
      elevationOffsetMm: -10,
    }),
    makeRectZone('gfz-kitchen', 'Kitchen Tile Zone', 200, -4925, 3925, -1800, DEFAULT_MATERIALS.tileLight, {
      elevationOffsetMm: 2,
    }),
  ]);

  const gAssets = indexById([
    // Staircase climbing North (-Z) along West wall
    makeAsset('ga-stairs', 'straight-stairs', -3380, -350, {
      width: 1000,
      depth: 3600,
      height: 2800,
      rotationDeg: 0,
      params: { handrail: 'right', openRisers: true },
    }),
    // Powder Room
    makeAsset('ga-toilet', 'toilet', -3400, -4550, { rotationDeg: 0 }),
    makeAsset('ga-vanity', 'sink-vanity', -2800, -3050, { width: 650, depth: 460, rotationDeg: 180 }),
    // Open Living Room
    makeAsset('ga-rug', 'area-rug', 1400, 750, { width: 2800, depth: 1900 }),
    makeAsset('ga-sofa', 'l-sectional-sofa', 1450, 200, { width: 2800, depth: 1700, rotationDeg: 0, params: { chaiseSide: 'right' } }),
    makeAsset('ga-coffee', 'coffee-table', 950, 880, { width: 1200, depth: 650, rotationDeg: 0 }),
    makeAsset('ga-tv', 'tv-console', 1450, 2660, { width: 2000, depth: 420, rotationDeg: 180 }),
    // Dining Area
    makeAsset('ga-dining', 'dining-set', -1100, 400, { width: 2000, depth: 1500, rotationDeg: 90, params: { endChairs: false } }),
    // Kitchen
    makeAsset('ga-k-counter', 'kitchen-counter', 1100, -4600, { width: 1800, depth: 600, rotationDeg: 0 }),
    makeAsset('ga-k-sink', 'kitchen-sink-counter', 2600, -4600, { width: 1200, depth: 600, rotationDeg: 0 }),
    makeAsset('ga-k-stove', 'stove-range', 3580, -3400, { width: 760, depth: 640, rotationDeg: 270 }),
    makeAsset('ga-k-fridge', 'refrigerator', 3520, -2200, { width: 910, depth: 740, rotationDeg: 270 }),
    makeAsset('ga-k-island', 'kitchen-island', 1750, -2650, { width: 2100, depth: 1000, rotationDeg: 0 }),
    // Carport & Site Landscape
    makeAsset('ga-car', 'car-guide', -2250, 5600, { width: 1850, depth: 4600, rotationDeg: 0 }),
    makeAsset('ga-carport-roof', 'semi-roof-canopy', -2250, 5650, { width: 3500, depth: 5400, height: 2600, rotationDeg: 0 }),
    makeAsset('ga-planter-f', 'planter-box', 2100, 5200, { width: 2200, depth: 480 }),
    makeAsset('ga-tree-1', 'tree-stylized', -4800, -7200, { width: 2800, depth: 2800, height: 4800 }),
    makeAsset('ga-tree-2', 'tree-stylized', 4800, 6800, { width: 2600, depth: 2600, height: 4400 }),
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
      nodes: gNodes,
      walls: gWalls,
      openings: gOpenings,
      floorZones: gZones,
      roomMetas: {},
      assets: gAssets,
    },
    [
      { x: -2800, z: -3800, name: 'Powder Room', floorMaterial: DEFAULT_MATERIALS.tileLight },
      { x: 1000, z: 0, name: 'Living · Dining · Kitchen', floorMaterial: DEFAULT_MATERIALS.oakWood },
    ],
  );

  /* ------------------------------------------------------------------------ */
  /* Level 1 — 2nd Floor (Bedrooms + Full Bathroom + Stairwell Cutout)        */
  /* ------------------------------------------------------------------------ */
  const f2Nodes = buildNodes([
    { id: 'f-nw', x: -4000, z: -5000 },
    { id: 'f-n1', x: 200, z: -5000 },
    { id: 'f-ne', x: 4000, z: -5000 },
    { id: 'f-b0', x: -4000, z: -2200 },
    { id: 'f-b1', x: 200, z: -2200 },
    { id: 'f-c1', x: 200, z: -500 },
    { id: 'f-ce', x: 4000, z: -500 },
    { id: 'f-sw', x: -4000, z: 3000 },
    { id: 'f-s1', x: 200, z: 3000 },
    { id: 'f-se', x: 4000, z: 3000 },
  ]);

  const f2Walls = indexById([
    makeWall('fw-n1', 'f-nw', 'f-n1', 'exterior'),
    makeWall('fw-n2', 'f-n1', 'f-ne', 'exterior'),
    makeWall('fw-e1', 'f-ne', 'f-ce', 'exterior'),
    makeWall('fw-e2', 'f-ce', 'f-se', 'exterior'),
    makeWall('fw-s1', 'f-se', 'f-s1', 'exterior'),
    makeWall('fw-s2', 'f-s1', 'f-sw', 'exterior'),
    makeWall('fw-w1', 'f-sw', 'f-b0', 'exterior'),
    makeWall('fw-w2', 'f-b0', 'f-nw', 'exterior'),
    // Interior walls
    makeWall('fw-bath-s', 'f-b0', 'f-b1', 'interior'),
    makeWall('fw-spine-1', 'f-n1', 'f-b1', 'interior'),
    makeWall('fw-spine-2', 'f-b1', 'f-c1', 'interior'),
    makeWall('fw-spine-3', 'f-c1', 'f-s1', 'interior'),
    makeWall('fw-bed-div', 'f-c1', 'f-ce', 'interior'),
  ]);

  const f2Openings = indexById([
    makeOpening('fo-master-win', 'fw-e1', 'picture-window', 1400, { width: 1800 }),
    makeOpening('fo-bed2-win', 'fw-s1', 'casement-window', 1100, { width: 1600 }),
    makeOpening('fo-hall-win', 'fw-s2', 'picture-window', 1600, { width: 1600 }),
    makeOpening('fo-bath-win', 'fw-n1', 'casement-window', 1400, { width: 1200, height: 700, sillHeight: 1450 }),
    makeOpening('fo-bath-door', 'fw-bath-s', 'single-door', 2800, { width: 800, swingSide: 'left' }),
    makeOpening('fo-master-door', 'fw-spine-2', 'single-door', 350, { width: 850, swingSide: 'right' }),
    makeOpening('fo-bed2-door', 'fw-spine-3', 'single-door', 450, { width: 850, swingSide: 'left' }),
  ]);

  const f2Zones = indexById([
    // Stairwell void directly aligned with Ground stairs!
    makeRectZone('ffz-stair-void', 'Stairwell Void', -3900, -2150, -2850, 1500, DEFAULT_MATERIALS.concreteDark, {
      isCutout: true,
    }),
  ]);

  const f2Assets = indexById([
    // Continuation stairs climbing to Open Rooftop Deck
    makeAsset('fa-stairs-up', 'straight-stairs', -3380, -350, {
      width: 1000,
      depth: 3600,
      height: 2800,
      rotationDeg: 0,
      params: { handrail: 'right', openRisers: true },
    }),
    // Master Bedroom (X: 200..4000, Z: -5000..-500)
    makeAsset('fa-m-bed', 'bed', 2150, -3880, { width: 1520, depth: 2030, rotationDeg: 0 }),
    makeAsset('fa-m-nsl', 'nightstand', 1050, -4680, { rotationDeg: 0 }),
    makeAsset('fa-m-nsr', 'nightstand', 3250, -4680, { rotationDeg: 0 }),
    makeAsset('fa-m-wardrobe', 'wardrobe-closet', 2100, -900, { width: 2200, depth: 600, rotationDeg: 180, params: { sliding: true } }),
    makeAsset('fa-m-dresser', 'dresser-mirror', 600, -2600, { width: 1100, depth: 460, rotationDeg: 90 }),
    // Bedroom 2 + Study (X: 200..4000, Z: -500..3000)
    makeAsset('fa-b2-bed', 'bed', 3220, 1300, { width: 1370, depth: 1900, rotationDeg: 270 }),
    makeAsset('fa-b2-desk', 'desk-workstation', 1350, 220, { width: 1400, depth: 1050, rotationDeg: 0 }),
    makeAsset('fa-b2-shelf', 'bookshelf', 600, 2100, { width: 900, depth: 340, rotationDeg: 90 }),
    // Full Bathroom (X: -4000..200, Z: -5000..-2200)
    makeAsset('fa-bath-shower', 'shower-enclosure', -3380, -4380, { width: 1050, depth: 1050, rotationDeg: 0 }),
    makeAsset('fa-bath-tub', 'bathtub', -1800, -4500, { width: 1650, depth: 780, rotationDeg: 0 }),
    makeAsset('fa-bath-vanity', 'sink-vanity', -190, -3550, { width: 1100, depth: 500, rotationDeg: 270 }),
    makeAsset('fa-bath-toilet', 'toilet', -3540, -2800, { rotationDeg: 90 }),
    makeAsset('fa-bath-towel', 'towel-rack', -2400, -2420, { rotationDeg: 180 }),
  ]);

  const floor2Level: Level = assignRoomMetas(
    {
      id: 'level-floor2',
      name: '2nd Floor',
      index: 1,
      kind: 'story',
      elevation: DEFAULT_STORY_WALL_HEIGHT,
      wallHeight: DEFAULT_STORY_WALL_HEIGHT,
      slabThickness: DEFAULT_SLAB_THICKNESS,
      hasCeiling: true,
      nodes: f2Nodes,
      walls: f2Walls,
      openings: f2Openings,
      floorZones: f2Zones,
      roomMetas: {},
      assets: f2Assets,
    },
    [
      { x: -2000, z: -3600, name: 'Family Bathroom', floorMaterial: DEFAULT_MATERIALS.tileLight },
      { x: 2100, z: -2750, name: 'Master Bedroom', floorMaterial: DEFAULT_MATERIALS.oakWood },
      { x: 2100, z: 1250, name: 'Bedroom 2 / Study', floorMaterial: DEFAULT_MATERIALS.oakWood },
      { x: -1600, z: 500, name: 'Stair Hallway', floorMaterial: DEFAULT_MATERIALS.oakWood },
    ],
  );

  /* ------------------------------------------------------------------------ */
  /* Level 2 — Open Rooftop Deck (Pergola Party Zone + BBQ + Laundry Canopy!) */
  /* ------------------------------------------------------------------------ */
  const rNodes = buildNodes([
    { id: 'r-nw', x: -4000, z: -5000 },
    { id: 'r-n1', x: -1600, z: -5000 },
    { id: 'r-ne', x: 4000, z: -5000 },
    { id: 'r-p0', x: -4000, z: -2200 },
    { id: 'r-p1', x: -1600, z: -2200 },
    { id: 'r-sw', x: -4000, z: 3000 },
    { id: 'r-se', x: 4000, z: 3000 },
  ]);

  const rWalls = indexById([
    // Tall privacy walls around the Rooftop Laundry Nook (heightOverride 2450mm!)
    makeWall('rw-ln-n', 'r-nw', 'r-n1', 'exterior', { heightOverride: 2450 }),
    makeWall('rw-ln-w', 'r-p0', 'r-nw', 'exterior', { heightOverride: 2450 }),
    makeWall('rw-ln-e', 'r-n1', 'r-p1', 'interior', { heightOverride: 2450 }),
    // Solid parapet along rear BBQ & West edges
    makeWall('rw-n-bbq', 'r-n1', 'r-ne', 'parapet'),
    makeWall('rw-w-stair', 'r-sw', 'r-p0', 'parapet'),
    // Panoramic glass railings overlooking street (+Z) and East view (+X)
    makeWall('rw-e-rail', 'r-ne', 'r-se', 'railing'),
    makeWall('rw-s-rail', 'r-se', 'r-sw', 'railing'),
  ]);

  const rZones = indexById([
    // Stairwell void aligned with Floor 2 stairs
    makeRectZone('rfz-stair-void', 'Stairwell Void', -3900, -2150, -2850, 1500, DEFAULT_MATERIALS.concreteDark, {
      isCutout: true,
    }),
    // Warm timber party deck under pergola
    makeRectZone('rfz-party-deck', 'Pergola Party Deck', -600, -4500, 3800, 400, DEFAULT_MATERIALS.woodDeck, {
      elevationOffsetMm: 18,
    }),
    // Tiled laundry zone inside canopy nook
    makeRectZone('rfz-laundry', 'Laundry Zone', -3900, -4900, -1650, -2250, DEFAULT_MATERIALS.tileSlate, {
      elevationOffsetMm: 8,
    }),
  ]);

  const rAssets = indexById([
    // Shaded Rooftop Pergola Party Lounge
    makeAsset('ra-pergola', 'rooftop-pergola', 1650, -1950, {
      width: 4400,
      depth: 3600,
      height: 2550,
      rotationDeg: 0,
      params: { louverAngle: 20 },
    }),
    makeAsset('ra-bbq', 'bbq-grill-station', 2200, -4540, { width: 2200, depth: 680, rotationDeg: 0 }),
    makeAsset('ra-bar', 'outdoor-bar-counter', 1200, -3200, { width: 2400, depth: 1100, rotationDeg: 0 }),
    makeAsset('ra-lounge', 'l-sectional-sofa', 1850, -1100, {
      width: 2600,
      depth: 1600,
      rotationDeg: 180,
      params: { chaiseSide: 'left' },
      materials: { primary: DEFAULT_MATERIALS.fabricNeutral, secondary: DEFAULT_MATERIALS.woodDeck, accent: DEFAULT_MATERIALS.fabricSage },
    }),
    makeAsset('ra-coffee', 'coffee-table', 1350, -1650, { width: 1100, depth: 600, rotationDeg: 0 }),
    // Sunny Loungers overlooking street
    makeAsset('ra-lounger-1', 'outdoor-lounger', 800, 1750, { width: 780, depth: 2000, rotationDeg: 180 }),
    makeAsset('ra-lounger-2', 'outdoor-lounger', 2100, 1750, { width: 780, depth: 2000, rotationDeg: 180 }),
    // Semi-Roof Canopy over Rooftop Laundry Area
    makeAsset('ra-laundry-canopy', 'semi-roof-canopy', -2800, -3600, {
      width: 2400,
      depth: 2800,
      height: 2450,
      rotationDeg: 0,
      params: { slopeAngle: 7, showPosts: true },
    }),
    makeAsset('ra-washer', 'washing-machine', -3520, -4560, { width: 640, depth: 640, rotationDeg: 0 }),
    makeAsset('ra-utility-sink', 'utility-sink', -2650, -4580, { width: 680, depth: 560, rotationDeg: 0 }),
    makeAsset('ra-drying-rack', 'clothes-drying-rack', -2800, -3100, { width: 1500, depth: 620, rotationDeg: 0 }),
    // Perimeter greenery planters
    makeAsset('ra-planter-1', 'planter-box', -400, 2600, { width: 1800, depth: 460, rotationDeg: 180 }),
    makeAsset('ra-planter-2', 'planter-box', 3550, 1500, { width: 1600, depth: 460, rotationDeg: 270 }),
    makeAsset('ra-planter-3', 'planter-box', -3600, 2500, { width: 1400, depth: 460, rotationDeg: 90 }),
  ]);

  const rooftopLevel: Level = assignRoomMetas(
    {
      id: 'level-rooftop',
      name: 'Open Rooftop',
      index: 2,
      kind: 'rooftop',
      elevation: DEFAULT_STORY_WALL_HEIGHT * 2,
      wallHeight: DEFAULT_PARAPET_HEIGHT,
      slabThickness: DEFAULT_SLAB_THICKNESS,
      hasCeiling: false,
      nodes: rNodes,
      walls: rWalls,
      openings: {},
      floorZones: rZones,
      roomMetas: {},
      assets: rAssets,
    },
    [
      { x: 0, z: 0, name: 'Open Rooftop Deck', floorMaterial: DEFAULT_MATERIALS.concreteFloor },
    ],
  );

  return {
    schemaVersion: SCHEMA_VERSION,
    id: 'template-modern-2story-rooftop',
    name: '2-Story Modern + Open Rooftop',
    updatedAt: new Date().toISOString(),
    settings: {
      ...DEFAULT_PROJECT_SETTINGS,
      sunHour: 15.0,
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
    levels: [groundLevel, floor2Level, rooftopLevel],
  };
}
