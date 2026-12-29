export type Millimeters = number; // Always Math.round() integer mm (1000 mm = 1.00 m)

export type DisplayUnit = 'm' | 'cm' | 'mm' | 'ft-in';

export type DimensionReference = 'interior-clear' | 'centerline';

export type MaterialPresetType =
  | 'paint'
  | 'plaster'
  | 'wood'
  | 'tile'
  | 'concrete'
  | 'metal'
  | 'fabric'
  | 'glass'
  | 'grass';

export interface MaterialAssignment {
  preset: MaterialPresetType;
  color: string; // Hex e.g. "#F5F2EB"
  scale?: number; // Optional tile/plank repeat scale multiplier (default 1)
}

export interface Point2D {
  x: Millimeters;
  z: Millimeters;
}

export interface LotConfig {
  width: Millimeters; // e.g. 12000 (12.0 m)
  depth: Millimeters; // e.g. 20000 (20.0 m)
  setbackFront: Millimeters; // e.g. 3000
  setbackSides: Millimeters; // e.g. 1500
  setbackRear: Millimeters; // e.g. 2000
  groundMaterial: MaterialAssignment; // Default grass
  visible: boolean;
}

export interface ProjectSettings {
  displayUnit: DisplayUnit; // Default: 'm'
  dimensionRef: DimensionReference; // Default: 'interior-clear'
  gridSnapMm: Millimeters; // Default: 100 (0.10 m); options: 10, 50, 100, 250, 500
  angleSnapDeg: number; // Default: 15 (with 45° / 90° magnetic detents)
  northAngleDeg: number; // 0° = -Z (top of 2D blueprint)
  sunHour: number; // 6.0 to 18.5 (default 10.5 = 10:30 AM)
  lot: LotConfig;
}

export interface ProjectDocument {
  schemaVersion: 1;
  id: string;
  name: string;
  updatedAt: string;
  settings: ProjectSettings;
  levels: Level[];
}

export type LevelKind = 'story' | 'rooftop';

export interface Level {
  id: string;
  name: string; // "Ground Floor", "2nd Floor", "Open Rooftop"
  index: number; // 0, 1, 2...
  kind: LevelKind; // 'rooftop' defaults to open sky + parapet walls
  elevation: Millimeters; // Base floor slab top Y in mm (e.g. 0, 2800, 5600)
  wallHeight: Millimeters; // Default 2800 for 'story'; parapet default 1050 for 'rooftop'
  slabThickness: Millimeters; // Default 200 mm
  hasCeiling: boolean; // true for 'story', false for 'rooftop'
  nodes: Record<string, WallNode>;
  walls: Record<string, WallSegment>;
  openings: Record<string, WallOpening>;
  floorZones: Record<string, FloorZone>; // Patios, open-plan material zones, & stairwell cutouts
  roomMetas: Record<string, RoomMeta>; // Keyed by canonical sorted node-cycle signature
  assets: Record<string, PlacedAsset>;
}

export interface WallNode {
  id: string;
  x: Millimeters;
  z: Millimeters;
}

export type WallKind = 'exterior' | 'interior' | 'parapet' | 'railing';

export interface WallSegment {
  id: string;
  startNodeId: string;
  endNodeId: string;
  kind: WallKind;
  thickness: Millimeters; // Default: 150 exterior/parapet, 100 interior, 60 railing
  heightOverride?: Millimeters; // Allows full-height laundry room walls on a rooftop level
  leftMaterial: MaterialAssignment;
  rightMaterial: MaterialAssignment;
}

export type OpeningKind =
  | 'single-door'
  | 'double-door'
  | 'sliding-door'
  | 'archway'
  | 'casement-window'
  | 'picture-window';

export interface WallOpening {
  id: string;
  wallId: string;
  kind: OpeningKind;
  offsetMm: Millimeters; // Distance from wall startNode along centerline
  width: Millimeters; // e.g. 900 door, 1800 sliding door, 1200 window
  height: Millimeters; // e.g. 2100 door, 1200 window
  sillHeight: Millimeters; // 0 for doors, e.g. 900 for windows
  swingSide: 'left' | 'right';
  hingeEnd: 'start' | 'end';
  frameMaterial: MaterialAssignment;
  panelMaterial: MaterialAssignment;
}

export interface FloorZone {
  id: string;
  name: string; // e.g. "Carport Pad", "Stairwell Void", "Kitchen Tile Zone"
  points: Point2D[];
  isCutout: boolean; // true cuts an opening through upper-floor/rooftop slab for stairs
  elevationOffsetMm: Millimeters; // e.g. -50 mm for sunken shower/carport or +150 mm deck platform
  material: MaterialAssignment;
}

export interface RoomMeta {
  cycleKey: string;
  name: string; // e.g. "Living Room", "Master Bedroom"
  floorMaterial: MaterialAssignment;
  showAreaLabel: boolean;
}

export type AssetParamValue = number | boolean | string;

export interface PlacedAsset {
  id: string;
  assetTypeId: string; // References AssetDefinition.id in registry
  name?: string;
  x: Millimeters;
  z: Millimeters;
  elevationMm: Millimeters; // Relative to level floor (0 for floor items, >0 for canopies/wall units)
  rotationDeg: number; // Y-axis rotation in degrees
  width: Millimeters;
  depth: Millimeters;
  height: Millimeters;
  params?: Record<string, AssetParamValue>; // e.g. { turnDirection: 'right', louverAngle: 30 }
  materials: Record<string, MaterialAssignment>; // Keyed by slot id ('primary', 'secondary', 'accent')
  locked?: boolean;
}

export interface LevelGraphPatch {
  nodes: Record<string, WallNode>;
  walls: Record<string, WallSegment>;
  openings?: Record<string, WallOpening>;
  floorZones?: Record<string, FloorZone>;
  roomMetas?: Record<string, RoomMeta>;
}
