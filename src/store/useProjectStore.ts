import { create, useStore } from 'zustand';
import { temporal } from 'zundo';
import {
  DEFAULT_MATERIALS,
  DEFAULT_PARAPET_HEIGHT,
  DEFAULT_PROJECT_SETTINGS,
  DEFAULT_SLAB_THICKNESS,
  DEFAULT_STORY_WALL_HEIGHT,
  SCHEMA_VERSION,
} from '@/core/constants';
import { roundMm } from '@/core/units';
import type {
  FloorZone,
  Level,
  LevelGraphPatch,
  LevelKind,
  LotConfig,
  Millimeters,
  PlacedAsset,
  ProjectDocument,
  ProjectSettings,
  RoomMeta,
  SelectionRef,
  WallNode,
  WallOpening,
  WallSegment,
} from '@/types';

export function createEntityId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function cloneMaterial<T extends { preset: string; color: string; scale?: number }>(m: T): T {
  return m.scale !== undefined ? { ...m } : { preset: m.preset, color: m.color } as T;
}

export function createDefaultLevel(
  index: number,
  kind: LevelKind,
  elevation: Millimeters,
  name?: string,
  id?: string,
): Level {
  const defaultName =
    name ??
    (kind === 'rooftop'
      ? 'Open Rooftop'
      : index === 0
        ? 'Ground Floor'
        : `Floor ${index + 1}`);

  return {
    id: id ?? createEntityId('level'),
    name: defaultName,
    index,
    kind,
    elevation: roundMm(elevation),
    wallHeight: kind === 'rooftop' ? DEFAULT_PARAPET_HEIGHT : DEFAULT_STORY_WALL_HEIGHT,
    slabThickness: DEFAULT_SLAB_THICKNESS,
    hasCeiling: kind === 'story',
    nodes: {},
    walls: {},
    openings: {},
    floorZones: {},
    roomMetas: {},
    assets: {},
  };
}

/**
 * Re-indexes levels sequentially (0..n-1) and recomputes each level's floor elevation
 * from the cumulative height of levels below it.
 * Story levels advance by `level.wallHeight + level.slabThickness` (except rooftop, which
 * does not push anything above unless another level sits on top of it).
 */
export function recalculateLevelElevations(levels: Level[]): Level[] {
  let cursorElevation = 0;
  return levels.map((level, index) => {
    const nextElevation = roundMm(cursorElevation);
    const storySpan =
      level.kind === 'story'
        ? roundMm(level.wallHeight)
        : Math.max(roundMm(level.wallHeight), DEFAULT_STORY_WALL_HEIGHT);
    cursorElevation += storySpan;

    if (level.index === index && level.elevation === nextElevation) {
      return level;
    }
    return {
      ...level,
      index,
      elevation: nextElevation,
    };
  });
}

export function createEmptyProject(name = 'Untitled House Plan'): ProjectDocument {
  const settings: ProjectSettings = {
    ...DEFAULT_PROJECT_SETTINGS,
    lot: {
      ...DEFAULT_PROJECT_SETTINGS.lot,
      groundMaterial: cloneMaterial(DEFAULT_PROJECT_SETTINGS.lot.groundMaterial),
    },
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    id: createEntityId('proj'),
    name,
    updatedAt: new Date().toISOString(),
    settings,
    levels: [createDefaultLevel(0, 'story', 0, 'Ground Floor', 'level-ground')],
  };
}

function normalizeNode(node: WallNode): WallNode {
  return { ...node, x: roundMm(node.x), z: roundMm(node.z) };
}

function normalizeWall(wall: WallSegment): WallSegment {
  return {
    ...wall,
    thickness: Math.max(10, roundMm(wall.thickness)),
    ...(wall.heightOverride !== undefined
      ? { heightOverride: Math.max(100, roundMm(wall.heightOverride)) }
      : {}),
  };
}

function normalizeOpening(opening: WallOpening): WallOpening {
  return {
    ...opening,
    offsetMm: Math.max(0, roundMm(opening.offsetMm)),
    width: Math.max(100, roundMm(opening.width)),
    height: Math.max(100, roundMm(opening.height)),
    sillHeight: Math.max(0, roundMm(opening.sillHeight)),
  };
}

