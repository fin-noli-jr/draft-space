import type { ComponentType } from 'react';
import type { AssetParamValue, MaterialAssignment, MaterialPresetType, Millimeters } from './project';

export type AssetCategory =
  | 'structure'
  | 'living'
  | 'kitchen-dining'
  | 'bedroom'
  | 'bathroom'
  | 'rooftop-utility'
  | 'outdoor-site';

export interface MaterialSlotDef {
  id: string; // e.g. 'primary', 'secondary', 'accent'
  label: string;
  allowedPresets?: MaterialPresetType[];
  default: MaterialAssignment;
}

export interface AssetPreset {
  id: string;
  name: string;
  width: Millimeters;
  depth: Millimeters;
  height: Millimeters;
  elevationMm?: Millimeters;
  params?: Record<string, AssetParamValue>;
  materials?: Record<string, MaterialAssignment>;
}

export interface AssetNumberParamDef {
  id: string;
  label: string;
  type: 'number';
  default: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}

export interface AssetBooleanParamDef {
  id: string;
  label: string;
  type: 'boolean';
  default: boolean;
}

export interface AssetSelectOption {
  value: string;
  label: string;
}

export interface AssetSelectParamDef {
  id: string;
  label: string;
  type: 'select';
  default: string;
  options: AssetSelectOption[];
}

export type AssetParamDef =
  | AssetNumberParamDef
  | AssetBooleanParamDef
  | AssetSelectParamDef;

export interface AssetRender3DProps {
  width: Millimeters;
  depth: Millimeters;
  height: Millimeters;
  materials: Record<string, MaterialAssignment>;
  params?: Record<string, AssetParamValue>;
  selected?: boolean;
}

export interface AssetRender2DProps {
  width: Millimeters;
  depth: Millimeters;
  materials: Record<string, MaterialAssignment>;
  params?: Record<string, AssetParamValue>;
  selected?: boolean;
}

export interface AssetDefinition {
  id: string;
  name: string;
  category: AssetCategory;
  description?: string;
  tags?: string[];
  defaultWidth: Millimeters;
  defaultDepth: Millimeters;
  defaultHeight: Millimeters;
  minWidth: Millimeters;
  maxWidth: Millimeters;
  minDepth: Millimeters;
  maxDepth: Millimeters;
  minHeight: Millimeters;
  maxHeight: Millimeters;
  defaultElevationMm: Millimeters;
  wallSnap?: 'back-flush' | 'center' | 'none';
  materialSlots: MaterialSlotDef[];
  defaultMaterials: Record<string, MaterialAssignment>;
  presets: AssetPreset[];
  params: AssetParamDef[];
  render3D: ComponentType<AssetRender3DProps>;
  render2D: ComponentType<AssetRender2DProps>;
}
