import { useState } from 'react';
import type { IconType } from 'react-icons';
import {
  GiArcheryTarget as HitIcon,
  GiArrowDunk as MissIcon,
  GiSpikyExplosion as CritIcon,
} from 'react-icons/gi';
import type { GameState } from '../../game/state.ts';
import {
  addNamedAmmo,
  adjustNamedAmmo,
  fireNamedAmmo,
  namedAmmoSummary,
  recoverAllNamedAmmo,
  recoverNamedAmmo,
  removeNamedAmmo,
  renameNamedAmmo,
  setNamedAmmoNote,
  type NamedAmmo,
  type ShotOutcome,
} from '../../game/namedAmmo.ts';

/** Boutons de tir : icône sur mobile, texte sur grand écran (voir .shot-icon / .shot-label). */
const SHOTS: { outcome: ShotOutcome; label: string; Icon: IconType; className: string }[] = [
  { outcome: 'hit', label: 'Touché', Icon: HitIcon, className: 'plus' },
  { outcome: 'crit', label: 'Critique', Icon: CritIcon, className: 'crit' },
  { outcome: 'miss', label: 'Raté', Icon: MissIcon, className: 'minus' },
];

/** Icône de compteur (touches, critiques, ratés), alignée sur le texte. */
function Count({ Icon, label, n }: { Icon: IconType; label: string; n: number }) {
  return (
    <span className="ammo-count" title={label}>
      <Icon aria-hidden="true" /> {n}
    </span>
  );
}

interface Props {
  state: GameState;
  onChange: (next: GameState) => void;
}

function AmmoRow({
  ammo,
  editing,
  state,
  onChange,
}: Props & { ammo: NamedAmmo; editing: boolean }) {
  if (editing) {
    return (
      <li className="ammo editing">
        <div className="ammo-edit-fields">
          <input
            aria-label="Nom"
            defaultValue={ammo.name}
            onBlur={(e) => onChange(renameNamedAmmo(state, ammo.id, e.target.value))}
          />
          <textarea
            aria-label={`Note pour ${ammo.name}`}
            rows={2}
            placeholder="Note (facultative)"
            defaultValue={ammo.note ?? ''}
            onBlur={(e) => onChange(setNamedAmmoNote(state, ammo.id, e.target.value))}
          />
        </div>
        <span className="ammo-adjust" aria-label="Touches">
          <HitIcon aria-hidden="true" />
          <button
            type="button"
            onClick={() => onChange(adjustNamedAmmo(state, ammo.id, 'hits', -1))}
          >
            −
          </button>
          <strong>{ammo.hits}</strong>
          <button
            type="button"
            onClick={() => onChange(adjustNamedAmmo(state, ammo.id, 'hits', 1))}
          >
            +
          </button>
        </span>
        <span className="ammo-adjust" aria-label="Critiques">
          <CritIcon aria-hidden="true" />
          <button
            type="button"
            onClick={() => onChange(adjustNamedAmmo(state, ammo.id, 'crits', -1))}
          >
            −
          </button>
          <strong>{ammo.crits ?? 0}</strong>
          <button
            type="button"
            onClick={() => onChange(adjustNamedAmmo(state, ammo.id, 'crits', 1))}
          >
            +
          </button>
        </span>
        <span className="ammo-adjust" aria-label="Ratés">
          <MissIcon aria-hidden="true" />
          <button
            type="button"
            onClick={() => onChange(adjustNamedAmmo(state, ammo.id, 'misses', -1))}
          >
            −
          </button>
          <strong>{ammo.misses}</strong>
          <button
            type="button"
            onClick={() => onChange(adjustNamedAmmo(state, ammo.id, 'misses', 1))}
          >
            +
          </button>
        </span>
        <button
          type="button"
          className="icon-button danger"
          aria-label={`Supprimer ${ammo.name}`}
          onClick={() => {
            if (window.confirm(`Supprimer « ${ammo.name} » ?`))
              onChange(removeNamedAmmo(state, ammo.id));
          }}
        >
          ✕
        </button>
      </li>
    );
  }

  return (
    <li className={ammo.held ? 'ammo' : 'ammo fired'}>
      <div className="ammo-info">
        <strong className="ammo-name" title={ammo.name}>
          {ammo.name}
        </strong>
        <span className="ammo-stats">
          {ammo.held ? 'Dans le carquois' : 'Tiré'} ·{' '}
          <Count Icon={HitIcon} label="Touches" n={ammo.hits} /> ·{' '}
          <Count Icon={CritIcon} label="Critiques" n={ammo.crits ?? 0} /> ·{' '}
          <Count Icon={MissIcon} label="Ratés" n={ammo.misses} />
        </span>
        {ammo.note && (
          <span className="ammo-note" title={ammo.note}>
            {ammo.note}
          </span>
        )}
      </div>
      {ammo.held ? (
        <span className="ammo-actions">
          {SHOTS.map((s) => (
            <button
              key={s.outcome}
              type="button"
              className={`hp-btn ${s.className}`}
              aria-label={s.label}
              title={s.label}
              onClick={() => onChange(fireNamedAmmo(state, ammo.id, s.outcome))}
            >
              <s.Icon className="shot-icon" aria-hidden="true" />
              <span className="shot-label">{s.label}</span>
            </button>
          ))}
        </span>
      ) : (
        <button
          type="button"
          className="secondary"
          onClick={() => onChange(recoverNamedAmmo(state, ammo.id))}
        >
          Récupérer
        </button>
      )}
    </li>
  );
}

