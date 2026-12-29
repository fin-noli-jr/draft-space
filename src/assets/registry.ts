import type { AssetCategory, AssetDefinition } from '@/types/assets';
import { BATHROOM_ASSETS } from './categories/bathroom';
import { BEDROOM_ASSETS } from './categories/bedroom';
import { KITCHEN_DINING_ASSETS } from './categories/kitchenDining';
import { LIVING_ASSETS } from './categories/living';
import { OUTDOOR_SITE_ASSETS } from './categories/outdoorSite';
import { ROOFTOP_UTILITY_ASSETS } from './categories/rooftopUtility';
import { STRUCTURE_ASSETS } from './categories/structure';

export const ALL_ASSETS: AssetDefinition[] = [
  ...STRUCTURE_ASSETS,
  ...LIVING_ASSETS,
  ...KITCHEN_DINING_ASSETS,
  ...BEDROOM_ASSETS,
  ...BATHROOM_ASSETS,
  ...ROOFTOP_UTILITY_ASSETS,
  ...OUTDOOR_SITE_ASSETS,
];

export const ASSET_REGISTRY: Record<string, AssetDefinition> = Object.fromEntries(
  ALL_ASSETS.map((asset) => [asset.id, asset]),
);

export function getAssetDefinition(id: string): AssetDefinition | undefined {
  return ASSET_REGISTRY[id];
}

export function getAssetsByCategory(category: AssetCategory): AssetDefinition[] {
  return ALL_ASSETS.filter((asset) => asset.category === category);
}

export function searchAssets(query: string, category?: AssetCategory): AssetDefinition[] {
  const pool = category ? getAssetsByCategory(category) : ALL_ASSETS;
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return pool;

  const terms = trimmed.split(/\s+/);
  return pool.filter((asset) => {
    const haystack = [
      asset.id,
      asset.name,
      asset.category,
      asset.description ?? '',
      ...(asset.tags ?? []),
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
