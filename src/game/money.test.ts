import { describe, expect, it } from 'vitest';
import flacon from '../../fixtures/flacon.json';
import { parsePathbuilder } from '../pathbuilder/parse.ts';
import type { Money } from '../pathbuilder/model.ts';
import { initialGameState, reconcile } from './state.ts';
import { restoreState } from './backup.ts';
import { addMoney, currentMoney, formatMoney, setMoney, spendMoney, toCopper } from './money.ts';

const m = (pp: number, gp: number, sp: number, cp: number): Money => ({ pp, gp, sp, cp });

const r = parsePathbuilder(flacon);
if (!r.ok) throw new Error(r.error);
const c = r.character;
const base = initialGameState(c);

describe('argent', () => {
  it('gagne pièce par pièce, sans conversion', () => {
    expect(addMoney(m(0, 1, 5, 0), m(0, 2, 7, 3))).toEqual(m(0, 3, 12, 3));
  });

  it('dépense avec les bonnes pièces quand c’est possible', () => {
    expect(spendMoney(m(1, 5, 5, 5), m(0, 2, 1, 0))).toEqual(m(1, 3, 4, 5));
  });

  it('casse une grosse pièce pour rendre la monnaie', () => {
    expect(spendMoney(m(0, 1, 0, 0), m(0, 0, 5, 0))).toEqual(m(0, 0, 5, 0));
    expect(spendMoney(m(1, 0, 0, 0), m(0, 0, 0, 5))).toEqual(m(0, 9, 9, 5));
  });

  it('paie une grosse pièce avec des petites', () => {
    expect(spendMoney(m(0, 0, 50, 0), m(0, 3, 0, 0))).toEqual(m(0, 0, 20, 0));
    expect(spendMoney(m(0, 0, 9, 15), m(0, 1, 0, 0))).toEqual(m(0, 0, 0, 5));
  });

  it('refuse une dépense trop chère, garde le total exact sinon', () => {
    expect(spendMoney(m(0, 1, 0, 0), m(0, 1, 0, 1))).toBeNull();
    const before = m(2, 3, 4, 5);
    const cost = m(0, 7, 8, 9);
    expect(toCopper(spendMoney(before, cost)!)).toBe(toCopper(before) - toCopper(cost));
  });

  it('formate un montant', () => {
    expect(formatMoney(m(0, 3, 5, 0))).toBe('3 po 5 pa');
    expect(formatMoney(m(0, 0, 0, 0))).toBe('0 po');
  });

  it('suit l’argent dans l’appli, et reprend Pathbuilder seulement s’il a changé', () => {
    const s = setMoney(base, c, m(0, 42, 0, 0));
    expect(currentMoney(s, c)).toEqual(m(0, 42, 0, 0));
    // Ré-import avec le même argent dans Pathbuilder : on garde le suivi.
    expect(currentMoney(reconcile(s, c), c)).toEqual(m(0, 42, 0, 0));
    // Ré-import avec un autre argent : Pathbuilder l'emporte.
    const changed = { ...c, money: m(0, 99, 0, 0) };
    expect(currentMoney(reconcile(s, changed), changed)).toEqual(m(0, 99, 0, 0));
  });

  it('survit à une sauvegarde', () => {
    const s = setMoney(base, c, m(1, 2, 3, 4));
    const restored = restoreState(JSON.parse(JSON.stringify(s)), c)!;
    expect(currentMoney(restored, c)).toEqual(m(1, 2, 3, 4));
  });
});
