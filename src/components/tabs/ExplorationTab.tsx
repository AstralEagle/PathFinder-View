import type { Character } from '../../pathbuilder/model.ts';
import type { GameState } from '../../game/state.ts';
import { perception, skill, type Check } from '../../rules/character.ts';
import { trCoreOr } from '../../i18n/translate.ts';
import { useTr } from '../../sources/TranslationContext.ts';
import {
  initiativeSkill,
  setExplorationActivity,
  SKILL_EXPLORATION,
  TRAVEL_ACTIVITIES,
  type CheckKey,
  type ExplorationActivity,
} from '../../game/exploration.ts';
import { Name } from '../Name.tsx';
import { AdjustedValue } from '../AdjustedValue.tsx';
import { useAdjust } from '../conditionsContext.ts';

interface Props {
  c: Character;
  state: GameState;
  onChange: (next: GameState) => void;
}

function checkOf(c: Character, key: CheckKey): Check {
  return key === 'perception' ? perception(c) : skill(c, key);
}

function checkLabel(key: CheckKey): string {
  return key === 'perception' ? 'Perception' : trCoreOr('skills', key);
}

/** « Médecine +6 », ou « Arcanes +5 · Occultisme +3 » quand plusieurs compétences conviennent. */
function SkillBonuses({ c, keys }: { c: Character; keys: CheckKey[] }) {
  const adjust = useAdjust();
  return (
    <span className="explo-skills">
      {keys.map((k) => {
        const check = checkOf(c, k);
        return (
          <span key={k} className={check.proficiency === 0 ? 'untrained' : undefined}>
            {checkLabel(k)}{' '}
            <strong>
              <AdjustedValue
                label={checkLabel(k)}
                base={check.total}
                adjustment={adjust({ kind: targetKind(k), ability: check.ability })}
              />
            </strong>
          </span>
        );
      })}
    </span>
  );
}

const targetKind = (k: CheckKey) => (k === 'perception' ? 'perception' : 'skill');

function ActivityRow({
  c,
  a,
  current,
  onChoose,
}: {
  c: Character;
  a: ExplorationActivity;
  current?: boolean;
  onChoose?: () => void;
}) {
  const locked = a.trained === true && a.skills.every((k) => checkOf(c, k).proficiency === 0);
  return (
    <li
      className={[current && 'current', locked && 'locked'].filter(Boolean).join(' ') || undefined}
    >
      <div className="explo-main">
        <Name en={a.en} fr={a.fr} detail={{ kind: 'action' }} />
        <span className="explo-summary">{a.summary}</span>
        {a.skills.length > 0 && <SkillBonuses c={c} keys={a.skills} />}
      </div>
      <div className="explo-side">
        {locked && <span className="badge error">Qualifié requis</span>}
        {onChoose &&
          (current ? (
            <span className="badge ok">En cours</span>
          ) : (
            <button type="button" className="secondary" onClick={onChoose}>
              Choisir
            </button>
          ))}
      </div>
    </li>
  );
}

export function ExplorationTab({ c, state, onChange }: Props) {
  const tr = useTr();
  const chosen = TRAVEL_ACTIVITIES.find((a) => a.en === state.explorationActivity);
  const initKey = initiativeSkill(chosen?.en);
  const init = checkOf(c, initKey);
  const adjust = useAdjust();
  const label = (a: ExplorationActivity) => a.fr ?? tr(a.en) ?? a.en;

  return (
    <>
      <section className="card">
        <h3>Activité en cours</h3>
        <label className="field">
          <span>Ce que je fais en avançant :</span>
          <select
            value={chosen?.en ?? ''}
            onChange={(e) => onChange(setExplorationActivity(state, e.target.value || null))}
          >
            <option value="">— Aucune —</option>
            {TRAVEL_ACTIVITIES.map((a) => (
              <option key={a.en} value={a.en}>
                {label(a)}
              </option>
            ))}
          </select>
        </label>
        <div className="skill-total-big">
          <strong>
            <AdjustedValue
              label={`Initiative en ${checkLabel(initKey)}`}
              base={init.total}
              adjustment={adjust({ kind: targetKind(initKey), ability: init.ability })}
            />
          </strong>
          <span>Initiative en {checkLabel(initKey)}</span>
        </div>
        <p className="legend">
          Si un combat commence, c’est le jet d’initiative à lancer. Le MJ peut demander une autre
          compétence selon la situation.
          {chosen?.en === 'Scout' && ' Le groupe a +1 à l’initiative grâce à vous.'}
        </p>
      </section>

      <section className="card">
        <h3>En se déplaçant</h3>
        <p className="legend">Une activité à la fois, choisie quand le groupe avance.</p>
        <ul className="explo-list">
          {TRAVEL_ACTIVITIES.map((a) => (
            <ActivityRow
              key={a.en}
              c={c}
              a={a}
              current={a.en === chosen?.en}
              onChoose={() => onChange(setExplorationActivity(state, a.en))}
            />
          ))}
        </ul>
      </section>

      <section className="card">
        <h3>Avec une compétence</h3>
        <p className="legend">Activités de quelques minutes, en dehors des combats.</p>
        <ul className="explo-list">
          {SKILL_EXPLORATION.map((a) => (
            <ActivityRow key={a.en} c={c} a={a} />
          ))}
        </ul>
        <p className="legend">Touchez un nom pour lire la description complète.</p>
      </section>
    </>
  );
}
