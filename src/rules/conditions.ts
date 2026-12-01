/**
 * États (conditions) des règles Remaster et leurs effets chiffrés sur la fiche.
 * Noms français : module Pathfinder-fr (pf2e.conditionitems). Résumés : rédigés pour l'appli,
 * la description complète s'ouvre au toucher.
 *
 * Règles d'empilement : les malus de même type ne se cumulent pas ; seul le plus fort
 * malus de statut et le plus fort malus de circonstances comptent.
 */
import type { AbilityKey } from '../pathbuilder/model.ts';
import type { SaveKey } from './character.ts';

/** Ce que l'on calcule : un test ou un DD de la fiche. */
export interface Target {
  kind: 'ac' | 'save' | 'perception' | 'skill' | 'attack' | 'classdc';
  /** Caractéristique utilisée (null si inconnue, ex. arme ambiguë). */
  ability: AbilityKey | null;
  save?: SaveKey;
}

export type PenaltyType = 'status' | 'circumstance';

interface Effect {
  type: PenaltyType;
  /** Montant fixe, ou 'value' : l'intensité de l'état. */
  amount: number | 'value';
  applies: (t: Target) => boolean;
}

export interface ConditionDef {
  key: string;
  /** Nom anglais (Remaster). */
  en: string;
  /** Nom français (Pathfinder-fr). */
  fr: string;
  /** Clé de la description chez Pathfinder-fr, si elle diffère de `en`. */
  detailEn?: string;
  /** L'état a une intensité (Stupéfié 2…). */
  valued: boolean;
  summary: string;
  effects?: Effect[];
  /** États inclus (ex. À terre → Pris au dépourvu). */
  implies?: { key: string; value?: number }[];
  /** Réduction des PV max : niveau (min 1) × intensité. */
  drainsHp?: boolean;
}

const all = () => true;
const ability =
  (...keys: AbilityKey[]) =>
  (t: Target) =>
    t.ability !== null && keys.includes(t.ability);

