import type { AssetCategory } from './assets';
import type { OpeningKind, WallKind } from './project';

export type ViewMode = '2d' | 'split' | '3d';

export type ToolMode =
  | 'select'
  | 'draw-wall'
  | 'draw-rect-room'
  | 'place-opening'
  | 'draw-zone'
  | 'place-asset';

export type CameraMode = 'orbit' | 'walkthrough';

export type ViewCutaway = 'cutaway' | 'isolate' | 'full';

export type SidebarTab = 'assets' | 'templates' | 'levels' | 'settings';

export type SelectionKind = 'wall' | 'node' | 'opening' | 'room' | 'zone' | 'asset';

export interface SelectionRef {
  kind: SelectionKind;
  id: string;
  levelId: string;
}

export interface EditorState {
  viewMode: ViewMode;
  toolMode: ToolMode;
  activeLevelId: string;
  selection: SelectionRef | null;
  cameraMode: CameraMode;
  viewCutaway: ViewCutaway;
  ghostFloorBelow: boolean;
  eyeHeightMm: number; // Default 1650 (1.65 m)
  activeWallKind: WallKind;
  activeOpeningKind: OpeningKind;
  activeAssetTypeId: string | null;
  activeAssetCategory: AssetCategory | 'all';
  pendingOpeningSwing: 'left' | 'right';
  pendingOpeningHinge: 'start' | 'end';
  isCutoutZoneMode: boolean;
  showDimensions: boolean;
  showLot: boolean;
  showCeilings: boolean;
  projectModalOpen: boolean;
  sidebarTab: SidebarTab;
  sidebarOpen: boolean;
  inspectorOpen: boolean;
  searchQuery: string;
  sunPreviewHour: number | null;
}
