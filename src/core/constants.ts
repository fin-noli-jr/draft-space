import type { AssetCategory } from '@/types/assets';
import type {
  DisplayUnit,
  LotConfig,
  MaterialAssignment,
  Millimeters,
  OpeningKind,
  ProjectSettings,
  WallKind,
} from '@/types/project';

export const SCHEMA_VERSION = 1 as const;

// Architectural vertical defaults (integer mm)
export const DEFAULT_STORY_WALL_HEIGHT: Millimeters = 2800;
export const DEFAULT_PARAPET_HEIGHT: Millimeters = 1050;
export const DEFAULT_RAILING_HEIGHT: Millimeters = 1050;
export const DEFAULT_SLAB_THICKNESS: Millimeters = 200;
export const DEFAULT_EYE_HEIGHT_MM: Millimeters = 1650;
export const MIN_WALL_LENGTH_MM: Millimeters = 100;
export const MIN_OPENING_CORNER_CLEARANCE_MM: Millimeters = 100;

// Sun preview range (24h fractional hours)
export const MIN_SUN_HOUR = 6.0;
export const MAX_SUN_HOUR = 18.5;
export const DEFAULT_SUN_HOUR = 10.5;

// Snapping presets
export const GRID_SNAP_PRESETS: readonly Millimeters[] = [10, 50, 100, 250, 500];
export const ANGLE_SNAP_PRESETS: readonly number[] = [0, 5, 15, 45, 90];
export const MAGNETIC_ANGLE_DETENTS: readonly number[] = [0, 45, 90, 135, 180, 225, 270, 315];

// Standard wall specs by kind
export const WALL_THICKNESS_BY_KIND: Record<WallKind, Millimeters> = {
  exterior: 150,
  interior: 100,
  parapet: 150,
  railing: 60,
};

export const WALL_HEIGHT_BY_KIND: Record<WallKind, Millimeters> = {
  exterior: DEFAULT_STORY_WALL_HEIGHT,
  interior: DEFAULT_STORY_WALL_HEIGHT,
  parapet: DEFAULT_PARAPET_HEIGHT,
  railing: DEFAULT_RAILING_HEIGHT,
};

export const WALL_KIND_LABELS: Record<WallKind, string> = {
  exterior: 'Exterior Wall',
  interior: 'Interior Partition',
  parapet: 'Parapet Wall',
  railing: 'Glass / Metal Railing',
};

// Standard material assignments
export const DEFAULT_MATERIALS = {
  wallPaint: { preset: 'paint', color: '#F6F3EE' } as MaterialAssignment,
  exteriorPlaster: { preset: 'plaster', color: '#EFEAE1' } as MaterialAssignment,
  parapetConcrete: { preset: 'concrete', color: '#DDD9D0' } as MaterialAssignment,
  interiorWhite: { preset: 'paint', color: '#FAF8F4' } as MaterialAssignment,
  oakWood: { preset: 'wood', color: '#C8A37A' } as MaterialAssignment,
  walnutWood: { preset: 'wood', color: '#7D5A40' } as MaterialAssignment,
  woodDeck: { preset: 'wood', color: '#A97C50' } as MaterialAssignment,
  tileLight: { preset: 'tile', color: '#E9E6DF' } as MaterialAssignment,
  tileWarm: { preset: 'tile', color: '#DDD3C4' } as MaterialAssignment,
  tileSlate: { preset: 'tile', color: '#8A8F94' } as MaterialAssignment,
  concreteFloor: { preset: 'concrete', color: '#CBC8C2' } as MaterialAssignment,
  concreteDark: { preset: 'concrete', color: '#7E8082' } as MaterialAssignment,
  metalDark: { preset: 'metal', color: '#2E343B' } as MaterialAssignment,
  metalBrushed: { preset: 'metal', color: '#A6ACB3' } as MaterialAssignment,
  metalWhite: { preset: 'metal', color: '#F1F3F5' } as MaterialAssignment,
  fabricNeutral: { preset: 'fabric', color: '#C7C1B8' } as MaterialAssignment,
  fabricSlate: { preset: 'fabric', color: '#64707D' } as MaterialAssignment,
  fabricSage: { preset: 'fabric', color: '#869A87' } as MaterialAssignment,
  glassClear: { preset: 'glass', color: '#CFE4F2' } as MaterialAssignment,
  glassRailing: { preset: 'glass', color: '#B7D5E8' } as MaterialAssignment,
  grassLawn: { preset: 'grass', color: '#7FA663' } as MaterialAssignment,
  doorWood: { preset: 'wood', color: '#B5895A' } as MaterialAssignment,
  windowFrame: { preset: 'metal', color: '#2B3138' } as MaterialAssignment,
} as const;

