import { useMemo } from 'react';
import type { Character } from '../pathbuilder/model.ts';
import type { GameState } from '../game/state.ts';
import { maxHp } from '../rules/character.ts';
import { CONDITION_BY_KEY, hpMaxReduction } from '../rules/conditions.ts';
import { ConditionsContext } from './conditionsContext.ts';
import { CombatTab } from './tabs/CombatTab.tsx';
import { SkillsTab } from './tabs/SkillsTab.tsx';
import { ActionsTab } from './tabs/ActionsTab.tsx';
import { NamedAmmoTab } from './tabs/NamedAmmoTab.tsx';
import { ExplorationTab } from './tabs/ExplorationTab.tsx';
import { NotesTab } from './tabs/NotesTab.tsx';
import { FeatsTab } from './tabs/FeatsTab.tsx';
import { InventoryTab } from './tabs/InventoryTab.tsx';
import { SpellsTab } from './tabs/SpellsTab.tsx';
import { IdentityTab } from './tabs/IdentityTab.tsx';
import { HpBar } from './HpBar.tsx';
import { sheetTabs, type TabKey } from './sheetTabs.ts';

interface Props {
  character: Character;
  state: GameState;
  onStateChange: (next: GameState) => void;
  tab: TabKey;
  onTabChange: (tab: TabKey) => void;
}

/** Onglets qui affichent le bandeau des états. */
const CONDITIONS_BAR_TABS: TabKey[] = ['combat', 'skills'];

/** Bandeau des états et afflictions en cours. */
function ConditionsBar({ state, onOpen }: { state: GameState; onOpen: () => void }) {
  const conditions = state.conditions ?? [];
  const afflictions = state.afflictions ?? [];
  if (conditions.length === 0 && afflictions.length === 0) return null;
  return (
    <button type="button" className="conditions-bar" onClick={onOpen} title="Voir les états">
      {conditions.map((c) => {
        const def = CONDITION_BY_KEY[c.key];
        if (!def) return null;
        return (
          <span key={c.key} className="condition-chip">
            {def.fr}
            {def.valued ? ` ${c.value ?? 1}` : ''}
          </span>
        );
      })}
      {afflictions.map((a) => (
        <span key={a.id} className="condition-chip affliction">
          {a.name} · stade {a.stage}
        </span>
      ))}
    </button>
  );
}

export function Sheet({ character: c, state, onStateChange, tab, onTabChange }: Props) {
  const conditions = useMemo(() => state.conditions ?? [], [state.conditions]);
  const max = maxHp(c) + hpMaxReduction(conditions, c.level).total;
  const tabs = sheetTabs(c, state);
  const current = tabs.some((t) => t.key === tab) ? tab : 'combat';

  // Le nom, la classe et le niveau sont affichés dans l'en-tête de l'appli (CharacterTitle).
  return (
    <ConditionsContext.Provider value={conditions}>
      <div className="sheet">
        {/* Onglets visibles sur grand écran ; sur mobile, la navigation passe par le menu burger. */}
        <nav className="tabs" aria-label="Sections de la fiche">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              className={t.key === current ? 'tab active' : 'tab'}
              aria-current={t.key === current ? 'page' : undefined}
              onClick={() => onTabChange(t.key)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <h2 className="mobile-tab-title">{tabs.find((t) => t.key === current)?.label}</h2>

        {/* Bandeau des états : seulement là où ils changent les chiffres utilisés en jeu. */}
        {CONDITIONS_BAR_TABS.includes(current) && (
          <ConditionsBar
            state={state}
            onOpen={() => {
              onTabChange('combat');
              requestAnimationFrame(() =>
                document.getElementById('conditions')?.scrollIntoView({ behavior: 'smooth' }),
              );
            }}
          />
        )}

        <div className="tab-panel">
          {current === 'combat' && <CombatTab c={c} state={state} onChange={onStateChange} />}
          {current === 'actions' && <ActionsTab c={c} />}
          {current === 'exploration' && (
            <ExplorationTab c={c} state={state} onChange={onStateChange} />
          )}
          {current === 'skills' && <SkillsTab c={c} />}
          {current === 'feats' && <FeatsTab c={c} />}
          {current === 'inventory' && <InventoryTab c={c} state={state} onChange={onStateChange} />}
          {current === 'ammo' && <NamedAmmoTab state={state} onChange={onStateChange} />}
          {current === 'spells' && <SpellsTab />}
          {current === 'notes' && <NotesTab state={state} onChange={onStateChange} />}
          {current === 'identity' && <IdentityTab c={c} />}
        </div>

        <HpBar
          state={state}
          max={max}
          onChange={onStateChange}
          collapsible={current !== 'combat'}
        />
      </div>
    </ConditionsContext.Provider>
  );
}