function normalizeZone(zone: FloorZone): FloorZone {
  return {
    ...zone,
    elevationOffsetMm: roundMm(zone.elevationOffsetMm),
    points: zone.points.map((pt) => ({ x: roundMm(pt.x), z: roundMm(pt.z) })),
  };
}

function normalizeAsset(asset: PlacedAsset): PlacedAsset {
  return {
    ...asset,
    x: roundMm(asset.x),
    z: roundMm(asset.z),
    elevationMm: roundMm(asset.elevationMm),
    width: Math.max(50, roundMm(asset.width)),
    depth: Math.max(50, roundMm(asset.depth)),
    height: Math.max(10, roundMm(asset.height)),
    rotationDeg: ((asset.rotationDeg % 360) + 360) % 360,
  };
}

function updateLevelById(
  doc: ProjectDocument,
  levelId: string,
  updater: (level: Level) => Level | null,
): ProjectDocument {
  const idx = doc.levels.findIndex((l) => l.id === levelId);
  if (idx === -1) return doc;
  const current = doc.levels[idx];
  const updated = updater(current);
  if (!updated || updated === current) return doc;

  const levels = doc.levels.slice();
  levels[idx] = updated;
  return {
    ...doc,
    updatedAt: new Date().toISOString(),
    levels,
  };
}

function pruneOrphanedNodes(
  nodes: Record<string, WallNode>,
  walls: Record<string, WallSegment>,
): Record<string, WallNode> {
  const referenced = new Set<string>();
  for (const wall of Object.values(walls)) {
    referenced.add(wall.startNodeId);
    referenced.add(wall.endNodeId);
  }
  const nextNodes: Record<string, WallNode> = {};
  for (const [id, node] of Object.entries(nodes)) {
    if (referenced.has(id)) {
      nextNodes[id] = node;
    }
  }
  return nextNodes;
}

export interface ProjectStoreState {
  document: ProjectDocument;

  // Document & Settings
  loadDocument: (doc: ProjectDocument) => void;
  updateProjectName: (name: string) => void;
  updateSettings: (partial: Partial<Omit<ProjectSettings, 'lot'>>) => void;
  updateLot: (partial: Partial<LotConfig>) => void;

  // Levels
  addLevel: (kind: LevelKind, name?: string) => string;
  duplicateLevel: (levelId: string, newName?: string) => string | null;
  updateLevel: (
    levelId: string,
    partial: Partial<Pick<Level, 'name' | 'kind' | 'wallHeight' | 'slabThickness' | 'hasCeiling'>>,
  ) => void;
  deleteLevel: (levelId: string) => boolean;
  reorderLevels: (orderedIds: string[]) => void;

  // Nodes & Walls
  addWallNode: (levelId: string, node: WallNode) => void;
  moveNode: (levelId: string, nodeId: string, x: Millimeters, z: Millimeters) => void;
  moveNodes: (levelId: string, updates: Array<{ id: string; x: Millimeters; z: Millimeters }>) => void;
  upsertWall: (levelId: string, wall: WallSegment) => void;
  updateWall: (levelId: string, wallId: string, partial: Partial<Omit<WallSegment, 'id'>>) => void;
  deleteWall: (levelId: string, wallId: string) => void;

  // Openings
  addOpening: (levelId: string, opening: WallOpening) => void;
  updateOpening: (
    levelId: string,
    openingId: string,
    partial: Partial<Omit<WallOpening, 'id'>>,
  ) => void;
  deleteOpening: (levelId: string, openingId: string) => void;

  // Floor Zones & Room Metadata
  addFloorZone: (levelId: string, zone: FloorZone) => void;
  updateFloorZone: (
    levelId: string,
    zoneId: string,
    partial: Partial<Omit<FloorZone, 'id'>>,
  ) => void;
  deleteFloorZone: (levelId: string, zoneId: string) => void;
  setRoomMeta: (levelId: string, cycleKey: string, meta: Partial<RoomMeta>) => void;

  // Assets
  addAsset: (levelId: string, asset: PlacedAsset) => void;
  updateAsset: (
    levelId: string,
    assetId: string,
    partial: Partial<Omit<PlacedAsset, 'id'>>,
  ) => void;
  duplicateAsset: (levelId: string, assetId: string) => string | null;
  deleteAsset: (levelId: string, assetId: string) => void;

