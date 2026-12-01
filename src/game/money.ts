import type { Character, Money } from '../pathbuilder/model.ts';
import type { GameState } from './state.ts';

/** Valeur de chaque pièce en pièces de cuivre. */
export const COIN_VALUE: Money = { cp: 1, sp: 10, gp: 100, pp: 1000 };

/** Pièces de la plus petite à la plus grande. */
export const COINS = ['cp', 'sp', 'gp', 'pp'] as const;
export type Coin = (typeof COINS)[number];

export const COIN_LABEL: Record<Coin, string> = { pp: 'pp', gp: 'po', sp: 'pa', cp: 'pc' };

export const ZERO: Money = { cp: 0, sp: 0, gp: 0, pp: 0 };

const int = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0);

export function cleanMoney(m: Partial<Money>): Money {
  return { cp: int(m.cp ?? 0), sp: int(m.sp ?? 0), gp: int(m.gp ?? 0), pp: int(m.pp ?? 0) };
}

export function toCopper(m: Money): number {
  return COINS.reduce((n, c) => n + m[c] * COIN_VALUE[c], 0);
}

export function sameMoney(a: Money, b: Money): boolean {
  return COINS.every((c) => a[c] === b[c]);
}

export function isZero(m: Money): boolean {
  return toCopper(m) === 0;
}

/** Gain : chaque pièce s'ajoute telle quelle (pas de conversion). */
export function addMoney(m: Money, gain: Money): Money {
  return cleanMoney({
    cp: m.cp + gain.cp,
    sp: m.sp + gain.sp,
    gp: m.gp + gain.gp,
    pp: m.pp + gain.pp,
  });
}

/**
 * Dépense en faisant la monnaie : on retire chaque pièce demandée, puis
 * 1. une pièce manquante est prise en cassant une pièce plus grande (1 po → 10 pa) ;
 * 2. s'il manque encore des grosses pièces, on les paie avec des petites (10 pa → 1 po).
 * Les autres pièces restent intactes. Renvoie null si l'argent ne suffit pas.
 */
export function spendMoney(m: Money, cost: Money): Money | null {
  if (toCopper(cost) > toCopper(m)) return null;
  const r: Money = {
    cp: m.cp - cost.cp,
    sp: m.sp - cost.sp,
    gp: m.gp - cost.gp,
    pp: m.pp - cost.pp,
  };

  // 1. Casser des pièces plus grandes, de la plus petite à la plus grande.
  for (let i = 0; i < COINS.length - 1; i++) {
    const c = COINS[i]!;
    const up = COINS[i + 1]!;
    if (r[c] < 0) {
      const broken = Math.ceil(-r[c] / 10);
      r[up] -= broken;
      r[c] += broken * 10;
    }
  }
  // 2. Payer les grosses pièces manquantes avec des petites.
  for (let i = COINS.length - 1; i > 0; i--) {
    const c = COINS[i]!;
    const down = COINS[i - 1]!;
    if (r[c] < 0) {
      r[down] += r[c] * 10;
      r[c] = 0;
    }
  }
  return r.cp < 0 ? null : r;
}

/** « 3 po 5 pa », « 0 po » si vide. */
export function formatMoney(m: Money): string {
  const parts = [...COINS]
    .reverse()
    .filter((c) => m[c] > 0)
    .map((c) => `${m[c]} ${COIN_LABEL[c]}`);
  return parts.length ? parts.join(' ') : '0 po';
}

// --- État de jeu ---

/** Argent actuel : celui suivi dans l'appli, sinon celui de Pathbuilder. */
export function currentMoney(s: GameState, c: Character): Money {
  return s.money ?? c.money;
}

/**
 * Enregistre l'argent suivi. `moneyBase` retient l'argent de Pathbuilder à ce moment :
 * si un ré-import apporte un autre montant, c'est celui de Pathbuilder qui l'emporte.
 */
export function setMoney(s: GameState, c: Character, m: Money): GameState {
  return {
    ...s,
    money: cleanMoney(m),
    moneyBase: cleanMoney(c.money),
    updatedAt: new Date().toISOString(),
  };
}

/** Après un ré-import : on oublie l'argent suivi si celui de Pathbuilder a changé. */
export function reconcileMoney(s: GameState, c: Character): GameState {
  if (!s.money) return s;
  if (s.moneyBase && sameMoney(s.moneyBase, c.money)) return s;
  const next = { ...s };
  delete next.money;
  delete next.moneyBase;
  return next;
}
