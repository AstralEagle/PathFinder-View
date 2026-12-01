import { describe, expect, it } from 'vitest';
import flacon from '../../fixtures/flacon.json';
import { parsePathbuilder } from '../pathbuilder/parse.ts';
import type { Character } from '../pathbuilder/model.ts';
import { initialGameState, reconcile } from './state.ts';
import { restoreState } from './backup.ts';
import {
  addItem,
  isHidden,
  itemQty,
  removeAddedItem,
  setItemHidden,
  setItemQty,
  updateAddedItem,
} from './items.ts';
import { searchItemIndex } from '../details/packs.ts';

const r = parsePathbuilder(flacon);
if (!r.ok) throw new Error(r.error);
const c: Character = {
  ...r.character,
  equipment: [
    { name: 'Rope', qty: 1, containerId: 'bag' },
    { name: 'Torch', qty: 5, containerId: null },
  ],
  containers: [{ id: 'bag', name: 'Backpack', bagOfHolding: false }],
};
const base = initialGameState(c);
const [rope, torch] = c.equipment;

describe('objets ajoutés', () => {
  it('ajoute un objet des règles et un objet perso', () => {
    let s = addItem(base, { en: 'Rope', name: 'Corde', qty: 2, containerId: 'bag' });
    s = addItem(s, { name: '  Médaillon de Mère  ', note: 'Souvenir ' });
    s = addItem(s, { name: '   ' });
    expect(s.addedItems).toHaveLength(2);
    expect(s.addedItems![0]).toMatchObject({
      en: 'Rope',
      name: 'Corde',
      qty: 2,
      containerId: 'bag',
    });
    expect(s.addedItems![1]).toMatchObject({ name: 'Médaillon de Mère', qty: 1, note: 'Souvenir' });
    expect(s.addedItems![1]).not.toHaveProperty('en');
  });

  it('modifie, range et supprime', () => {
    let s = addItem(base, { name: 'Gemme' });
    const id = s.addedItems![0]!.id;
    s = updateAddedItem(s, id, { name: 'Rubis', qty: 3, containerId: 'bag', note: 'Volé' });
    expect(s.addedItems![0]).toMatchObject({
      name: 'Rubis',
      qty: 3,
      containerId: 'bag',
      note: 'Volé',
    });
    s = updateAddedItem(s, id, { qty: -4, note: '' });
    expect(s.addedItems![0]!.qty).toBe(0);
    expect(s.addedItems![0]).not.toHaveProperty('note');
    expect(removeAddedItem(s, id).addedItems).toHaveLength(0);
  });

  it('un contenant disparu au ré-import range l’objet « porté directement »', () => {
    const s = addItem(base, { name: 'Gemme', containerId: 'bag' });
    const withoutBag = { ...c, containers: [] };
    expect(reconcile(s, withoutBag).addedItems![0]!.containerId).toBeNull();
  });
});

describe('objets de Pathbuilder', () => {
  it('change la quantité et masque, puis revient à l’état d’origine', () => {
    let s = setItemQty(base, rope!, 3);
    expect(itemQty(s, rope!)).toBe(3);
    s = setItemHidden(s, torch!, true);
    expect(isHidden(s, torch!)).toBe(true);
    s = setItemQty(setItemHidden(s, torch!, false), rope!, 1);
    expect(s.itemOverrides).toEqual({});
  });

  it('oublie les modifications d’objets disparus au ré-import', () => {
    const s = setItemHidden(setItemQty(base, rope!, 3), torch!, true);
    const withoutTorch = { ...c, equipment: [rope!] };
    expect(Object.keys(reconcile(s, withoutTorch).itemOverrides!)).toEqual(['bag::Rope']);
  });

  it('survit à une sauvegarde', () => {
    let s = setItemHidden(setItemQty(base, rope!, 3), torch!, true);
    s = addItem(s, { name: 'Gemme', containerId: 'bag' });
    const restored = restoreState(JSON.parse(JSON.stringify(s)), c)!;
    expect(restored.itemOverrides).toEqual(s.itemOverrides);
    expect(restored.addedItems).toEqual(s.addedItems);
  });
});

describe('recherche d’objets', () => {
  const index = {
    rope: { id: 'Rope', name: 'Corde' },
    'healing potion (minor)': {
      id: 'Healing Potion (Minor)',
      name: 'Potion de guérison (mineure)',
    },
    'climbing kit': { id: 'Climbing Kit', name: 'Kit d’escalade' },
  };

  it('trouve en français, en anglais, sans accents ni ordre des mots', () => {
    expect(searchItemIndex(index, 'corde').map((h) => h.en)).toEqual(['Rope']);
    expect(searchItemIndex(index, 'ROPE').map((h) => h.en)).toEqual(['Rope']);
    expect(searchItemIndex(index, 'guerison potion').map((h) => h.en)).toEqual([
      'Healing Potion (Minor)',
    ]);
    expect(searchItemIndex(index, "kit d'esc").map((h) => h.fr)).toEqual(['Kit d’escalade']);
    expect(searchItemIndex(index, '  ')).toEqual([]);
  });
});