export interface OpeningDefaultSpec {
  label: string;
  shortLabel: string;
  isDoor: boolean;
  width: Millimeters;
  height: Millimeters;
  sillHeight: Millimeters;
  frameMaterial: MaterialAssignment;
  panelMaterial: MaterialAssignment;
}

export const OPENING_DEFAULTS: Record<OpeningKind, OpeningDefaultSpec> = {
  'single-door': {
    label: 'Single Door',
    shortLabel: 'Door',
    isDoor: true,
    width: 900,
    height: 2100,
    sillHeight: 0,
    frameMaterial: DEFAULT_MATERIALS.windowFrame,
    panelMaterial: DEFAULT_MATERIALS.doorWood,
  },
  'double-door': {
    label: 'Double Door',
    shortLabel: 'Dbl Door',
    isDoor: true,
    width: 1600,
    height: 2100,
    sillHeight: 0,
    frameMaterial: DEFAULT_MATERIALS.windowFrame,
    panelMaterial: DEFAULT_MATERIALS.doorWood,
  },
  'sliding-door': {
    label: 'Sliding Glass Door',
    shortLabel: 'Sliding',
    isDoor: true,
    width: 1800,
    height: 2150,
    sillHeight: 0,
    frameMaterial: DEFAULT_MATERIALS.windowFrame,
    panelMaterial: DEFAULT_MATERIALS.glassClear,
  },
  archway: {
    label: 'Archway / Pass-Through',
    shortLabel: 'Arch',
    isDoor: true,
    width: 1200,
    height: 2150,
    sillHeight: 0,
    frameMaterial: DEFAULT_MATERIALS.wallPaint,
    panelMaterial: DEFAULT_MATERIALS.wallPaint,
  },
  'casement-window': {
    label: 'Casement Window',
    shortLabel: 'Window',
    isDoor: false,
    width: 1200,
    height: 1200,
    sillHeight: 900,
    frameMaterial: DEFAULT_MATERIALS.windowFrame,
    panelMaterial: DEFAULT_MATERIALS.glassClear,
  },
  'picture-window': {
    label: 'Picture Window',
    shortLabel: 'Picture',
    isDoor: false,
    width: 1800,
    height: 1400,
    sillHeight: 750,
    frameMaterial: DEFAULT_MATERIALS.windowFrame,
    panelMaterial: DEFAULT_MATERIALS.glassClear,
  },
};

export const DEFAULT_LOT: LotConfig = {
  width: 12000,
  depth: 20000,
  setbackFront: 3000,
  setbackSides: 1500,
  setbackRear: 2000,
  groundMaterial: DEFAULT_MATERIALS.grassLawn,
  visible: true,
};

export const DEFAULT_PROJECT_SETTINGS: ProjectSettings = {
  displayUnit: 'm',
  dimensionRef: 'interior-clear',
  gridSnapMm: 100,
  angleSnapDeg: 15,
  northAngleDeg: 0,
  sunHour: DEFAULT_SUN_HOUR,
  lot: { ...DEFAULT_LOT, groundMaterial: { ...DEFAULT_LOT.groundMaterial } },
};

export const DISPLAY_UNIT_LABELS: Record<DisplayUnit, string> = {
  m: 'Meters (m)',
  cm: 'Centimeters (cm)',
  mm: 'Millimeters (mm)',
  'ft-in': 'Feet / Inches (ft-in)',
};

export const ASSET_CATEGORY_META: Record<
  AssetCategory,
  { label: string; shortLabel: string; description: string; order: number }
