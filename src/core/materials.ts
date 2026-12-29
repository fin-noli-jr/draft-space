import * as THREE from 'three';
import type { MaterialAssignment, MaterialPresetType } from '@/types/project';

export interface ResolvedMaterialProps {
  color: string;
  roughness: number;
  metalness: number;
  transparent: boolean;
  opacity: number;
  repeatPerMeter: number;
  envMapIntensity: number;
}

const PRESET_BASE_PROPS: Record<MaterialPresetType, Omit<ResolvedMaterialProps, 'color'>> = {
  paint: {
    roughness: 0.88,
    metalness: 0.0,
    transparent: false,
    opacity: 1,
    repeatPerMeter: 0.5,
    envMapIntensity: 0.3,
  },
  plaster: {
    roughness: 0.92,
    metalness: 0.0,
    transparent: false,
    opacity: 1,
    repeatPerMeter: 0.75,
    envMapIntensity: 0.25,
  },
  wood: {
    roughness: 0.62,
    metalness: 0.02,
    transparent: false,
    opacity: 1,
    repeatPerMeter: 1.0,
    envMapIntensity: 0.45,
  },
  tile: {
    roughness: 0.36,
    metalness: 0.04,
    transparent: false,
    opacity: 1,
    repeatPerMeter: 1.0,
    envMapIntensity: 0.65,
  },
  concrete: {
    roughness: 0.84,
    metalness: 0.02,
    transparent: false,
    opacity: 1,
    repeatPerMeter: 0.6,
    envMapIntensity: 0.3,
  },
  metal: {
    roughness: 0.28,
    metalness: 0.82,
    transparent: false,
    opacity: 1,
    repeatPerMeter: 1.0,
    envMapIntensity: 1.0,
  },
  fabric: {
    roughness: 0.95,
    metalness: 0.0,
    transparent: false,
    opacity: 1,
    repeatPerMeter: 2.0,
    envMapIntensity: 0.2,
  },
  glass: {
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.38,
    repeatPerMeter: 1.0,
    envMapIntensity: 1.25,
  },
  grass: {
    roughness: 0.96,
    metalness: 0.0,
    transparent: false,
    opacity: 1,
    repeatPerMeter: 0.5,
    envMapIntensity: 0.2,
  },
};

export const MAX_TEXTURE_CACHE_ENTRIES = 256;

const DEFAULT_FALLBACK_HEX = '#F6F3EE';
const STRICT_HEX_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function normalizeHexOrNull(raw: string | undefined | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = STRICT_HEX_REGEX.exec(trimmed);
  if (!match) return null;
  const digits = match[1];
  if (digits.length === 3) {
    return `#${digits[0]}${digits[0]}${digits[1]}${digits[1]}${digits[2]}${digits[2]}`.toUpperCase();
  }
  return `#${digits}`.toUpperCase();
}

/**
 * Strictly validate and normalize a hex color string to uppercase `#RRGGBB`.
 * Accepts `#RGB` (expanded to `#RRGGBB`) and `#RRGGBB`; rejects everything else
 * (including `url(...)`, semicolons, quotes, keywords, or malformed strings) and
 * returns the sanitized uppercase `fallback`.
 */
export function sanitizeHexColor(
  color: string | undefined | null,
  fallback = DEFAULT_FALLBACK_HEX,
): string {
  return normalizeHexOrNull(color) ?? normalizeHexOrNull(fallback) ?? DEFAULT_FALLBACK_HEX;
}

function normalizeMaterialScale(scale: number | undefined | null): number {
  return typeof scale === 'number' && Number.isFinite(scale) && scale > 0
    ? Math.min(20, Math.max(0.05, scale))
    : 1;
}

export function getMaterialProperties(material: MaterialAssignment): ResolvedMaterialProps {
  const base = PRESET_BASE_PROPS[material.preset] ?? PRESET_BASE_PROPS.paint;
  const scale = normalizeMaterialScale(material.scale);
  return {
    ...base,
    color: sanitizeHexColor(material.color, DEFAULT_FALLBACK_HEX),
    repeatPerMeter: base.repeatPerMeter / scale,
  };
}

