import { describe, expect, it } from 'vitest';
import { feetToMeters, feetToSquares, formatDistance, formatSquares } from './units.ts';

describe('distances', () => {
  it('convertit 5 pieds en 1,5 m', () => {
    expect(feetToMeters(5)).toBe(1.5);
    expect(feetToMeters(30)).toBe(9);
    expect(feetToMeters(25)).toBe(7.5);
  });

  it('compte les cases (1 case = 5 pieds)', () => {
    expect(feetToSquares(25)).toBe(5);
    expect(feetToSquares(30)).toBe(6);
    expect(feetToSquares(12)).toBe(2);
    expect(formatSquares(5)).toBe('1 case');
    expect(formatSquares(25)).toBe('5 cases');
  });

  it('formate selon l’unité choisie', () => {
    expect(formatDistance(30, 'ft')).toBe('30 pieds');
    expect(formatDistance(30, 'm')).toBe('9 m');
    expect(formatDistance(25, 'm')).toBe('7,5 m');
  });
});
