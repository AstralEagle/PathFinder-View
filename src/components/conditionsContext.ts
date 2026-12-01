import { createContext, useCallback, useContext } from 'react';
import {
  conditionAdjustment,
  type ActiveCondition,
  type Adjustment,
  type Target,
} from '../rules/conditions.ts';

/** États actifs du personnage affiché (fournis par la fiche). */
export const ConditionsContext = createContext<ActiveCondition[]>([]);

export const useActiveConditions = () => useContext(ConditionsContext);

/** Calcule le malus des états actifs sur un test ou un DD. */
export function useAdjust(): (t: Target) => Adjustment {
  const active = useActiveConditions();
  return useCallback((t: Target) => conditionAdjustment(active, t), [active]);
}

/** Note affichée quand on ignore la caractéristique d'une arme. */
export const UNKNOWN_WEAPON_ABILITY =
  'Caractéristique de l’arme inconnue (Force et Dextérité donnent le même bonus) : Maladroit et Affaibli ne sont pas appliqués.';
