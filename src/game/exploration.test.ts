import { describe, expect, it } from 'vitest';
import flacon from '../../fixtures/flacon.json';
import { parsePathbuilder } from '../pathbuilder/parse.ts';
import { initialGameState, reconcile } from './state.ts';
import { restoreState } from './backup.ts';
import {
  initiativeSkill,
  setExplorationActivity,
  SKILL_EXPLORATION,
  TRAVEL_ACTIVITIES,
} from './exploration.ts';

const r = parsePathbuilder(flacon);
if (!r.ok) throw new Error(r.error);
const base = initialGameState(r.character);

describe('activités d’exploration', () => {
  it('initiative en Discrétion pour Échapper aux regards, sinon en Perception', () => {
    expect(initiativeSkill('Avoid Notice')).toBe('stealth');
    expect(initiativeSkill('Search')).toBe('perception');
    expect(initiativeSkill(undefined)).toBe('perception');
  });

  it('choisit, change et retire l’activité en cours', () => {
    let s = setExplorationActivity(base, 'Search');
    expect(s.explorationActivity).toBe('Search');
    s = setExplorationActivity(s, 'Inconnue');
    expect(s).not.toHaveProperty('explorationActivity');
    s = setExplorationActivity(setExplorationActivity(s, 'Scout'), null);
    expect(s).not.toHaveProperty('explorationActivity');
  });

  it('survit à un ré-import et à une sauvegarde', () => {
    const s = setExplorationActivity(base, 'Avoid Notice');
    expect(reconcile(s, r.character).explorationActivity).toBe('Avoid Notice');
    const restored = restoreState(JSON.parse(JSON.stringify(s)), r.character);
    expect(restored?.explorationActivity).toBe('Avoid Notice');
    expect(restoreState(JSON.parse(JSON.stringify(base)), r.character)).not.toHaveProperty(
      'explorationActivity',
    );
  });

  it('aucun doublon dans les tableaux', () => {
    const names = [...TRAVEL_ACTIVITIES, ...SKILL_EXPLORATION].map((a) => a.en);
    expect(new Set(names).size).toBe(names.length);
  });
});
