import { create } from 'zustand';
import { DEFAULT_EYE_HEIGHT_MM } from '@/core/constants';
import type {
  AssetCategory,
  CameraMode,
  EditorState,
  OpeningKind,
  SelectionRef,
  SidebarTab,
  ToolMode,
  ViewCutaway,
  ViewMode,
  WallKind,
} from '@/types';

export interface EditorStoreActions {
  setViewMode: (mode: ViewMode) => void;
  setToolMode: (tool: ToolMode) => void;
  setActiveLevelId: (levelId: string) => void;
  setSelection: (selection: SelectionRef | null) => void;
  clearSelection: () => void;
  setCameraMode: (mode: CameraMode) => void;
  setViewCutaway: (cutaway: ViewCutaway) => void;
  setGhostFloorBelow: (enabled: boolean) => void;
  setEyeHeightMm: (mm: number) => void;
  setActiveWallKind: (kind: WallKind) => void;
  setActiveOpeningKind: (kind: OpeningKind) => void;
  setActiveAssetTypeId: (assetTypeId: string | null) => void;
  setActiveAssetCategory: (category: AssetCategory | 'all') => void;
  togglePendingOpeningSwing: () => void;
  togglePendingOpeningHinge: () => void;
  setCutoutZoneMode: (isCutout: boolean) => void;
  setShowDimensions: (show: boolean) => void;
  setShowLot: (show: boolean) => void;
  setShowCeilings: (show: boolean) => void;
  setProjectModalOpen: (open: boolean) => void;
  setSidebarTab: (tab: SidebarTab) => void;
  setSidebarOpen: (open: boolean) => void;
  setInspectorOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSunPreviewHour: (hour: number | null) => void;
  startPlacingAsset: (assetTypeId: string) => void;
  startPlacingOpening: (kind: OpeningKind) => void;
  resetTool: () => void;
}

export type EditorStoreState = EditorState & EditorStoreActions;

const INITIAL_EDITOR_STATE: EditorState = {
  viewMode: 'split',
  toolMode: 'select',
  activeLevelId: 'level-ground',
  selection: null,
  cameraMode: 'orbit',
  viewCutaway: 'cutaway',
  ghostFloorBelow: true,
  eyeHeightMm: DEFAULT_EYE_HEIGHT_MM,
  activeWallKind: 'exterior',
  activeOpeningKind: 'single-door',
  activeAssetTypeId: null,
  activeAssetCategory: 'all',
  pendingOpeningSwing: 'left',
  pendingOpeningHinge: 'start',
  isCutoutZoneMode: false,
  showDimensions: true,
  showLot: true,
  showCeilings: true,
  projectModalOpen: false,
  sidebarTab: 'assets',
  sidebarOpen: true,
  inspectorOpen: true,
  searchQuery: '',
  sunPreviewHour: null,
};

export const useEditorStore = create<EditorStoreState>()((set) => ({
  ...INITIAL_EDITOR_STATE,

  setViewMode: (viewMode) => set({ viewMode }),
  setToolMode: (toolMode) =>
    set((state) => ({
      toolMode,
      ...(toolMode !== 'place-asset' ? { activeAssetTypeId: state.activeAssetTypeId } : {}),
    })),
  setActiveLevelId: (activeLevelId) => set({ activeLevelId, selection: null }),
  setSelection: (selection) => set({ selection }),
  clearSelection: () => set({ selection: null }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  setViewCutaway: (viewCutaway) => set({ viewCutaway }),
  setGhostFloorBelow: (ghostFloorBelow) => set({ ghostFloorBelow }),
  setEyeHeightMm: (eyeHeightMm) =>
    set({ eyeHeightMm: Math.max(800, Math.min(2400, Math.round(eyeHeightMm))) }),
  setActiveWallKind: (activeWallKind) => set({ activeWallKind }),
  setActiveOpeningKind: (activeOpeningKind) => set({ activeOpeningKind }),
  setActiveAssetTypeId: (activeAssetTypeId) => set({ activeAssetTypeId }),
  setActiveAssetCategory: (activeAssetCategory) => set({ activeAssetCategory }),
  togglePendingOpeningSwing: () =>
    set((state) => ({
      pendingOpeningSwing: state.pendingOpeningSwing === 'left' ? 'right' : 'left',
    })),
  togglePendingOpeningHinge: () =>
    set((state) => ({
      pendingOpeningHinge: state.pendingOpeningHinge === 'start' ? 'end' : 'start',
    })),
  setCutoutZoneMode: (isCutoutZoneMode) => set({ isCutoutZoneMode }),
  setShowDimensions: (showDimensions) => set({ showDimensions }),
  setShowLot: (showLot) => set({ showLot }),
  setShowCeilings: (showCeilings) => set({ showCeilings }),
  setProjectModalOpen: (projectModalOpen) => set({ projectModalOpen }),
  setSidebarTab: (sidebarTab) => set({ sidebarTab, sidebarOpen: true }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSunPreviewHour: (sunPreviewHour) => set({ sunPreviewHour }),

  startPlacingAsset: (assetTypeId) =>
    set({
      activeAssetTypeId: assetTypeId,
      toolMode: 'place-asset',
      selection: null,
    }),

  startPlacingOpening: (kind) =>
    set({
      activeOpeningKind: kind,
      toolMode: 'place-opening',
      selection: null,
    }),

  resetTool: () =>
    set({
      toolMode: 'select',
      activeAssetTypeId: null,
      isCutoutZoneMode: false,
    }),
}));
