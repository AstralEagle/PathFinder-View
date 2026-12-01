import type { ReactNode } from 'react';
import type { Character } from '../../pathbuilder/model.ts';
import {
  armorClass,
  classDC,
  damageFormula,
  maxHp,
  perception,
  save,
  SAVES,
  speed,
  weaponAbility,
  weaponAttack,
} from '../../rules/character.ts';
import { hpMaxReduction } from '../../rules/conditions.ts';
import { extraDamageFr, trCore, trCoreOr } from '../../i18n/translate.ts';
import { useTr } from '../../sources/TranslationContext.ts';
import { weaponName, weaponRunes } from '../../i18n/itemNames.ts';
import type { GameState } from '../../game/state.ts';
import { formatDistance, formatSquares } from '../../rules/units.ts';
import { useSettings } from '../../settings.ts';
import { Name } from '../Name.tsx';
import { HeroPoints } from '../HeroPoints.tsx';
import { AdjustedValue } from '../AdjustedValue.tsx';
import { ConditionsCard } from '../ConditionsCard.tsx';
import { UNKNOWN_WEAPON_ABILITY, useAdjust } from '../conditionsContext.ts';

function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}

const extraDamage = extraDamageFr;
const plain = (n: number) => String(n);

interface Props {
  c: Character;
  state: GameState;
  onChange: (next: GameState) => void;
}

export function CombatTab({ c, state, onChange }: Props) {
  const { distanceUnit } = useSettings();
  const trName = useTr();
  const adjust = useAdjust();
  const dc = classDC(c);
  const perc = perception(c);

  return (
    <>
      <HeroPoints state={state} onChange={onChange} />
      <section className="card">
        <h3>Défenses</h3>
        <div className="stats">
          <Stat
            label="CA"
            value={
              <AdjustedValue
                label="CA"
                base={armorClass(c)}
                adjustment={adjust({ kind: 'ac', ability: 'dex' })}
                format={plain}
              />
            }
          />
          <Stat
            label="PV max"
            value={
              <AdjustedValue
                label="PV max"
                base={maxHp(c)}
                adjustment={hpMaxReduction(state.conditions ?? [], c.level)}
                format={plain}
                hint="Drainé : les PV perdus ne reviennent pas tout seuls quand l’état baisse."
              />
            }
          />
        </div>
        {/* Les jets de sauvegarde commencent toujours sur une nouvelle ligne. */}
        <div className="stats stats-next">
          {SAVES.map((s) => {
            const r = save(c, s.key);
            const label = trCoreOr('saves', s.key);
            return (
              <Stat
                key={s.key}
                label={label}
                value={
                  <AdjustedValue
                    label={label}
                    base={r.total}
                    adjustment={adjust({ kind: 'save', ability: r.ability, save: s.key })}
                  />
                }
                sub={trCoreOr('ranks', r.rank)}
              />
            );
          })}
        </div>
      </section>

      <section className="card">
        <h3>Sens et déplacement</h3>
        <div className="stats">
          <Stat
            label="Perception"
            value={
              <AdjustedValue
                label="Perception"
                base={perc.total}
                adjustment={adjust({ kind: 'perception', ability: perc.ability })}
              />
            }
            sub={trCoreOr('ranks', perc.rank)}
          />
          <Stat
            label="Vitesse"
            value={formatDistance(speed(c), distanceUnit)}
            sub={formatSquares(speed(c))}
          />
          {dc !== null && (
            <Stat
              label="DD de classe"
              value={
                <AdjustedValue
                  label="DD de classe"
                  base={dc}
                  adjustment={adjust({ kind: 'classdc', ability: c.keyAbility })}
                  format={plain}
                />
              }
            />
          )}
        </div>
      </section>

      <section className="card">
        <h3>Attaques</h3>
        {c.weapons.length === 0 && <p className="muted">Aucune arme.</p>}
        <ul className="attacks">
          {c.weapons.map((w, i) => {
            const a = weaponAttack(w);
            const type = trCore('damageTypes', a.damageType);
            const formula = damageFormula(a).replace(/ \S+$/, '');
            const ability = weaponAbility(c, w);
            return (
              <li key={`${w.name}-${i}`} className="attack">
                <div className="attack-name">
                  <Name
                    {...weaponName(w, trName)}
                    detail={{ kind: 'item', en: w.name, runes: weaponRunes(w) }}
                  />
                </div>
                <div className="attack-line">
                  <strong className="attack-bonus">
                    {a.attack === null ? (
                      '—'
                    ) : (
                      <AdjustedValue
                        label={`Attaque : ${trName(w.name) ?? w.name}`}
                        base={a.attack}
                        adjustment={adjust({ kind: 'attack', ability })}
                        hint={ability === null ? UNKNOWN_WEAPON_ABILITY : undefined}
                      />
                    )}
                  </strong>
                  <span>
                    {formula} {type ?? a.damageType}
                    {a.extra.map((e) => ` ${extraDamage(e)}`).join('')}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <ConditionsCard state={state} onChange={onChange} />
    </>
  );
}
