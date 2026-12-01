import type { GameState } from './state.ts';
import { normalizeName } from '../details/packs.ts';

export const NOTE_CATEGORIES = [
  { key: 'session', label: 'Séance' },
  { key: 'gm', label: 'Infos du MJ' },
  { key: 'lore', label: 'Lore' },
  { key: 'npc', label: 'PNJ' },
  { key: 'place', label: 'Lieux' },
  { key: 'quest', label: 'Quêtes' },
  { key: 'misc', label: 'Divers' },
] as const;

export type NoteCategory = (typeof NOTE_CATEGORIES)[number]['key'];

export const isNoteCategory = (v: unknown): v is NoteCategory =>
  NOTE_CATEGORIES.some((c) => c.key === v);

/** Note de campagne du joueur (texte brut, jamais interprété comme HTML). */
export interface Note {
  id: string;
  title: string;
  body: string;
  category: NoteCategory;
  createdAt: string;
  updatedAt: string;
}

export type NoteDraft = Pick<Note, 'title' | 'body' | 'category'>;

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const touch = (s: GameState, notes: Note[]): GameState => ({
  ...s,
  notes,
  updatedAt: new Date().toISOString(),
});

const clean = (d: NoteDraft): NoteDraft => ({
  title: d.title.trim(),
  body: d.body.replace(/\s+$/, ''),
  category: isNoteCategory(d.category) ? d.category : 'misc',
});

/** Une note sans titre ni texte n'est pas enregistrée. */
export function addNote(s: GameState, draft: NoteDraft, now = new Date()): GameState {
  const d = clean(draft);
  if (!d.title && !d.body.trim()) return s;
  const at = now.toISOString();
  return touch(s, [...(s.notes ?? []), { id: newId(), ...d, createdAt: at, updatedAt: at }]);
}

export function updateNote(
  s: GameState,
  id: string,
  draft: NoteDraft,
  now = new Date(),
): GameState {
  const d = clean(draft);
  if (!d.title && !d.body.trim()) return s;
  return touch(
    s,
    (s.notes ?? []).map((n) => (n.id === id ? { ...n, ...d, updatedAt: now.toISOString() } : n)),
  );
}

export function removeNote(s: GameState, id: string): GameState {
  return touch(
    s,
    (s.notes ?? []).filter((n) => n.id !== id),
  );
}

/** Notes filtrées (catégorie, mots cherchés dans le titre et le texte), plus récentes d'abord. */
export function filterNotes(
  notes: Note[],
  { category, query }: { category?: NoteCategory | null; query?: string },
): Note[] {
  const words = normalizeName(query ?? '')
    .split(/\s+/)
    .filter(Boolean);
  return notes
    .filter((n) => !category || n.category === category)
    .filter((n) => {
      if (!words.length) return true;
      const text = normalizeName(`${n.title} ${n.body}`);
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