export function isTransparentPreset(preset: MaterialPresetType): boolean {
  return preset === 'glass';
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    return [
      Number.isFinite(r) ? r : 200,
      Number.isFinite(g) ? g : 200,
      Number.isFinite(b) ? b : 200,
    ];
  }
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return [
    Number.isFinite(r) ? r : 200,
    Number.isFinite(g) ? g : 200,
    Number.isFinite(b) ? b : 200,
  ];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

export function darkenHex(hex: string, amount = 0.15): string {
  const [r, g, b] = parseHexRgb(sanitizeHexColor(hex));
  const factor = Math.max(0, 1 - amount);
  return toHex(r * factor, g * factor, b * factor);
}

export function lightenHex(hex: string, amount = 0.15): string {
  const [r, g, b] = parseHexRgb(sanitizeHexColor(hex));
  const t = Math.max(0, Math.min(1, amount));
  return toHex(r + (255 - r) * t, g + (255 - g) * t, b + (255 - b) * t);
}

/** Deterministic pseudo-random helper so procedural textures never flicker between runs. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const textureCache = new Map<string, THREE.CanvasTexture>();

/** Return the current number of cached procedural WebGL textures. */
export function getTextureCacheSize(): number {
  return textureCache.size;
}

function drawProceduralPattern(
  ctx: CanvasRenderingContext2D,
  size: number,
  preset: MaterialPresetType,
  color: string,
): void {
  const rand = mulberry32(hashString(`${preset}:${color}`));
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);

  switch (preset) {
    case 'wood': {
      const plankCount = 4;
      const plankH = size / plankCount;
      for (let i = 0; i < plankCount; i += 1) {
        const y = i * plankH;
        const tone = (rand() - 0.5) * 0.14;
        ctx.fillStyle = tone >= 0 ? lightenHex(color, tone) : darkenHex(color, -tone);
        ctx.fillRect(0, y, size, plankH);

        // Subtle grain lines
        ctx.strokeStyle = darkenHex(color, 0.14);
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 1;
        for (let g = 0; g < 14; g += 1) {
          const gy = y + rand() * plankH;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(
            size * 0.33,
            gy + (rand() - 0.5) * 6,
            size * 0.66,
            gy + (rand() - 0.5) * 6,
            size,
            gy,
          );
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Plank seam
        ctx.fillStyle = darkenHex(color, 0.28);
        ctx.fillRect(0, y, size, 1.5);

        // Staggered butt joint
        const jointX = Math.floor(((i * 0.37 + 0.18) % 1) * size);
        ctx.fillRect(jointX, y, 1.5, plankH);
      }
      break;
    }

    case 'tile': {
      const tiles = 4;
      const step = size / tiles;
      for (let row = 0; row < tiles; row += 1) {
        for (let col = 0; col < tiles; col += 1) {
          const variance = (rand() - 0.5) * 0.06;
          ctx.fillStyle = variance >= 0 ? lightenHex(color, variance) : darkenHex(color, -variance);
          ctx.fillRect(col * step + 1.5, row * step + 1.5, step - 3, step - 3);
        }
      }
      // Grout lines
      ctx.strokeStyle = darkenHex(color, 0.22);
      ctx.lineWidth = 3;
      for (let i = 0; i <= tiles; i += 1) {
        const pos = i * step;
        ctx.beginPath();
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, size);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, pos);
        ctx.lineTo(size, pos);
        ctx.stroke();
      }
      break;
    }

    case 'concrete': {
      for (let i = 0; i < 600; i += 1) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 1 + rand() * 4;
        ctx.fillStyle = rand() > 0.5 ? darkenHex(color, 0.08 + rand() * 0.08) : lightenHex(color, 0.06);
        ctx.globalAlpha = 0.16;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.12;
      ctx.strokeStyle = darkenHex(color, 0.2);
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
      ctx.globalAlpha = 1;
      break;
    }

    case 'fabric': {
      ctx.globalAlpha = 0.14;
      const step = 4;
      for (let i = 0; i < size; i += step) {
        ctx.fillStyle = i % (step * 2) === 0 ? darkenHex(color, 0.18) : lightenHex(color, 0.12);
        ctx.fillRect(i, 0, 1.5, size);
        ctx.fillRect(0, i, size, 1.5);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'grass': {
      for (let i = 0; i < 900; i += 1) {
        const x = rand() * size;
        const y = rand() * size;
        const len = 3 + rand() * 5;
        ctx.strokeStyle = rand() > 0.45 ? darkenHex(color, 0.12 + rand() * 0.12) : lightenHex(color, 0.12);
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 3, y - len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'plaster': {
      for (let i = 0; i < 420; i += 1) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 4 + rand() * 14;
        ctx.fillStyle = rand() > 0.5 ? darkenHex(color, 0.04) : lightenHex(color, 0.04);
        ctx.globalAlpha = 0.18;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'metal': {
      ctx.globalAlpha = 0.09;
      for (let y = 0; y < size; y += 2) {
        ctx.fillStyle = rand() > 0.5 ? lightenHex(color, 0.15) : darkenHex(color, 0.15);
        ctx.fillRect(0, y, size, 1);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'glass': {
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, lightenHex(color, 0.25));
      grad.addColorStop(0.45, color);
      grad.addColorStop(0.55, lightenHex(color, 0.35));
      grad.addColorStop(1, darkenHex(color, 0.08));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      break;
    }

    case 'paint':
    default: {
      for (let i = 0; i < 160; i += 1) {
        const x = rand() * size;
        const y = rand() * size;
        ctx.fillStyle = rand() > 0.5 ? darkenHex(color, 0.025) : lightenHex(color, 0.025);
        ctx.globalAlpha = 0.18;
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.globalAlpha = 1;
      break;
    }
  }
}

/**
 * Returns a cached procedural THREE.CanvasTexture for client-side WebGL materials.
 * Returns `null` safely during SSR where `document` is undefined.
 */
export function getProceduralTexture(
  preset: MaterialPresetType,
  color: string,
  scale = 1,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const normalizedColor = sanitizeHexColor(color, DEFAULT_FALLBACK_HEX);
  const normalizedScale = normalizeMaterialScale(scale);
  const cacheKey = `${preset}|${normalizedColor}|${normalizedScale.toFixed(2)}`;
  const cached = textureCache.get(cacheKey);
  if (cached) {
    // Refresh recency in LRU order (Map iterates oldest -> newest).
    textureCache.delete(cacheKey);
    textureCache.set(cacheKey, cached);
    return cached;
  }

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }

  drawProceduralPattern(ctx, size, preset, normalizedColor);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  while (textureCache.size >= MAX_TEXTURE_CACHE_ENTRIES) {
    const oldestKey = textureCache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldestTexture = textureCache.get(oldestKey);
    textureCache.delete(oldestKey);
    oldestTexture?.dispose();
  }

  textureCache.set(cacheKey, texture);
  return texture;
}

export function disposeProceduralTextures(): void {
  for (const texture of textureCache.values()) {
    texture.dispose();
  }
  textureCache.clear();
}

export function getSwatchCss(material: MaterialAssignment): string {
  const base = sanitizeHexColor(material.color, DEFAULT_FALLBACK_HEX);
  switch (material.preset) {
    case 'wood':
      return `repeating-linear-gradient(0deg, ${base} 0px, ${base} 5px, ${darkenHex(base, 0.14)} 6px)`;
    case 'tile':
      return `linear-gradient(90deg, ${darkenHex(base, 0.2)} 1px, transparent 1px), linear-gradient(0deg, ${darkenHex(base, 0.2)} 1px, ${base} 1px)`;
    case 'glass':
      return `linear-gradient(135deg, ${lightenHex(base, 0.35)} 0%, ${base} 55%, ${darkenHex(base, 0.12)} 100%)`;
    case 'metal':
      return `linear-gradient(135deg, ${lightenHex(base, 0.22)} 0%, ${base} 48%, ${darkenHex(base, 0.24)} 100%)`;
    default:
      return base;
  }
}