  // Atomic level graph replacement (for T-junction splits, rect rooms, node merges)
  replaceLevelGraph: (levelId: string, patch: LevelGraphPatch) => void;

  // Selection convenience
  deleteSelection: (selection: SelectionRef) => void;
}

export const useProjectStore = create<ProjectStoreState>()(
  temporal(
    (set, get) => ({
      document: createEmptyProject(),

      loadDocument: (doc) => {
        set({
          document: {
            ...doc,
            levels: recalculateLevelElevations(doc.levels),
          },
        });
      },

      updateProjectName: (name) => {
        set((state) => {
          if (state.document.name === name) return state;
          return {
            document: {
              ...state.document,
              name,
              updatedAt: new Date().toISOString(),
            },
          };
        });
      },

      updateSettings: (partial) => {
        set((state) => {
          const nextSettings: ProjectSettings = {
            ...state.document.settings,
            ...partial,
            ...(partial.gridSnapMm !== undefined
              ? { gridSnapMm: Math.max(1, roundMm(partial.gridSnapMm)) }
              : {}),
          };
          return {
            document: {
              ...state.document,
              updatedAt: new Date().toISOString(),
              settings: nextSettings,
            },
          };
        });
      },

      updateLot: (partial) => {
        set((state) => {
          const currentLot = state.document.settings.lot;
          const nextLot: LotConfig = {
            ...currentLot,
            ...partial,
            width: partial.width !== undefined ? Math.max(1000, roundMm(partial.width)) : currentLot.width,
            depth: partial.depth !== undefined ? Math.max(1000, roundMm(partial.depth)) : currentLot.depth,
            setbackFront:
              partial.setbackFront !== undefined
                ? Math.max(0, roundMm(partial.setbackFront))
                : currentLot.setbackFront,
            setbackSides:
              partial.setbackSides !== undefined
                ? Math.max(0, roundMm(partial.setbackSides))
                : currentLot.setbackSides,
            setbackRear:
              partial.setbackRear !== undefined
                ? Math.max(0, roundMm(partial.setbackRear))
                : currentLot.setbackRear,
          };
          return {
            document: {
              ...state.document,
              updatedAt: new Date().toISOString(),
              settings: {
                ...state.document.settings,
                lot: nextLot,
              },
            },
          };
        });
      },

      addLevel: (kind, name) => {
        const newId = createEntityId('level');
        set((state) => {
          const levels = state.document.levels;
          const topLevel = levels[levels.length - 1];
          const nextElevation = topLevel
            ? topLevel.elevation +
              (topLevel.kind === 'story' ? topLevel.wallHeight : DEFAULT_STORY_WALL_HEIGHT)
            : 0;
          const created = createDefaultLevel(levels.length, kind, nextElevation, name, newId);
          return {
            document: {
              ...state.document,
              updatedAt: new Date().toISOString(),
              levels: recalculateLevelElevations([...levels, created]),
            },
          };
        });
        return newId;
      },

      duplicateLevel: (levelId, newName) => {
        const source = get().document.levels.find((l) => l.id === levelId);
        if (!source) return null;

        const newLevelId = createEntityId('level');
        const nodeMap = new Map<string, string>();
        const wallMap = new Map<string, string>();

        const nodes: Record<string, WallNode> = {};
        for (const [oldId, node] of Object.entries(source.nodes)) {
          const id = createEntityId('node');
          nodeMap.set(oldId, id);
          nodes[id] = { ...node, id };
        }

        const walls: Record<string, WallSegment> = {};
        for (const [oldId, wall] of Object.entries(source.walls)) {
          const startNodeId = nodeMap.get(wall.startNodeId);
          const endNodeId = nodeMap.get(wall.endNodeId);
          if (!startNodeId || !endNodeId) continue;
          const id = createEntityId('wall');
          wallMap.set(oldId, id);
          walls[id] = {
            ...wall,
            id,
            startNodeId,
            endNodeId,
            leftMaterial: cloneMaterial(wall.leftMaterial),
            rightMaterial: cloneMaterial(wall.rightMaterial),
          };
        }

        const openings: Record<string, WallOpening> = {};
        for (const opening of Object.values(source.openings)) {
          const wallId = wallMap.get(opening.wallId);
          if (!wallId) continue;
          const id = createEntityId('opn');
          openings[id] = {
            ...opening,
            id,
            wallId,
            frameMaterial: cloneMaterial(opening.frameMaterial),
            panelMaterial: cloneMaterial(opening.panelMaterial),
          };
        }

        const floorZones: Record<string, FloorZone> = {};
        for (const zone of Object.values(source.floorZones)) {
          const id = createEntityId('zone');
          floorZones[id] = {
            ...zone,
            id,
            points: zone.points.map((pt) => ({ ...pt })),
            material: cloneMaterial(zone.material),
          };
        }

        const assets: Record<string, PlacedAsset> = {};
        for (const asset of Object.values(source.assets)) {
          const id = createEntityId('asset');
          const materials: PlacedAsset['materials'] = {};
          for (const [slotId, mat] of Object.entries(asset.materials)) {
            materials[slotId] = cloneMaterial(mat);
          }
          assets[id] = {
            ...asset,
            id,
            ...(asset.params ? { params: { ...asset.params } } : {}),
            materials,
          };
        }

        set((state) => {
          const idx = state.document.levels.findIndex((l) => l.id === levelId);
          if (idx === -1) return state;
          const cloned: Level = {
            ...source,
            id: newLevelId,
            name: newName ?? `${source.name} Copy`,
            nodes,
            walls,
            openings,
            floorZones,
            roomMetas: {}, // Node IDs changed, so cycle keys re-derive cleanly on the new level
            assets,
          };
          const nextLevels = state.document.levels.slice();
          nextLevels.splice(idx + 1, 0, cloned);
          return {
            document: {
              ...state.document,
              updatedAt: new Date().toISOString(),
              levels: recalculateLevelElevations(nextLevels),
            },
          };
        });

        return newLevelId;
      },

      updateLevel: (levelId, partial) => {
        set((state) => {
          const idx = state.document.levels.findIndex((l) => l.id === levelId);
          if (idx === -1) return state;
          const current = state.document.levels[idx];
          const updated: Level = {
            ...current,
            ...partial,
            ...(partial.wallHeight !== undefined
              ? { wallHeight: Math.max(200, roundMm(partial.wallHeight)) }
              : {}),
            ...(partial.slabThickness !== undefined
              ? { slabThickness: Math.max(50, roundMm(partial.slabThickness)) }
              : {}),
          };
          const nextLevels = state.document.levels.slice();
          nextLevels[idx] = updated;
          return {
            document: {
              ...state.document,
              updatedAt: new Date().toISOString(),
              levels: recalculateLevelElevations(nextLevels),
            },
          };
        });
      },

      deleteLevel: (levelId) => {
        const currentLevels = get().document.levels;
        if (currentLevels.length <= 1) return false;
        if (!currentLevels.some((l) => l.id === levelId)) return false;
        set((state) => ({
          document: {
            ...state.document,
            updatedAt: new Date().toISOString(),
            levels: recalculateLevelElevations(
              state.document.levels.filter((l) => l.id !== levelId),
            ),
          },
        }));
        return true;
      },

      reorderLevels: (orderedIds) => {
        set((state) => {
          const byId = new Map(state.document.levels.map((l) => [l.id, l]));
          const ordered: Level[] = [];
          for (const id of orderedIds) {
            const level = byId.get(id);
            if (level) {
              ordered.push(level);
              byId.delete(id);
            }
          }
          for (const remaining of byId.values()) {
            ordered.push(remaining);
          }
          return {
            document: {
              ...state.document,
              updatedAt: new Date().toISOString(),
              levels: recalculateLevelElevations(ordered),
            },
          };
        });
      },

      addWallNode: (levelId, node) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => ({
            ...level,
            nodes: {
              ...level.nodes,
              [node.id]: normalizeNode(node),
            },
          })),
        }));
      },

      moveNode: (levelId, nodeId, x, z) => {
        const rx = roundMm(x);
        const rz = roundMm(z);
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            const existing = level.nodes[nodeId];
            if (!existing) return null;
            if (existing.x === rx && existing.z === rz) return null;
            return {
              ...level,
              nodes: {
                ...level.nodes,
                [nodeId]: { ...existing, x: rx, z: rz },
              },
            };
          }),
        }));
      },

      moveNodes: (levelId, updates) => {
        if (updates.length === 0) return;
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            let changed = false;
            const nextNodes = { ...level.nodes };
            for (const u of updates) {
              const existing = nextNodes[u.id];
              if (!existing) continue;
              const rx = roundMm(u.x);
              const rz = roundMm(u.z);
              if (existing.x === rx && existing.z === rz) continue;
              nextNodes[u.id] = { ...existing, x: rx, z: rz };
              changed = true;
            }
            if (!changed) return null;
            return { ...level, nodes: nextNodes };
          }),
        }));
      },

      upsertWall: (levelId, wall) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => ({
            ...level,
            walls: {
              ...level.walls,
              [wall.id]: normalizeWall(wall),
            },
          })),
        }));
      },

      updateWall: (levelId, wallId, partial) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            const existing = level.walls[wallId];
            if (!existing) return null;
            const merged = normalizeWall({ ...existing, ...partial, id: wallId });
            if (partial.heightOverride === undefined && 'heightOverride' in partial) {
              delete merged.heightOverride;
            }
            return {
              ...level,
              walls: {
                ...level.walls,
                [wallId]: merged,
              },
            };
          }),
        }));
      },

      deleteWall: (levelId, wallId) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            if (!level.walls[wallId]) return null;
            const nextWalls = { ...level.walls };
            delete nextWalls[wallId];

            const nextOpenings: Record<string, WallOpening> = {};
            for (const [id, opening] of Object.entries(level.openings)) {
              if (opening.wallId !== wallId) {
                nextOpenings[id] = opening;
              }
            }

            return {
              ...level,
              walls: nextWalls,
              openings: nextOpenings,
              nodes: pruneOrphanedNodes(level.nodes, nextWalls),
            };
          }),
        }));
      },

      addOpening: (levelId, opening) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            if (!level.walls[opening.wallId]) return null;
            return {
              ...level,
              openings: {
                ...level.openings,
                [opening.id]: normalizeOpening(opening),
              },
            };
          }),
        }));
      },

      updateOpening: (levelId, openingId, partial) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            const existing = level.openings[openingId];
            if (!existing) return null;
            return {
              ...level,
              openings: {
                ...level.openings,
                [openingId]: normalizeOpening({ ...existing, ...partial, id: openingId }),
              },
            };
          }),
        }));
      },

      deleteOpening: (levelId, openingId) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            if (!level.openings[openingId]) return null;
            const nextOpenings = { ...level.openings };
            delete nextOpenings[openingId];
            return { ...level, openings: nextOpenings };
          }),
        }));
      },

      addFloorZone: (levelId, zone) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => ({
            ...level,
            floorZones: {
              ...level.floorZones,
              [zone.id]: normalizeZone(zone),
            },
          })),
        }));
      },

      updateFloorZone: (levelId, zoneId, partial) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            const existing = level.floorZones[zoneId];
            if (!existing) return null;
            return {
              ...level,
              floorZones: {
                ...level.floorZones,
                [zoneId]: normalizeZone({ ...existing, ...partial, id: zoneId }),
              },
            };
          }),
        }));
      },

      deleteFloorZone: (levelId, zoneId) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            if (!level.floorZones[zoneId]) return null;
            const nextZones = { ...level.floorZones };
            delete nextZones[zoneId];
            return { ...level, floorZones: nextZones };
          }),
        }));
      },

      setRoomMeta: (levelId, cycleKey, meta) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            const existing = level.roomMetas[cycleKey];
            const fallbackFloor =
              level.kind === 'rooftop' ? DEFAULT_MATERIALS.concreteFloor : DEFAULT_MATERIALS.oakWood;
            const nextMeta: RoomMeta = {
              cycleKey,
              name: meta.name ?? existing?.name ?? 'Room',
              floorMaterial: meta.floorMaterial ?? existing?.floorMaterial ?? cloneMaterial(fallbackFloor),
              showAreaLabel: meta.showAreaLabel ?? existing?.showAreaLabel ?? true,
            };
            return {
              ...level,
              roomMetas: {
                ...level.roomMetas,
                [cycleKey]: nextMeta,
              },
            };
          }),
        }));
      },

      addAsset: (levelId, asset) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => ({
            ...level,
            assets: {
              ...level.assets,
              [asset.id]: normalizeAsset(asset),
            },
          })),
        }));
      },

      updateAsset: (levelId, assetId, partial) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            const existing = level.assets[assetId];
            if (!existing) return null;
            return {
              ...level,
              assets: {
                ...level.assets,
                [assetId]: normalizeAsset({ ...existing, ...partial, id: assetId }),
              },
            };
          }),
        }));
      },

      duplicateAsset: (levelId, assetId) => {
        const level = get().document.levels.find((l) => l.id === levelId);
        const source = level?.assets[assetId];
        if (!source) return null;

        const newId = createEntityId('asset');
        const materials: PlacedAsset['materials'] = {};
        for (const [slotId, mat] of Object.entries(source.materials)) {
          materials[slotId] = cloneMaterial(mat);
        }

        const cloned = normalizeAsset({
          ...source,
          id: newId,
          x: source.x + 300,
          z: source.z + 300,
          locked: false,
          ...(source.params ? { params: { ...source.params } } : {}),
          materials,
        });

        set((state) => ({
          document: updateLevelById(state.document, levelId, (lvl) => ({
            ...lvl,
            assets: {
              ...lvl.assets,
              [newId]: cloned,
            },
          })),
        }));
        return newId;
      },

      deleteAsset: (levelId, assetId) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            if (!level.assets[assetId]) return null;
            const nextAssets = { ...level.assets };
            delete nextAssets[assetId];
            return { ...level, assets: nextAssets };
          }),
        }));
      },

      replaceLevelGraph: (levelId, patch) => {
        set((state) => ({
          document: updateLevelById(state.document, levelId, (level) => {
            const nodes: Record<string, WallNode> = {};
            for (const [id, node] of Object.entries(patch.nodes)) {
              nodes[id] = normalizeNode(node);
            }
            const walls: Record<string, WallSegment> = {};
            for (const [id, wall] of Object.entries(patch.walls)) {
              walls[id] = normalizeWall(wall);
            }
            const openings =
              patch.openings !== undefined
                ? Object.fromEntries(
                    Object.entries(patch.openings).map(([id, op]) => [id, normalizeOpening(op)]),
                  )
                : level.openings;
            const floorZones =
              patch.floorZones !== undefined
                ? Object.fromEntries(
                    Object.entries(patch.floorZones).map(([id, z]) => [id, normalizeZone(z)]),
                  )
                : level.floorZones;

            return {
              ...level,
              nodes,
              walls,
              openings,
              floorZones,
              roomMetas: patch.roomMetas !== undefined ? patch.roomMetas : level.roomMetas,
            };
          }),
        }));
      },

      deleteSelection: (selection) => {
        if (!selection) return;
        const actions = get();
        switch (selection.kind) {
          case 'wall':
            actions.deleteWall(selection.levelId, selection.id);
            break;
          case 'opening':
            actions.deleteOpening(selection.levelId, selection.id);
            break;
          case 'zone':
            actions.deleteFloorZone(selection.levelId, selection.id);
            break;
          case 'asset':
            actions.deleteAsset(selection.levelId, selection.id);
            break;
          case 'node': {
            const level = actions.document.levels.find((l) => l.id === selection.levelId);
            if (!level) break;
            const incidentWalls = Object.values(level.walls).filter(
              (w) => w.startNodeId === selection.id || w.endNodeId === selection.id,
            );
            for (const w of incidentWalls) {
              actions.deleteWall(selection.levelId, w.id);
            }
            break;
          }
          case 'room':
            break;
        }
      },
    }),
    {
      limit: 100,
      partialize: (state) => ({ document: state.document }),
      equality: (pastState, currentState) => pastState.document === currentState.document,
    },
  ),
);

/**
 * Reactive hook exposing undo/redo controls and history availability.
 */
export function useProjectTemporal() {
  const pastStates = useStore(useProjectStore.temporal, (state) => state.pastStates);
  const futureStates = useStore(useProjectStore.temporal, (state) => state.futureStates);
  const undo = useStore(useProjectStore.temporal, (state) => state.undo);
  const redo = useStore(useProjectStore.temporal, (state) => state.redo);
  const clear = useStore(useProjectStore.temporal, (state) => state.clear);

  return {
    undo,
    redo,
    clear,
    pastStates,
    futureStates,
    canUndo: pastStates.length > 0,
    canRedo: futureStates.length > 0,
  };
}
