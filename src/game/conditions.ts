import { CONDITION_BY_KEY, type ActiveCondition } from '../rules/conditions.ts';
import type { GameState } from './state.ts';

/** Affliction suivie par stade (maladie, poison, malédiction…). */
export interface Affliction {
  id: string;
  name: string;
  /** Stade actuel (1 et plus). */
  stage: number;
  /** DD du jet de sauvegarde, s'il est connu. */
  dc?: number;
  /** Effets du stade, durée, prochain jet… */
  note?: string;
}

const MAX_VALUE = 9;

const touch = (s: GameState, patch: Partial<GameState>): GameState => ({
  ...s,
  ...patch,
  updatedAt: new Date().toISOString(),
});

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(n) ? Math.trunc(n) : min));

// --- États ---

/** Ajoute un état (ou augmente son intensité s'il est déjà actif). */
export function addCondition(s: GameState, key: string, value = 1, note?: string): GameState {
  const def = CONDITION_BY_KEY[key];
  if (!def) return s;
  const list = s.conditions ?? [];
  const existing = list.find((c) => c.key === key);
  if (existing) {
    return def.valued ? setConditionValue(s, key, Math.max(existing.value ?? 1, value)) : s;
  }
  const added: ActiveCondition = { key };
  if (def.valued) added.value = clamp(value, 1, MAX_VALUE);
  if (note?.trim()) added.note = note.trim();
  return touch(s, { conditions: [...list, added] });
}

/** Change l'intensité ; à 0, l'état est retiré. */
export function setConditionValue(s: GameState, key: string, value: number): GameState {
  if (value <= 0) return removeCondition(s, key);
  return touch(s, {
    conditions: (s.conditions ?? []).map((c) =>
      c.key === key ? { ...c, value: clamp(value, 1, MAX_VALUE) } : c,
    ),
  });
}

export function setConditionNote(s: GameState, key: string, note: string): GameState {
  return touch(s, {
    conditions: (s.conditions ?? []).map((c) => {
      if (c.key !== key) return c;
      const next = { ...c };
      if (note.trim()) next.note = note.trim();
      else delete next.note;
      return next;
    }),
  });
}

export function removeCondition(s: GameState, key: string): GameState {
  return touch(s, { conditions: (s.conditions ?? []).filter((c) => c.key !== key) });
}

export function clearConditions(s: GameState): GameState {
  return touch(s, { conditions: [] });
}

// --- Afflictions ---

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function addAffliction(
  s: GameState,
  a: { name: string; stage?: number; dc?: number | null; note?: string },
): GameState {
  const name = a.name.trim();
  if (!name) return s;
  const added: Affliction = { id: newId(), name, stage: clamp(a.stage ?? 1, 1, 20) };
  if (a.dc && a.dc > 0) added.dc = Math.trunc(a.dc);
  if (a.note?.trim()) added.note = a.note.trim();
  return touch(s, { afflictions: [...(s.afflictions ?? []), added] });
}

export function updateAffliction(
  s: GameState,
  id: string,
  patch: { name?: string; stage?: number; dc?: number | null; note?: string },
): GameState {
  return touch(s, {
    afflictions: (s.afflictions ?? []).map((a) => {
      if (a.id !== id) return a;
      const next: Affliction = { ...a };
      if (patch.name?.trim()) next.name = patch.name.trim();
      if (patch.stage !== undefined) next.stage = clamp(patch.stage, 1, 20);
      if (patch.dc !== undefined) {
        if (patch.dc && patch.dc > 0) next.dc = Math.trunc(patch.dc);
        else delete next.dc;
      }
      if (patch.note !== undefined) {
        if (patch.note.trim()) next.note = patch.note.trim();
        else delete next.note;
      }
      return next;
    }),
  });
}

export function removeAffliction(s: GameState, id: string): GameState {
  return touch(s, { afflictions: (s.afflictions ?? []).filter((a) => a.id !== id) });
}
