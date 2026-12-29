import { describe, expect, it } from 'vitest';
import {
  cmToMm,
  formatArea,
  formatAreaPair,
  formatLength,
  formatLengthValue,
  formatSunHour,
  inchesToMm,
  metersToMm,
  mmToCm,
  mmToFeetAndInches,
  mmToInches,
  mmToMeters,
  parseLengthInput,
  roundMm,
  sqMmToSqFt,
  sqMmToSqM,
} from '@/core/units';

describe('units conversions and formatters', () => {
  it('round-trips meters, centimeters, millimeters, and inches cleanly', () => {
    expect(roundMm(3600.4)).toBe(3600);
    expect(roundMm(3600.6)).toBe(3601);

    expect(mmToMeters(3600)).toBe(3.6);
    expect(metersToMm(3.6)).toBe(3600);

    expect(mmToCm(3600)).toBe(360);
    expect(cmToMm(360)).toBe(3600);

    expect(inchesToMm(12)).toBe(305); // 12 * 25.4 = 304.8 -> 305 mm
    expect(mmToInches(254)).toBeCloseTo(10, 5);
  });

  it('converts mm to feet and inches accurately', () => {
    expect(mmToFeetAndInches(3810)).toEqual({ negative: false, feet: 12, inches: 6 });
    expect(mmToFeetAndInches(305)).toEqual({ negative: false, feet: 1, inches: 0 });
    expect(mmToFeetAndInches(-1829)).toEqual({ negative: true, feet: 6, inches: 0 });
  });

  it('formats linear lengths across display units', () => {
    expect(formatLength(3600, 'm')).toBe('3.60 m');
    expect(formatLengthValue(3600, 'm')).toBe('3.60');
    expect(formatLength(3600, 'cm')).toBe('360 cm');
    expect(formatLength(3605, 'cm')).toBe('360.5 cm');
    expect(formatLength(3600, 'mm')).toBe('3600 mm');
    expect(formatLength(3810, 'ft-in')).toBe(`12' 6"`);
  });

  it('formats areas in metric and imperial', () => {
    expect(sqMmToSqM(12_000_000)).toBe(12);
    expect(sqMmToSqFt(9_290_304)).toBeCloseTo(100, 1);
    expect(formatArea(10_972_500, 'm')).toBe('10.97 m²');
    expect(formatArea(10_972_500, 'ft-in')).toBe('118.1 ft²');
    expect(formatAreaPair(12_000_000)).toEqual({
      metric: '12.00 m²',
      imperial: '129.2 ft²',
    });
  });

  it('formats fractional sun hours', () => {
    expect(formatSunHour(6)).toBe('6:00 AM');
    expect(formatSunHour(10.5)).toBe('10:30 AM');
    expect(formatSunHour(12)).toBe('12:00 PM');
    expect(formatSunHour(17.25)).toBe('5:15 PM');
  });
});

describe('parseLengthInput', () => {
  it('parses bare numbers using fallback unit', () => {
    expect(parseLengthInput('3.6', 'm')).toBe(3600);
    expect(parseLengthInput('360', 'cm')).toBe(3600);
    expect(parseLengthInput('3600', 'mm')).toBe(3600);
    expect(parseLengthInput('10', 'ft-in')).toBe(3048);
  });

  it('parses explicit metric units regardless of fallback', () => {
    expect(parseLengthInput('3.6m', 'ft-in')).toBe(3600);
    expect(parseLengthInput('3.6 m', 'mm')).toBe(3600);
    expect(parseLengthInput('360cm', 'm')).toBe(3600);
    expect(parseLengthInput('3600mm', 'm')).toBe(3600);
    expect(parseLengthInput('1,200 mm', 'm')).toBe(1200);
  });

  it('parses imperial feet/inches formats', () => {
    expect(parseLengthInput(`12' 6"`, 'm')).toBe(3810);
    expect(parseLengthInput(`12'6"`, 'm')).toBe(3810);
    expect(parseLengthInput(`12ft 6in`, 'm')).toBe(3810);
    expect(parseLengthInput(`12'`, 'm')).toBe(3658);
    expect(parseLengthInput(`6"`, 'm')).toBe(152);
    expect(parseLengthInput('12\u2019 6\u201d', 'm')).toBe(3810);
  });

  it('returns null for empty or invalid strings', () => {
    expect(parseLengthInput('')).toBeNull();
    expect(parseLengthInput('   ')).toBeNull();
    expect(parseLengthInput('abc')).toBeNull();
    expect(parseLengthInput('3.6 km')).toBeNull();
  });
});
