import type { SkillKey } from '../rules/character.ts';
import type { GameState } from './state.ts';

/** Compétence utilisée pour un test : une compétence ou la Perception. */
export type CheckKey = SkillKey | 'perception';

/**
 * Activité d'exploration (règles Remaster).
 * `en` : nom anglais (clé des sources et des descriptions).
 * `fr` : seulement quand le dictionnaire général donnerait un autre sens
 *        (« Scout » y est l'archétype Éclaireur ; l'activité s'appelle « Reconnaître » chez Pathfinder-fr).
 * `summary` : résumé maison, pas le texte des règles (la description complète s'ouvre au toucher).
 */
export interface ExplorationActivity {
  en: string;
  fr?: string;
  summary: string;
  /** Compétences utilisables pour l'activité (vide : aucun test). */
  skills: CheckKey[];
  /** Rang « qualifié » requis dans la compétence. */
  trained?: boolean;
}

/** Activités que l'on fait en se déplaçant ; elles décident du jet d'initiative. */
export const TRAVEL_ACTIVITIES: ExplorationActivity[] = [
  {
    en: 'Avoid Notice',
    summary: 'Avancer discrètement. Initiative en Discrétion.',
    skills: ['stealth'],
  },
  { en: 'Defend', summary: 'Avancer bouclier levé, prêt au combat.', skills: [] },
  {
    en: 'Detect Magic',
    summary: 'Relancer en continu un sort de détection de la magie.',
    skills: [],
  },
  {
    en: 'Follow the Expert',
    summary: 'Suivre un allié doué pour profiter de son aide dans une compétence.',
    skills: [],
  },
  { en: 'Hustle', summary: 'Avancer deux fois plus vite, pendant un temps limité.', skills: [] },
  {
    en: 'Investigate',
    summary: 'Étudier les lieux en chemin (Se souvenir, en secret).',
    skills: [],
  },
  { en: 'Repeat a Spell', summary: 'Relancer le même sort encore et encore.', skills: [] },
  {
    en: 'Scout',
    fr: 'Reconnaître',
    summary: 'Ouvrir la marche : +1 à l’initiative de tout le groupe.',
    skills: [],
  },
  {
    en: 'Search',
    summary: 'Chercher pièges, passages secrets et objets cachés (tests secrets).',
    skills: ['perception'],
  },
];

/** Autres activités d'exploration, liées à une compétence (soins, enquête, réparation…). */
export const SKILL_EXPLORATION: ExplorationActivity[] = [
  {
    en: 'Borrow an Arcane Spell',
    summary: 'Préparer un sort tiré du grimoire d’un autre.',
    skills: ['arcana'],
    trained: true,
  },
  { en: 'Coerce', summary: 'Obtenir quelque chose par la menace.', skills: ['intimidation'] },
  {
    en: 'Cover Tracks',
    summary: 'Effacer ses traces en avançant.',
    skills: ['survival'],
    trained: true,
  },
  {
    en: 'Decipher Writing',
    summary: 'Comprendre un texte codé, ancien ou technique.',
    skills: ['arcana', 'occultism', 'religion', 'society'],
    trained: true,
  },
  {
    en: 'Gather Information',
    summary: 'Interroger les gens pour obtenir des rumeurs.',
    skills: ['diplomacy'],
  },
  {
    en: 'Identify Alchemy',
    summary: 'Reconnaître un objet alchimique.',
    skills: ['crafting'],
    trained: true,
  },
  {
    en: 'Identify Magic',
    summary: 'Reconnaître un objet ou un effet magique.',
    skills: ['arcana', 'nature', 'occultism', 'religion'],
    trained: true,
  },
  { en: 'Impersonate', summary: 'Se faire passer pour quelqu’un d’autre.', skills: ['deception'] },
  {
    en: 'Learn a Spell',
    summary: 'Ajouter un sort à son répertoire ou grimoire.',
    skills: ['arcana', 'nature', 'occultism', 'religion'],
    trained: true,
  },
  {
    en: 'Make an Impression',
    summary: 'Améliorer l’attitude de quelqu’un envers vous.',
    skills: ['diplomacy'],
  },
  { en: 'Refocus', summary: 'Récupérer un point de focalisation.', skills: [] },
  { en: 'Repair', summary: 'Réparer un objet endommagé.', skills: ['crafting'] },
  { en: 'Sense Direction', summary: 'Retrouver son chemin, s’orienter.', skills: ['survival'] },
  {
    en: 'Squeeze',
    summary: 'Passer par un espace très étroit.',
    skills: ['acrobatics'],
    trained: true,
  },
  { en: 'Track', summary: 'Suivre des traces.', skills: ['survival'], trained: true },
  {
    en: 'Treat Wounds',
    summary: 'Soigner les blessures après un combat.',
    skills: ['medicine'],
    trained: true,
  },
];

/** Compétence du jet d'initiative selon l'activité choisie (Perception par défaut). */
export function initiativeSkill(activity: string | undefined): CheckKey {
  return activity === 'Avoid Notice' ? 'stealth' : 'perception';
}

/** Activité de déplacement choisie (nom anglais), ou rien. */
export function setExplorationActivity(s: GameState, en: string | null): GameState {
  const next: GameState = { ...s, updatedAt: new Date().toISOString() };
  if (en && TRAVEL_ACTIVITIES.some((a) => a.en === en)) next.explorationActivity = en;
  else delete next.explorationActivity;
  return next;
}
