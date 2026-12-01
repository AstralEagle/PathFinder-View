import { describe, expect, it } from 'vitest';
import flacon from '../../fixtures/flacon.json';
import { parsePathbuilder } from '../pathbuilder/parse.ts';
import { initialGameState, reconcile } from './state.ts';
import { restoreState } from './backup.ts';
import { addNote, filterNotes, removeNote, updateNote, type NoteDraft } from './notes.ts';

const r = parsePathbuilder(flacon);
if (!r.ok) throw new Error(r.error);
const base = initialGameState(r.character);

const d = (
  title: string,
  body: string,
  category: NoteDraft['category'] = 'session',
): NoteDraft => ({
  title,
  body,
  category,
});

let s = addNote(base, d('Séance 1', 'La crypte sous le temple.'), new Date('2026-11-01'));
s = addNote(s, d('Vieux Gorm', 'Forgeron, sait où est l’épée.', 'npc'), new Date('2026-11-08'));
s = addNote(s, d('', 'Le culte du Dragon Rouge est actif à Otari.', 'gm'), new Date('2026-11-15'));

describe('notes de campagne', () => {
  it('ajoute les notes, ignore une note vide', () => {
    expect(s.notes).toHaveLength(3);
    expect(addNote(s, d('  ', '  \n ')).notes).toHaveLength(3);
  });

  it('trie les plus récentes d’abord, filtre par catégorie et par mots (sans accents)', () => {
    expect(filterNotes(s.notes!, {}).map((n) => n.category)).toEqual(['gm', 'npc', 'session']);
    expect(filterNotes(s.notes!, { category: 'npc' })).toHaveLength(1);
    expect(filterNotes(s.notes!, { query: 'epee forgeron' }).map((n) => n.title)).toEqual([
      'Vieux Gorm',
    ]);
    expect(filterNotes(s.notes!, { query: 'otari', category: 'session' })).toHaveLength(0);
  });

  it('modifie et supprime', () => {
    const id = s.notes![0]!.id;
    const edited = updateNote(s, id, d('Séance 1 : la crypte', 'Texte revu', 'lore'));
    expect(edited.notes![0]).toMatchObject({ title: 'Séance 1 : la crypte', category: 'lore' });
    expect(edited.notes![0]!.createdAt).toBe(s.notes![0]!.createdAt);
    expect(removeNote(edited, id).notes).toHaveLength(2);
  });

  it('survit à un ré-import et à une sauvegarde', () => {
    expect(reconcile(s, r.character).notes).toEqual(s.notes);
    const restored = restoreState(JSON.parse(JSON.stringify(s)), r.character)!;
    expect(restored.notes).toEqual(s.notes);
  });

  it('relit une sauvegarde abîmée sans planter', () => {
    const restored = restoreState(
      {
        ...JSON.parse(JSON.stringify(base)),
        notes: [{ title: 'Ok', category: 'inconnue' }, { body: '' }, 'texte', null],
      },
      r.character,
    )!;
    expect(restored.notes).toHaveLength(1);
    expect(restored.notes![0]).toMatchObject({ title: 'Ok', body: '', category: 'misc' });
  });
});