export const CONDITIONS: ConditionDef[] = [
  {
    key: 'clumsy',
    en: 'Clumsy',
    fr: 'Maladroit',
    valued: true,
    summary: 'Malus aux tests et DD de Dextérité : CA, Réflexes, attaques à distance, Acrobaties…',
    effects: [
      { type: 'status', amount: 'value', applies: (t) => ability('dex')(t) || t.kind === 'ac' },
    ],
  },
  {
    key: 'drained',
    en: 'Drained',
    fr: 'Drainé',
    valued: true,
    summary: 'Malus aux tests de Constitution (Vigueur) ; PV max réduits de niveau × intensité.',
    effects: [{ type: 'status', amount: 'value', applies: ability('con') }],
    drainsHp: true,
  },
  {
    key: 'enfeebled',
    en: 'Enfeebled',
    fr: 'Affaibli',
    valued: true,
    summary: 'Malus aux jets de Force : attaques et dégâts de Force, Athlétisme.',
    effects: [{ type: 'status', amount: 'value', applies: ability('str') }],
  },
  {
    key: 'stupefied',
    en: 'Stupefied',
    fr: 'Stupéfié',
    valued: true,
    summary:
      'Malus aux tests et DD d’Int, Sag et Cha : Volonté, Perception, sorts… Lancer un sort demande un test nu DD 5 + intensité.',
    effects: [{ type: 'status', amount: 'value', applies: ability('int', 'wis', 'cha') }],
  },
  {
    key: 'frightened',
    en: 'Frightened',
    fr: 'Effrayé',
    valued: true,
    summary: 'Malus à tous les tests et DD. Baisse de 1 à la fin de chacun de vos tours.',
    effects: [{ type: 'status', amount: 'value', applies: all }],
  },
  {
    key: 'sickened',
    en: 'Sickened',
    fr: 'Malade',
    valued: true,
    summary:
      'Malus à tous les tests et DD ; impossible de boire une potion. Vomir (1 action) pour le réduire.',
    effects: [{ type: 'status', amount: 'value', applies: all }],
  },
  {
    key: 'off-guard',
    en: 'Off-Guard',
    fr: 'Pris au dépourvu',
    detailEn: 'Flat-Footed',
    valued: false,
    summary: '−2 (circonstances) à la CA.',
    effects: [{ type: 'circumstance', amount: 2, applies: (t) => t.kind === 'ac' }],
  },
  {
    key: 'fatigued',
    en: 'Fatigued',
    fr: 'Fatigué',
    valued: false,
    summary: '−1 à la CA et aux jets de sauvegarde ; pas d’activité d’exploration.',
    effects: [{ type: 'status', amount: 1, applies: (t) => t.kind === 'ac' || t.kind === 'save' }],
  },
  {
    key: 'fascinated',
    en: 'Fascinated',
    fr: 'Fasciné',
    valued: false,
    summary: '−2 à la Perception et aux compétences ; pas d’action de concentration sans lien.',
    effects: [
      { type: 'status', amount: 2, applies: (t) => t.kind === 'perception' || t.kind === 'skill' },
    ],
  },
  {
    key: 'blinded',
    en: 'Blinded',
    fr: 'Aveuglé',
    valued: false,
    summary: 'Vous ne voyez rien : −4 à la Perception (si la vue est votre seul sens précis).',
    effects: [{ type: 'status', amount: 4, applies: (t) => t.kind === 'perception' }],
  },
  {
    key: 'prone',
    en: 'Prone',
    fr: 'À terre',
    valued: false,
    summary: 'Pris au dépourvu et −2 (circonstances) aux attaques. Ramper ou se relever.',
    effects: [{ type: 'circumstance', amount: 2, applies: (t) => t.kind === 'attack' }],
    implies: [{ key: 'off-guard' }],
  },
  {
    key: 'grabbed',
    en: 'Grabbed',
    fr: 'Agrippé/empoigné',
    valued: false,
    summary: 'Pris au dépourvu et immobilisé ; test nu DD 5 pour une action de manipulation.',
    implies: [{ key: 'off-guard' }, { key: 'immobilized' }],
  },
  {
    key: 'restrained',
    en: 'Restrained',
    fr: 'Entravé',
    valued: false,
    summary: 'Pris au dépourvu et immobilisé ; ni attaque ni manipulation (sauf s’échapper).',
    implies: [{ key: 'off-guard' }, { key: 'immobilized' }],
  },
  {
    key: 'paralyzed',
    en: 'Paralyzed',
    fr: 'Paralysé',
    valued: false,
    summary: 'Pris au dépourvu ; seules les actions purement mentales restent possibles.',
    implies: [{ key: 'off-guard' }],
  },
  {
    key: 'unconscious',
    en: 'Unconscious',
    fr: 'Inconscient',
    valued: false,
    summary: '−4 à la CA, à la Perception et aux Réflexes ; aveuglé et pris au dépourvu.',
    effects: [
      {
        type: 'status',
        amount: 4,
        applies: (t) => t.kind === 'ac' || t.kind === 'perception' || t.save === 'reflex',
      },
    ],
    implies: [{ key: 'blinded' }, { key: 'off-guard' }],
  },
  {
    key: 'dying',
    en: 'Dying',
    fr: 'Mourant',
    valued: true,
    summary: 'Inconscient ; test de récupération à chaque tour. Mort à Mourant 4 (moins Condamné).',
    implies: [{ key: 'unconscious' }],
  },
  {
    key: 'wounded',
    en: 'Wounded',
    fr: 'Blessé',
    valued: true,
    summary: 'S’ajoute à l’intensité de Mourant si vous tombez à nouveau.',
  },
  {
    key: 'doomed',
    en: 'Doomed',
    fr: 'Condamné',
    valued: true,
    summary: 'Vous mourez à un Mourant plus bas. Baisse de 1 par nuit de repos.',
  },
  {
    key: 'confused',
    en: 'Confused',
    fr: 'Confus',
    valued: false,
    summary: 'Pris au dépourvu ; vous attaquez au hasard. Test nu DD 11 quand vous êtes blessé.',
    implies: [{ key: 'off-guard' }],
  },
  {
    key: 'encumbered',
    en: 'Encumbered',
    fr: 'Surchargé',
    valued: false,
    summary: 'Maladroit 1 et −3 m à toutes vos Vitesses.',
    implies: [{ key: 'clumsy', value: 1 }],
  },
  {
    key: 'slowed',
    en: 'Slowed',
    fr: 'Ralenti',
    valued: true,
    summary: 'Vous perdez autant d’actions que l’intensité au début de votre tour.',
  },
  {
    key: 'stunned',
    en: 'Stunned',
    fr: 'Étourdi',
    valued: true,
    summary: 'Vous perdez des actions jusqu’à épuiser l’intensité.',
  },
  {
    key: 'quickened',
    en: 'Quickened',
    fr: 'Accéléré',
    valued: false,
    summary: 'Une action supplémentaire par tour (usage souvent limité).',
  },
  {
    key: 'immobilized',
    en: 'Immobilized',
    fr: 'Immobilisé',
    valued: false,
    summary: 'Aucune action de déplacement.',
  },
  {
    key: 'deafened',
    en: 'Deafened',
    fr: 'Sourd',
    valued: false,
    summary:
      '−2 à la Perception pour l’initiative et les tests liés au son ; actions audibles : test nu DD 5.',
  },
  {
    key: 'dazzled',
    en: 'Dazzled',
    fr: 'Ébloui',
    valued: false,
    summary:
      'Si la vue est votre seul sens précis, tout vous est masqué (test nu DD 5 pour cibler).',
  },
  {
    key: 'fleeing',
    en: 'Fleeing',
    fr: 'En fuite',
    valued: false,
    summary: 'Toutes vos actions servent à fuir la source de l’état.',
  },
  {
    key: 'controlled',
    en: 'Controlled',
    fr: 'Contrôlé',
    valued: false,
    summary: 'Quelqu’un d’autre décide de vos actions.',
  },
  {
    key: 'invisible',
    en: 'Invisible',
    fr: 'Invisible',
    valued: false,
    summary: 'Non détecté par tous, tant qu’on ne vous trouve pas.',
  },
  {
    key: 'persistent-damage',
    en: 'Persistent Damage',
    fr: 'Dégâts persistants',
    valued: false,
    summary:
      'Dégâts à la fin de chaque tour ; test nu DD 15 pour y mettre fin. Notez le type et les dés.',
  },
  {
    key: 'petrified',
    en: 'Petrified',
    fr: 'Pétrifié',
    valued: false,
    summary: 'Changé en pierre : aucune action.',
  },
];

