import { describe, expect, it } from 'vitest';
import flacon from '../../fixtures/flacon.json';
import { parsePathbuilder } from '../pathbuilder/parse.ts';
import { initialGameState, reconcile } from '../game/state.ts';
import { restoreState } from '../game/backup.ts';
import {
  addAffliction,
  addCondition,
  removeCondition,
  setConditionNote,
  setConditionValue,
  updateAffliction,
} from '../game/conditions.ts';
import { weaponAbility } from './character.ts';
import {
  conditionAdjustment,
  effectiveConditions,
  hpMaxReduction,
  type ActiveCondition,
  type Target,
} from './conditions.ts';

const will: Target = { kind: 'save', ability: 'wis', save: 'will' };
const reflex: Target = { kind: 'save', ability: 'dex', save: 'reflex' };
const ac: Target = { kind: 'ac', ability: 'dex' };
const athletics: Target = { kind: 'skill', ability: 'str' };
const perception: Target = { kind: 'perception', ability: 'wis' };

const adj = (active: ActiveCondition[], t: Target) => conditionAdjustment(active, t).total;

describe('malus des états', () => {
  it('Stupéfié 2 : −2 aux tests d’Int, Sag et Cha, rien ailleurs', () => {
    const s = [{ key: 'stupefied', value: 2 }];
    expect(adj(s, will)).toBe(-2);
    expect(adj(s, perception)).toBe(-2);
    expect(adj(s, reflex)).toBe(0);
    expect(adj(s, athletics)).toBe(0);
  });

  it('Maladroit touche la CA et les Réflexes ; Affaibli la Force', () => {
    expect(adj([{ key: 'clumsy', value: 1 }], ac)).toBe(-1);
    expect(adj([{ key: 'clumsy', value: 1 }], reflex)).toBe(-1);
    expect(adj([{ key: 'enfeebled', value: 2 }], athletics)).toBe(-2);
    expect(adj([{ key: 'enfeebled', value: 2 }], { kind: 'attack', ability: null })).toBe(0);
  });

  it('les malus de statut ne se cumulent pas : le plus fort compte', () => {
    const s = [
      { key: 'frightened', value: 1 },
      { key: 'stupefied', value: 2 },
      { key: 'sickened', value: 1 },
    ];
    const r = conditionAdjustment(s, will);
    expect(r.total).toBe(-2);
    expect(r.reasons.filter((x) => x.counted).map((x) => x.def.key)).toEqual(['stupefied']);
    expect(r.reasons).toHaveLength(3);
  });

  it('statut et circonstances se cumulent (Effrayé + Pris au dépourvu sur la CA)', () => {
    expect(adj([{ key: 'frightened', value: 2 }, { key: 'off-guard' }], ac)).toBe(-4);
  });

  it('les états inclus s’appliquent (À terre → Pris au dépourvu ; Surchargé → Maladroit 1)', () => {
    const prone = conditionAdjustment([{ key: 'prone' }], ac);
    expect(prone.total).toBe(-2);
    expect(prone.reasons[0]).toMatchObject({ via: { key: 'prone' } });
    expect(adj([{ key: 'prone' }], { kind: 'attack', ability: 'dex' })).toBe(-2);
    expect(adj([{ key: 'encumbered' }], reflex)).toBe(-1);
    // Pris au dépourvu n'est compté qu'une fois, même inclus par deux états.
    expect(adj([{ key: 'prone' }, { key: 'grabbed' }, { key: 'off-guard' }], ac)).toBe(-2);
  });

  it('Mourant → Inconscient : −4 à la CA, à la Perception et aux Réflexes', () => {
    const keys = effectiveConditions([{ key: 'dying', value: 1 }]).map((e) => e.def.key);
    expect(keys).toEqual(expect.arrayContaining(['unconscious', 'blinded', 'off-guard']));
    expect(adj([{ key: 'dying', value: 1 }], ac)).toBe(-6);
    expect(adj([{ key: 'dying', value: 1 }], reflex)).toBe(-4);
    expect(adj([{ key: 'dying', value: 1 }], will)).toBe(0);
  });

  it('Drainé réduit les PV max de niveau × intensité', () => {
    expect(hpMaxReduction([{ key: 'drained', value: 2 }], 4).total).toBe(-8);
    expect(hpMaxReduction([{ key: 'drained', value: 1 }], 0).total).toBe(-1);
    expect(hpMaxReduction([{ key: 'frightened', value: 1 }], 4).total).toBe(0);
  });

  it('ignore les états inconnus', () => {
    expect(adj([{ key: 'inconnu', value: 3 }], will)).toBe(0);
  });
});

