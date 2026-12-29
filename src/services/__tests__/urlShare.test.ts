import { describe, expect, it } from 'vitest';
import { getTemplateById, STARTER_TEMPLATES } from '@/assets';
import {
  buildShareUrl,
  decodeProjectFromHash,
  encodeProjectToHash,
  parseAndValidateProjectJson,
} from '@/services/urlShare';

describe('urlShare service', () => {
  it('round-trips all 3 starter templates losslessly through encode/decode', () => {
    const ids = ['blank-lot', 'bungalow-1story', 'modern-2story-rooftop'];
    for (const id of ids) {
      const tpl = getTemplateById(id);
      expect(tpl, `Missing starter template: ${id}`).toBeDefined();
      const doc = tpl!.createProject();

      const hash = encodeProjectToHash(doc);
      expect(hash.startsWith('#plan=')).toBe(true);

      const decoded = decodeProjectFromHash(hash);
      expect(decoded).toEqual(doc);
    }

    // Ensure coverage matches STARTER_TEMPLATES length
    expect(STARTER_TEMPLATES.map((t) => t.id).sort()).toEqual([...ids].sort());
  });

  it('decodes hashes with or without leading # prefix', () => {
    const doc = getTemplateById('bungalow-1story')!.createProject();
    const hash = encodeProjectToHash(doc);
    const decodedWithoutHash = decodeProjectFromHash(hash.slice(1));
    expect(decodedWithoutHash).toEqual(doc);
  });

  it('buildShareUrl produces a relative /studio#plan=... URL when window is unavailable', () => {
    const doc = getTemplateById('blank-lot')!.createProject();
    const url = buildShareUrl(doc);
    expect(url.startsWith('/studio#plan=')).toBe(true);
    const hashPart = url.slice('/studio'.length);
    expect(decodeProjectFromHash(hashPart)).toEqual(doc);
  });

  it('parseAndValidateProjectJson parses valid project JSON accurately', () => {
    const doc = getTemplateById('modern-2story-rooftop')!.createProject();
    const raw = JSON.stringify(doc, null, 2);
    const parsed = parseAndValidateProjectJson(raw);
    expect(parsed).toEqual(doc);
  });

  it('parseAndValidateProjectJson rejects invalid JSON syntax', () => {
    expect(() => parseAndValidateProjectJson('{not valid json')).toThrow();
  });

  it('parseAndValidateProjectJson rejects wrong schemaVersion', () => {
    const doc = getTemplateById('blank-lot')!.createProject();
    const tampered = { ...doc, schemaVersion: 2 };
    expect(() => parseAndValidateProjectJson(JSON.stringify(tampered))).toThrow(/schemaVersion/i);
  });

  it('parseAndValidateProjectJson rejects empty levels array and invalid lot dimensions', () => {
    const doc = getTemplateById('blank-lot')!.createProject();
    const emptyLevels = { ...doc, levels: [] };
    expect(() => parseAndValidateProjectJson(JSON.stringify(emptyLevels))).toThrow(/levels/i);

    const badLot = {
      ...doc,
      settings: {
        ...doc.settings,
        lot: { ...doc.settings.lot, width: -500 },
      },
    };
    expect(() => parseAndValidateProjectJson(JSON.stringify(badLot))).toThrow(/lot\.width/i);
  });

  it('decodeProjectFromHash returns null on empty, unrelated, or corrupt hashes', () => {
    expect(decodeProjectFromHash('')).toBeNull();
    expect(decodeProjectFromHash('#')).toBeNull();
    expect(decodeProjectFromHash('#foo=bar')).toBeNull();
    expect(decodeProjectFromHash('#plan=definitely-not-valid-lz-data!!!')).toBeNull();
  });
});