export function NamedAmmoTab({ state, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const [names, setNames] = useState('');
  const ammo = state.namedAmmo ?? [];
  const sum = namedAmmoSummary(state);
  const held = ammo.filter((a) => a.held);
  const fired = ammo.filter((a) => !a.held);

  return (
    <>
      <section className="card">
        <div className="card-head">
          <h3>Munitions nommées</h3>
          {ammo.length > 0 && (
            <button type="button" className="link-button" onClick={() => setEditing((e) => !e)}>
              {editing ? 'Terminer' : 'Modifier'}
            </button>
          )}
        </div>

        {ammo.length > 0 && (
          <p className="ammo-summary">
            <strong>{sum.held}</strong> / {sum.total} dans le carquois ·{' '}
            <Count Icon={HitIcon} label="Touches" n={sum.hits} /> touche(s) ·{' '}
            <Count Icon={CritIcon} label="Critiques" n={sum.crits} /> critique(s) ·{' '}
            <Count Icon={MissIcon} label="Ratés" n={sum.misses} /> raté(s)
          </p>
        )}

        {ammo.length === 0 && (
          <p className="muted">Aucune munition nommée. Ajoutez leurs noms ci-dessous.</p>
        )}

        {editing ? (
          <ul className="ammo-list">
            {ammo.map((a) => (
              <AmmoRow key={a.id} ammo={a} editing state={state} onChange={onChange} />
            ))}
          </ul>
        ) : (
          <>
            {held.length > 0 && (
              <ul className="ammo-list">
                {held.map((a) => (
                  <AmmoRow key={a.id} ammo={a} editing={false} state={state} onChange={onChange} />
                ))}
              </ul>
            )}
            {fired.length > 0 && (
              <>
                <div className="card-head ammo-fired-head">
                  <h4>Tirés ({fired.length})</h4>
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => {
                      if (
                        window.confirm('Remettre toutes les munitions tirées dans le carquois ?')
                      ) {
                        onChange(recoverAllNamedAmmo(state));
                      }
                    }}
                  >
                    Tout récupérer
                  </button>
                </div>
                <ul className="ammo-list">
                  {fired.map((a) => (
                    <AmmoRow
                      key={a.id}
                      ammo={a}
                      editing={false}
                      state={state}
                      onChange={onChange}
                    />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>

      <section className="card">
        <h3>Ajouter des munitions</h3>
        <form
          className="ammo-add"
          onSubmit={(e) => {
            e.preventDefault();
            const list = names.split('\n');
            if (list.some((n) => n.trim())) {
              onChange(addNamedAmmo(state, list));
              setNames('');
            }
          }}
        >
          <label className="field">
            <span>Un nom par ligne :</span>
            <textarea
              rows={4}
              value={names}
              onChange={(e) => setNames(e.target.value)}
              placeholder={'Aiguille\nBrise-Cœur\n…'}
            />
          </label>
          <button type="submit" className="primary" disabled={!names.trim()}>
            Ajouter
          </button>
        </form>
      </section>
    </>
  );
}