> = {
  structure: {
    label: 'Structure & Shades',
    shortLabel: 'Structure',
    description: 'Stairs, columns, railings, pergolas, canopies, and roofs',
    order: 1,
  },
  living: {
    label: 'Living Room',
    shortLabel: 'Living',
    description: 'Sofas, sectionals, chairs, tables, TV consoles, and rugs',
    order: 2,
  },
  'kitchen-dining': {
    label: 'Kitchen & Dining',
    shortLabel: 'Kitchen',
    description: 'Dining sets, counters, islands, sinks, stoves, and fridges',
    order: 3,
  },
  bedroom: {
    label: 'Bedroom & Study',
    shortLabel: 'Bedroom',
    description: 'Beds, nightstands, wardrobes, desks, dressers, and shelves',
    order: 4,
  },
  bathroom: {
    label: 'Bathroom',
    shortLabel: 'Bath',
    description: 'Toilets, vanities, showers, bathtubs, and accessories',
    order: 5,
  },
  'rooftop-utility': {
    label: 'Rooftop & Laundry',
    shortLabel: 'Rooftop',
    description: 'BBQ stations, outdoor bars, loungers, washers, and drying racks',
    order: 6,
  },
  'outdoor-site': {
    label: 'Outdoor & Site',
    shortLabel: 'Outdoor',
    description: 'Carport vehicles, fences, trees, planters, and patio pads',
    order: 7,
  },
};

export interface ColorSwatchPalette {
  id: string;
  label: string;
  colors: Array<{ name: string; hex: string }>;
}

export const COLOR_PALETTES: readonly ColorSwatchPalette[] = [
  {
    id: 'walls',
    label: 'Walls & Plaster',
    colors: [
      { name: 'Warm White', hex: '#F6F3EE' },
      { name: 'Pure Gallery', hex: '#FAF8F4' },
      { name: 'Soft Linen', hex: '#EFEAE1' },
      { name: 'Warm Sand', hex: '#E4DACB' },
      { name: 'Pebble Gray', hex: '#D4D2CD' },
      { name: 'Sage Mist', hex: '#CBD3C8' },
      { name: 'Slate Mist', hex: '#B9C4CC' },
      { name: 'Terracotta Blush', hex: '#CFA38E' },
    ],
  },
  {
    id: 'woods',
    label: 'Wood & Decking',
    colors: [
      { name: 'Pale Ash', hex: '#DEC7A4' },
      { name: 'Natural Oak', hex: '#C8A37A' },
      { name: 'Honey Teak', hex: '#B5895A' },
      { name: 'Cedar Deck', hex: '#A97C50' },
      { name: 'Warm Walnut', hex: '#7D5A40' },
      { name: 'Espresso', hex: '#4B3629' },
    ],
  },
  {
    id: 'stone',
    label: 'Tile & Concrete',
    colors: [
      { name: 'Alabaster Tile', hex: '#E9E6DF' },
      { name: 'Travertine', hex: '#DDD3C4' },
      { name: 'Light Concrete', hex: '#CBC8C2' },
      { name: 'Mid Concrete', hex: '#9E9F9E' },
      { name: 'Slate Tile', hex: '#8A8F94' },
      { name: 'Charcoal Stone', hex: '#4C5157' },
    ],
  },
  {
    id: 'fabrics',
    label: 'Fabrics & Accents',
    colors: [
      { name: 'Oatmeal', hex: '#C7C1B8' },
      { name: 'Warm Taupe', hex: '#A79B8E' },
      { name: 'Sage Green', hex: '#869A87' },
      { name: 'Steel Blue', hex: '#64707D' },
      { name: 'Navy', hex: '#344256' },
      { name: 'Rust Clay', hex: '#A85C45' },
    ],
  },
  {
    id: 'metals',
    label: 'Metals & Glass',
    colors: [
      { name: 'Matte Black', hex: '#23282E' },
      { name: 'Graphite', hex: '#2E343B' },
      { name: 'Brushed Steel', hex: '#A6ACB3' },
      { name: 'Off-White Metal', hex: '#F1F3F5' },
      { name: 'Clear Glass', hex: '#CFE4F2' },
      { name: 'Tinted Glass', hex: '#8EB1C7' },
    ],
  },
  {
    id: 'outdoor',
    label: 'Landscape & Roof',
    colors: [
      { name: 'Lawn Grass', hex: '#7FA663' },
      { name: 'Olive Foliage', hex: '#5E7C4B' },
      { name: 'Gravel', hex: '#B9B5AC' },
      { name: 'Asphalt', hex: '#4E5258' },
    ],
  },
];
