import { compressToEncodedURIComponent } from 'lz-string';
import { describe, expect, it, vi } from 'vitest';
import { getTemplateById } from '@/assets';
import {
  MAX_TEXTURE_CACHE_ENTRIES,
  disposeProceduralTextures,
  getProceduralTexture,
  getSwatchCss,
  getTextureCacheSize,
  sanitizeHexColor,
} from '@/core/materials';
import {
  MAX_DECOMPRESSED_JSON_CHARS,
  MAX_IMPORT_JSON_BYTES,
  MAX_SHARE_HASH_CHARS,
  ProjectDocumentSchema,
  decodeProjectFromHash,
  parseAndValidateProjectJson,
  safeJsonParse,
  validateProjectDocument,
} from '@/services/urlShare';

function cloneBlankProject() {
  return structuredClone(getTemplateById('blank-lot')!.createProject());
}

describe('security hardening', () => {
  describe('color & CSS injection protection', () => {
    it('rejects CSS injection strings in ProjectDocumentSchema', () => {
      const badValues = [
        'url(https://evil.example/x.png)',
        'red; background: url(javascript:alert(1))',
        '#123',
        '#GGGGGG',
        'rgb(0,0,0)',
        '',
      ];

      for (const badColor of badValues) {
        const doc = cloneBlankProject();
        doc.settings.lot.groundMaterial.color = badColor;
        const result = ProjectDocumentSchema.safeParse(doc);
        expect(result.success, `Expected schema to reject color "${badColor}"`).toBe(false);
      }
    });

    it('sanitizeHexColor and getSwatchCss fall back safely on untrusted input', () => {
      expect(sanitizeHexColor('#abc')).toBe('#AABBCC');
      expect(sanitizeHexColor('#1e6b5c')).toBe('#1E6B5C');
      expect(sanitizeHexColor('url(https://evil.example/x)')).toBe('#F6F3EE');
      expect(sanitizeHexColor('red; position:fixed')).toBe('#F6F3EE');
      expect(sanitizeHexColor('"#fff"')).toBe('#F6F3EE');
      expect(sanitizeHexColor(undefined, '#123456')).toBe('#123456');

      const css = getSwatchCss({
        preset: 'wood',
        color: 'red; background-image: url(https://evil.example/x)',
      });
      expect(css).not.toContain('url(');
      expect(css).not.toContain(';');
      expect(css).toContain('#F6F3EE');
    });
  });

  describe('prototype pollution protection', () => {
    it('safeJsonParse rejects __proto__, constructor, and prototype keys at any depth', () => {
      expect(() => safeJsonParse('{"__proto__":{"polluted":true}}')).toThrow(/unsafe/i);
      expect(() => safeJsonParse('{"levels":[{"nodes":{"constructor":{}}}]}')).toThrow(/unsafe/i);
      expect(() => safeJsonParse('{"a":{"b":{"prototype":{"x":1}}}}')).toThrow(/unsafe/i);
    });

    it('parseAndValidateProjectJson rejects dangerous keys in nodes, walls, assets, params, and materials', () => {
      const baseJson = JSON.stringify(cloneBlankProject());

      const injections = [
        baseJson.replace('"nodes":{}', '"nodes":{"__proto__":{"id":"p","x":0,"z":0}}'),
        baseJson.replace('"walls":{}', '"walls":{"constructor":{"id":"c"}}'),
        baseJson.replace('"assets":{}', '"assets":{"prototype":{"id":"p"}}'),
        baseJson.replace(
          '"groundMaterial":',
          '"extraParams":{"__proto__":"bad"},"groundMaterial":',
        ),
        baseJson.replace(
          '"assets":{}',
          '"assets":{"a1":{"id":"a1","assetTypeId":"sofa","x":0,"z":0,"elevationMm":0,"rotationDeg":0,"width":2000,"depth":900,"height":850,"params":{"__proto__":1},"materials":{}}}',
        ),
        baseJson.replace(
          '"assets":{}',
          '"assets":{"a1":{"id":"a1","assetTypeId":"sofa","x":0,"z":0,"elevationMm":0,"rotationDeg":0,"width":2000,"depth":900,"height":850,"materials":{"constructor":{"preset":"fabric","color":"#C7C1B8"}}}}',
        ),
      ];

      for (const payload of injections) {
        expect(() => parseAndValidateProjectJson(payload)).toThrow(/unsafe/i);
      }
    });

    it('validateProjectDocument rejects programmatic objects with own unsafe keys', () => {
      const doc = cloneBlankProject() as unknown as Record<string, unknown>;
      Object.defineProperty(doc, '__proto__', {
        value: { polluted: true },
        enumerable: true,
        configurable: true,
      });
      expect(() => validateProjectDocument(doc)).toThrow(/unsafe/i);
    });
  });

  describe('size limits and DoS caps', () => {
    it('rejects oversized raw JSON payloads (> 2 MB)', () => {
      const oversized = ' '.repeat(MAX_IMPORT_JSON_BYTES + 1);
      expect(() => parseAndValidateProjectJson(oversized)).toThrow(/limit|2 MB/i);
    });

    it('rejects oversized share hashes (> 128 KB)', () => {
      const oversizedHash = `#plan=${'A'.repeat(MAX_SHARE_HASH_CHARS + 1)}`;
      expect(decodeProjectFromHash(oversizedHash)).toBeNull();
    });

    it('rejects compressed hashes whose decompressed JSON exceeds 2 MB', () => {
      const hugeJson = `"${'x'.repeat(MAX_DECOMPRESSED_JSON_CHARS + 100)}"`;
      const compressed = compressToEncodedURIComponent(hugeJson);
      // Confirm our bomb is compact on the wire (< 128 KB) so it specifically exercises decompressed cap
      expect(compressed.length).toBeLessThan(MAX_SHARE_HASH_CHARS);
      expect(decodeProjectFromHash(`#plan=${compressed}`)).toBeNull();
    });

    it('rejects > 10 levels, > 500 walls, > 500 assets, out-of-bounds coords, and names > 120 chars', () => {
      const tooManyLevels = cloneBlankProject();
      const firstLevel = tooManyLevels.levels[0];
      tooManyLevels.levels = Array.from({ length: 11 }, (_, i) => ({
        ...structuredClone(firstLevel),
        id: `level-${i}`,
        index: i,
      }));
      expect(ProjectDocumentSchema.safeParse(tooManyLevels).success).toBe(false);

      const tooManyWalls = cloneBlankProject();
      for (let i = 0; i < 501; i += 1) {
        tooManyWalls.levels[0].walls[`w-${i}`] = {
          id: `w-${i}`,
          startNodeId: 'n1',
          endNodeId: 'n2',
          kind: 'exterior',
          thickness: 150,
          leftMaterial: { preset: 'paint', color: '#F6F3EE' },
          rightMaterial: { preset: 'paint', color: '#F6F3EE' },
        };
      }
      expect(ProjectDocumentSchema.safeParse(tooManyWalls).success).toBe(false);

      const tooManyAssets = cloneBlankProject();
      for (let i = 0; i < 501; i += 1) {
        tooManyAssets.levels[0].assets[`a-${i}`] = {
          id: `a-${i}`,
          assetTypeId: 'sofa',
          x: 0,
          z: 0,
          elevationMm: 0,
          rotationDeg: 0,
          width: 1800,
          depth: 900,
          height: 850,
          materials: {},
        };
      }
      expect(ProjectDocumentSchema.safeParse(tooManyAssets).success).toBe(false);

      const outOfBounds = cloneBlankProject();
      outOfBounds.levels[0].nodes['n1'] = { id: 'n1', x: 250_000, z: 0 };
      expect(ProjectDocumentSchema.safeParse(outOfBounds).success).toBe(false);

      const longName = cloneBlankProject();
      longName.name = 'A'.repeat(121);
      expect(ProjectDocumentSchema.safeParse(longName).success).toBe(false);
    });
  });

  describe('GPU procedural texture LRU cache', () => {
    it('caps cached textures at MAX_TEXTURE_CACHE_ENTRIES (256) and evicts cleanly', () => {
      expect(MAX_TEXTURE_CACHE_ENTRIES).toBe(256);

      const originalDocument = globalThis.document;
      const noop = vi.fn();
      const mockCtx = {
        fillStyle: '',
        strokeStyle: '',
        globalAlpha: 1,
        lineWidth: 1,
        fillRect: noop,
        strokeRect: noop,
        beginPath: noop,
        moveTo: noop,
        lineTo: noop,
        bezierCurveTo: noop,
        arc: noop,
        stroke: noop,
        fill: noop,
        createLinearGradient: () => ({ addColorStop: noop }),
      };

      (globalThis as unknown as { document: unknown }).document = {
        createElement: () => ({
          width: 0,
          height: 0,
          getContext: () => mockCtx,
        }),
      };

      try {
        disposeProceduralTextures();
        expect(getTextureCacheSize()).toBe(0);

        for (let i = 0; i < MAX_TEXTURE_CACHE_ENTRIES + 24; i += 1) {
          const hex = `#${i.toString(16).padStart(6, '0').toUpperCase()}`;
          const tex = getProceduralTexture('paint', hex, 1);
          expect(tex).not.toBeNull();
        }

        expect(getTextureCacheSize()).toBe(MAX_TEXTURE_CACHE_ENTRIES);
      } finally {
        disposeProceduralTextures();
        if (originalDocument === undefined) {
          delete (globalThis as unknown as { document?: unknown }).document;
        } else {
          (globalThis as unknown as { document: unknown }).document = originalDocument;
        }
      }
    });
  });

  describe('next.config.mjs security headers', () => {
    it('disables X-Powered-By and sets required hardening headers without COEP', async () => {
      const mod = await import('../../../next.config.mjs');
      const nextConfig = mod.default as unknown as {
        poweredByHeader?: boolean;
        headers: () => Promise<Array<{ source: string; headers: Array<{ key: string; value: string }> }>>;
      };
      expect(nextConfig.poweredByHeader).toBe(false);

      const rules = await nextConfig.headers();
      expect(Array.isArray(rules)).toBe(true);
      expect(rules.length).toBeGreaterThan(0);

      const allHeaders = rules.flatMap((r) => r.headers);
      const byKey = new Map(allHeaders.map((h) => [h.key.toLowerCase(), h.value]));

      expect(byKey.get('content-security-policy')).toContain("default-src 'self'");
      expect(byKey.get('content-security-policy')).toContain("frame-ancestors 'none'");
      expect(byKey.get('x-frame-options')).toBe('DENY');
      expect(byKey.get('x-content-type-options')).toBe('nosniff');
      expect(byKey.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
      expect(byKey.get('permissions-policy')).toBeDefined();
      expect(byKey.get('strict-transport-security')).toContain('max-age=63072000');
      expect(byKey.get('cross-origin-opener-policy')).toBe('same-origin');
      expect(byKey.has('cross-origin-embedder-policy')).toBe(false);
    });
  });
});