export const CONDITION_BY_KEY: Record<string, ConditionDef> = Object.fromEntries(
  CONDITIONS.map((c) => [c.key, c]),
);

export interface ActiveCondition {
  key: string;
  /** Intensité (états à intensité seulement). */
  value?: number;
  /** Durée ou précision libre (« 2 jours », « 1d6 feu »…). */
  note?: string;
}

/** Un état en vigueur, direct ou inclus par un autre (via). */
export interface EffectiveCondition {
  def: ConditionDef;
  value: number;
  via?: ConditionDef;
}

/** États actifs + états inclus ; pour un même état, la plus forte intensité l'emporte. */
export function effectiveConditions(active: ActiveCondition[]): EffectiveCondition[] {
  const out = new Map<string, EffectiveCondition>();
  const add = (key: string, value: number, via?: ConditionDef, depth = 0) => {
    const def = CONDITION_BY_KEY[key];
    if (!def || depth > 3) return;
    const prev = out.get(key);
    if (!prev || value > prev.value || (prev.via && !via && value >= prev.value)) {
      out.set(key, via ? { def, value, via } : { def, value });
    }
    for (const imp of def.implies ?? []) add(imp.key, imp.value ?? 1, via ?? def, depth + 1);
  };
  for (const a of active) {
    const def = CONDITION_BY_KEY[a.key];
    if (!def) continue;
    add(a.key, def.valued ? Math.max(1, a.value ?? 1) : 1);
  }
  return [...out.values()];
}

export interface Reason {
  def: ConditionDef;
  value: number;
  via?: ConditionDef;
  type: PenaltyType;
  /** Malus (valeur positive). */
  amount: number;
  /** false : malus du même type plus faible ou égal, non cumulé. */
  counted: boolean;
}

export interface Adjustment {
  /** À ajouter à la valeur de base (négatif ou 0). */
  total: number;
  reasons: Reason[];
}

export const NO_ADJUSTMENT: Adjustment = { total: 0, reasons: [] };

/** Malus des états sur un test ou un DD. */
export function conditionAdjustment(active: ActiveCondition[], t: Target): Adjustment {
  const reasons: Reason[] = [];
  for (const e of effectiveConditions(active)) {
    for (const fx of e.def.effects ?? []) {
      if (!fx.applies(t)) continue;
      const amount = fx.amount === 'value' ? e.value : fx.amount;
      if (amount > 0) reasons.push({ ...e, type: fx.type, amount, counted: false });
    }
  }
  let total = 0;
  for (const type of ['status', 'circumstance'] as const) {
    const ofType = reasons.filter((r) => r.type === type);
    if (!ofType.length) continue;
    const best = ofType.reduce((a, b) => (b.amount > a.amount ? b : a));
    best.counted = true;
    total -= best.amount;
  }
  return { total, reasons };
}

/** Réduction des PV max (Drainé : niveau, minimum 1, × intensité). */
export function hpMaxReduction(active: ActiveCondition[], level: number): Adjustment {
  const drained = effectiveConditions(active).find((e) => e.def.drainsHp);
  if (!drained) return NO_ADJUSTMENT;
  const amount = Math.max(1, level) * drained.value;
  return {
    total: -amount,
    reasons: [{ ...drained, type: 'status', amount, counted: true }],
  };
}