const r = parsePathbuilder(flacon);
if (!r.ok) throw new Error(r.error);
const c = r.character;
const base = initialGameState(c);

describe('état de jeu : états et afflictions', () => {
  it('ajoute, règle l’intensité, annote et retire un état', () => {
    let s = addCondition(base, 'stupefied', 2, '2 jours');
    expect(s.conditions).toEqual([{ key: 'stupefied', value: 2, note: '2 jours' }]);
    s = addCondition(s, 'stupefied', 1);
    expect(s.conditions![0]!.value).toBe(2);
    s = setConditionValue(s, 'stupefied', 3);
    expect(s.conditions![0]!.value).toBe(3);
    s = setConditionNote(s, 'stupefied', '');
    expect(s.conditions![0]).not.toHaveProperty('note');
    expect(setConditionValue(s, 'stupefied', 0).conditions).toEqual([]);
    s = addCondition(s, 'off-guard', 5);
    expect(s.conditions![1]).toEqual({ key: 'off-guard' });
    expect(removeCondition(s, 'off-guard').conditions).toHaveLength(1);
    expect(addCondition(base, 'inconnu').conditions).toBeUndefined();
  });

  it('suit une affliction par stade', () => {
    let s = addAffliction(base, { name: ' Fièvre des goules ', dc: 16 });
    const a = s.afflictions![0]!;
    expect(a).toMatchObject({ name: 'Fièvre des goules', stage: 1, dc: 16 });
    s = updateAffliction(s, a.id, { stage: 3, note: 'Drainé 1', dc: null });
    expect(s.afflictions![0]).toMatchObject({ stage: 3, note: 'Drainé 1' });
    expect(s.afflictions![0]).not.toHaveProperty('dc');
    expect(updateAffliction(s, a.id, { stage: -2 }).afflictions![0]!.stage).toBe(1);
  });

  it('survit à un ré-import et à une sauvegarde', () => {
    let s = addCondition(base, 'stupefied', 2, '2 jours');
    s = addAffliction(s, { name: 'Fièvre des goules', stage: 2, dc: 16 });
    expect(reconcile(s, c).conditions).toEqual(s.conditions);
    const restored = restoreState(JSON.parse(JSON.stringify(s)), c)!;
    expect(restored.conditions).toEqual(s.conditions);
    expect(restored.afflictions).toEqual(s.afflictions);
  });

  it('relit une sauvegarde abîmée sans planter', () => {
    const restored = restoreState(
      {
        ...JSON.parse(JSON.stringify(base)),
        conditions: [
          { key: 'stupefied', value: 40 },
          { key: 'stupefied', value: 1 },
          { key: 'inconnu' },
          { key: 'off-guard', value: 3 },
          null,
        ],
        afflictions: [{ name: 'Peste', stage: 'x' }, { stage: 2 }],
      },
      c,
    )!;
    expect(restored.conditions).toEqual([{ key: 'stupefied', value: 9 }, { key: 'off-guard' }]);
    expect(restored.afflictions).toHaveLength(1);
    expect(restored.afflictions![0]).toMatchObject({ name: 'Peste', stage: 1 });
  });
});

describe('caractéristique des Frappes', () => {
  it('déduit la Dextérité pour l’arbalète et la dague de Flacon', () => {
    expect(c.weapons.map((w) => weaponAbility(c, w))).toEqual(['dex', 'dex']);
  });

  it('renvoie null si For et Dex sont égales', () => {
    const even = { ...c, abilities: { ...c.abilities, str: 18, dex: 18 } };
    expect(weaponAbility(even, c.weapons[1]!)).toBeNull();
  });
});
