import type { Character, EquipmentItem } from '../pathbuilder/model.ts';
import type { GameState } from './state.ts';

/**
 * Objet ajouté dans l'appli.
 * - Objet existant : `en` = nom anglais (clé des traductions et descriptions).
 * - Objet perso : pas de `en`, seulement `name` (saisi par le joueur).
 */
export interface AddedItem {
  id: string;
  en?: string;
  name: string;
  qty: number;
  /** Contenant de Pathbuilder, ou null si porté directement. */
  containerId: string | null;
  note?: string;
}

/** Modification d'un objet de Pathbuilder : quantité changée ou objet masqué (vendu, perdu…). */
export interface ItemOverride {
  qty?: number;
  hidden?: boolean;
}

/** Clé d'un objet de Pathbuilder : contenant + nom. */
export function itemKey(e: EquipmentItem): string {
  return `${e.containerId ?? ''}::${e.name}`;
}

const touch = (s: GameState, patch: Partial<GameState>): GameState => ({
  ...s,
  ...patch,
  updatedAt: new Date().toISOString(),
});

const int = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0);

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// --- Objets ajoutés ---

export function addItem(
  s: GameState,
  item: { en?: string; name: string; qty?: number; containerId?: string | null; note?: string },
): GameState {
  const name = item.name.trim();
  if (!name) return s;
  const added: AddedItem = {
    id: newId(),
    name,
    qty: Math.max(1, int(item.qty ?? 1)),
    containerId: item.containerId ?? null,
  };
  if (item.en?.trim()) added.en = item.en.trim();
  if (item.note?.trim()) added.note = item.note.trim();
  return touch(s, { addedItems: [...(s.addedItems ?? []), added] });
}

export function updateAddedItem(
  s: GameState,
  id: string,
  patch: Partial<Pick<AddedItem, 'name' | 'qty' | 'containerId' | 'note'>>,
): GameState {
  return touch(s, {
    addedItems: (s.addedItems ?? []).map((a) => {
      if (a.id !== id) return a;
      const next: AddedItem = { ...a };
      if (patch.name !== undefined && patch.name.trim()) next.name = patch.name.trim();
      if (patch.qty !== undefined) next.qty = int(patch.qty);
      if (patch.containerId !== undefined) next.containerId = patch.containerId;
      if (patch.note !== undefined) {
        if (patch.note.trim()) next.note = patch.note.trim();
        else delete next.note;
      }
      return next;
    }),
  });
}

export function removeAddedItem(s: GameState, id: string): GameState {
  return touch(s, { addedItems: (s.addedItems ?? []).filter((a) => a.id !== id) });
}

// --- Objets de Pathbuilder ---

function setOverride(s: GameState, key: string, o: ItemOverride): GameState {
  const all = { ...(s.itemOverrides ?? {}) };
  if (o.qty === undefined && !o.hidden) delete all[key];
  else all[key] = o;
  return touch(s, { itemOverrides: all });
}

/** Quantité affichée d'un objet de Pathbuilder (hors consommables suivis à part). */
export function itemQty(s: GameState, e: EquipmentItem): number {
  return s.itemOverrides?.[itemKey(e)]?.qty ?? e.qty;
}

export function isHidden(s: GameState, e: EquipmentItem): boolean {
  return s.itemOverrides?.[itemKey(e)]?.hidden === true;
}

export function setItemQty(s: GameState, e: EquipmentItem, qty: number): GameState {
  const o = s.itemOverrides?.[itemKey(e)] ?? {};
  const q = int(qty);
  const next: ItemOverride = { ...o };
  if (q === e.qty) delete next.qty;
  else next.qty = q;
  return setOverride(s, itemKey(e), next);
}

export function setItemHidden(s: GameState, e: EquipmentItem, hidden: boolean): GameState {
  const next: ItemOverride = { ...(s.itemOverrides?.[itemKey(e)] ?? {}) };
  if (hidden) next.hidden = true;
  else delete next.hidden;
  return setOverride(s, itemKey(e), next);
}

/**
 * Après un ré-import : oublie les modifications d'objets qui n'existent plus,
 * et range « porté directement » les objets ajoutés dont le contenant a disparu.
 */
export function reconcileItems(s: GameState, c: Character): GameState {
  let next = s;
  if (s.itemOverrides) {
    const keys = new Set(c.equipment.map(itemKey));
    const kept = Object.fromEntries(Object.entries(s.itemOverrides).filter(([k]) => keys.has(k)));
    next = { ...next, itemOverrides: kept };
  }
  if (s.addedItems) {
    const ids = new Set(c.containers.map((ct) => ct.id));
    next = {
      ...next,
      addedItems: s.addedItems.map((a) =>
        a.containerId !== null && !ids.has(a.containerId) ? { ...a, containerId: null } : a,
      ),
    };
  }
  return next;
}
