import {
  DEFAULT_MATERIALS,
  DEFAULT_PROJECT_SETTINGS,
  DEFAULT_SLAB_THICKNESS,
  DEFAULT_STORY_WALL_HEIGHT,
  SCHEMA_VERSION,
} from '@/core/constants';
import type { ProjectDocument } from '@/types/project';

export function createBlankLotProject(): ProjectDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: 'template-blank-lot',
    name: 'Untitled House Plan',
    updatedAt: new Date().toISOString(),
    settings: {
      ...DEFAULT_PROJECT_SETTINGS,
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
    levels: [
      {
        id: 'level-ground',
        name: 'Ground Floor',
        index: 0,
        kind: 'story',
        elevation: 0,
        wallHeight: DEFAULT_STORY_WALL_HEIGHT,
        slabThickness: DEFAULT_SLAB_THICKNESS,
        hasCeiling: true,
        nodes: {},
        walls: {},
        openings: {},
        floorZones: {},
        roomMetas: {},
        assets: {},
      },
    ],
  };
}
