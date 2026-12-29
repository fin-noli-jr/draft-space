import { describe, expect, it } from 'vitest';
import { detectRooms } from '@/core/geometry/roomDetection';
import { getWallLengthMm } from '@/core/geometry/wallGraph';
import {
  ALL_ASSETS,
  ASSET_REGISTRY,
  STARTER_TEMPLATES,
  getAssetDefinition,
  getAssetsByCategory,
  getTemplateById,
  searchAssets,
} from '../index';

describe('DraftSpace Asset Registry', () => {
  it('exposes 43 unique parametric assets across all 7 categories', () => {
    expect(ALL_ASSETS.length).toBe(43);
    expect(Object.keys(ASSET_REGISTRY).length).toBe(43);

    expect(getAssetsByCategory('structure').length).toBe(8);
    expect(getAssetsByCategory('living').length).toBe(6);
    expect(getAssetsByCategory('kitchen-dining').length).toBe(7);
    expect(getAssetsByCategory('bedroom').length).toBe(6);
    expect(getAssetsByCategory('bathroom').length).toBe(5);
    expect(getAssetsByCategory('rooftop-utility').length).toBe(6);
    expect(getAssetsByCategory('outdoor-site').length).toBe(5);
  });

  it('validates bounds, material slots, and renderers for every asset', () => {
    for (const asset of ALL_ASSETS) {
      expect(getAssetDefinition(asset.id)).toBe(asset);
      expect(asset.defaultWidth).toBeGreaterThanOrEqual(asset.minWidth);
      expect(asset.defaultWidth).toBeLessThanOrEqual(asset.maxWidth);
      expect(asset.defaultDepth).toBeGreaterThanOrEqual(asset.minDepth);
      expect(asset.defaultDepth).toBeLessThanOrEqual(asset.maxDepth);
      expect(asset.defaultHeight).toBeGreaterThanOrEqual(asset.minHeight);
      expect(asset.defaultHeight).toBeLessThanOrEqual(asset.maxHeight);
      expect(asset.materialSlots.length).toBeGreaterThanOrEqual(2);
      for (const slot of asset.materialSlots) {
        expect(asset.defaultMaterials[slot.id]).toBeDefined();
      }
      expect(typeof asset.render3D).toBe('function');
      expect(typeof asset.render2D).toBe('function');
    }
  });

  it('supports search and category filtering', () => {
    expect(searchAssets('bbq').map((a) => a.id)).toContain('bbq-grill-station');
    expect(searchAssets('car', 'outdoor-site').map((a) => a.id)).toContain('car-guide');
    expect(searchAssets('washer').map((a) => a.id)).toContain('washing-machine');
    expect(searchAssets('pergola').map((a) => a.id)).toContain('rooftop-pergola');
  });
});

describe('Starter Templates', () => {
  it('provides 3 valid starter templates with connected integer-mm geometry', () => {
    expect(STARTER_TEMPLATES.map((t) => t.id)).toEqual([
      'modern-2story-rooftop',
      'bungalow-1story',
      'blank-lot',
    ]);

    for (const template of STARTER_TEMPLATES) {
      expect(getTemplateById(template.id)).toBe(template);
      const doc = template.createProject();
      expect(doc.schemaVersion).toBe(1);
      expect(doc.levels.length).toBeGreaterThanOrEqual(1);

      for (const level of doc.levels) {
        // Every node coordinate is an exact integer mm
        for (const node of Object.values(level.nodes)) {
          expect(Number.isInteger(node.x)).toBe(true);
          expect(Number.isInteger(node.z)).toBe(true);
        }

        // Every wall references existing nodes
        for (const wall of Object.values(level.walls)) {
          expect(level.nodes[wall.startNodeId]).toBeDefined();
          expect(level.nodes[wall.endNodeId]).toBeDefined();
          expect(getWallLengthMm(level, wall)).toBeGreaterThan(100);
        }

        // Every opening fits strictly inside its host wall
        for (const opening of Object.values(level.openings)) {
          const wall = level.walls[opening.wallId];
          expect(wall).toBeDefined();
          const len = getWallLengthMm(level, wall);
          expect(opening.offsetMm).toBeGreaterThanOrEqual(0);
          expect(opening.offsetMm + opening.width).toBeLessThanOrEqual(len);
        }

        // Every placed asset exists in registry
        for (const asset of Object.values(level.assets)) {
          expect(ASSET_REGISTRY[asset.assetTypeId]).toBeDefined();
        }
      }
    }
  });

  it('detects expected rooms and stairwell cutouts in bungalow & flagship templates', () => {
    const bungalow = getTemplateById('bungalow-1story')!.createProject();
    const bungalowRooms = detectRooms(bungalow.levels[0]);
    expect(bungalowRooms.length).toBe(4);
    expect(Object.keys(bungalow.levels[0].roomMetas).length).toBe(4);

    const flagship = getTemplateById('modern-2story-rooftop')!.createProject();
    expect(flagship.levels.length).toBe(3);
    expect(detectRooms(flagship.levels[0]).length).toBe(2);
    expect(detectRooms(flagship.levels[1]).length).toBe(4);
    expect(detectRooms(flagship.levels[2]).length).toBe(1); // Continuous open rooftop deck with semi-open laundry nook

    // Check stairwell void cutouts exist on floor 2 and rooftop
    const f2Cutouts = Object.values(flagship.levels[1].floorZones).filter((z) => z.isCutout);
    const rooftopCutouts = Object.values(flagship.levels[2].floorZones).filter((z) => z.isCutout);
    expect(f2Cutouts.length).toBe(1);
    expect(rooftopCutouts.length).toBe(1);
  });
});
