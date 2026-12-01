import { useState, type FormEvent } from 'react';
import type { GameState } from '../game/state.ts';
import {
  addAffliction,
  addCondition,
  clearConditions,
  removeAffliction,
  removeCondition,
  setConditionNote,
  setConditionValue,
  updateAffliction,
  type Affliction,
} from '../game/conditions.ts';
import { CONDITION_BY_KEY, CONDITIONS, type ActiveCondition } from '../rules/conditions.ts';
import { Name } from './Name.tsx';
import { Stepper } from './Stepper.tsx';

interface Props {
  state: GameState;
  onChange: (next: GameState) => void;
}

const byFr = [...CONDITIONS].sort((a, b) => a.fr.localeCompare(b.fr, 'fr'));

function ConditionRow({ c, state, onChange }: Props & { c: ActiveCondition }) {
  const def = CONDITION_BY_KEY[c.key];
  if (!def) return null;
  const implied = (def.implies ?? [])
    .map((i) => {
      const d = CONDITION_BY_KEY[i.key];
      return d ? (d.valued ? `${d.fr} ${i.value ?? 1}` : d.fr) : null;
    })
    .filter(Boolean);

  return (
    <li className="condition">
      <div className="condition-head">
        <Name en={def.en} fr={def.fr} detail={{ kind: 'condition', en: def.detailEn ?? def.en }} />
        {def.valued && (
          <Stepper
            value={c.value ?? 1}
            label={`niveau de ${def.fr}`}
            onChange={(d) => onChange(setConditionValue(state, c.key, (c.value ?? 1) + d))}
          />
        )}
        <button
          type="button"
          className="icon-button danger"
          aria-label={`Retirer ${def.fr}`}
          onClick={() => onChange(removeCondition(state, c.key))}
        >
          ✕
        </button>
      </div>
      <p className="condition-summary">
        {def.summary}
        {implied.length > 0 && <> Inclut : {implied.join(', ')}.</>}
      </p>
      <input
        className="condition-note"
        aria-label={`Durée ou note pour ${def.fr}`}
        placeholder="Durée, origine… (ex. 2 jours, morsure de goule)"
        defaultValue={c.note ?? ''}
        onBlur={(e) => {
          if (e.target.value.trim() !== (c.note ?? '')) {
            onChange(setConditionNote(state, c.key, e.target.value));
          }
        }}
      />
    </li>
  );
}

function AfflictionRow({ a, state, onChange }: Props & { a: Affliction }) {
  return (
    <li className="condition affliction">
      <div className="condition-head">
        <strong className="name" title={a.name}>
          {a.name}
        </strong>
        <span className="affliction-stage">
          Stade
          <Stepper
            value={a.stage}
            label={`stade de ${a.name}`}
            onChange={(d) => onChange(updateAffliction(state, a.id, { stage: a.stage + d }))}
          />
        </span>
        <button
          type="button"
          className="icon-button danger"
          aria-label={`Retirer ${a.name}`}
          onClick={() => {
            if (window.confirm(`Retirer l’affliction « ${a.name} » (guérie) ?`)) {
              onChange(removeAffliction(state, a.id));
            }
          }}
        >
          ✕
        </button>
      </div>
      <div className="affliction-fields">
        <label>
          DD
          <input
            type="number"
            inputMode="numeric"
            min={0}
            defaultValue={a.dc ?? ''}
            onBlur={(e) => {
              const dc = Number(e.target.value) || null;
              if (dc !== (a.dc ?? null)) onChange(updateAffliction(state, a.id, { dc }));
            }}
          />
        </label>
        <textarea
          aria-label={`Note pour ${a.name}`}
          rows={2}
          placeholder="Effets du stade, prochain jet de sauvegarde…"
          defaultValue={a.note ?? ''}
          onBlur={(e) => {
            if (e.target.value.trim() !== (a.note ?? '')) {
              onChange(updateAffliction(state, a.id, { note: e.target.value }));
            }
          }}
        />
      </div>
    </li>
  );
}

function AddAffliction({ state, onChange }: Props) {
  const [name, setName] = useState('');
  const [dc, setDc] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onChange(addAffliction(state, { name, dc: Number(dc) || null }));
    setName('');
    setDc('');
  }

  return (
    <form className="affliction-add" onSubmit={submit}>
      <input
        aria-label="Nom de l’affliction"
        placeholder="ex. Fièvre des goules"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        aria-label="DD"
        type="number"
        inputMode="numeric"
        min={0}
        placeholder="DD"
        value={dc}
        onChange={(e) => setDc(e.target.value)}
      />
      <button type="submit" className="secondary" disabled={!name.trim()}>
        Ajouter
      </button>
    </form>
  );
}

const LIST_HIDDEN_KEY = 'pf2.conditionsListHidden';

function readListHidden(): boolean {
  try {
    return localStorage.getItem(LIST_HIDDEN_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Onglet Combat : ajout d'un état, ajout d'une affliction,
 * puis la liste des états et afflictions en cours (masquable, choix mémorisé sur l'appareil).
 */
export function ConditionsCard({ state, onChange }: Props) {
  const active = state.conditions ?? [];
  const afflictions = state.afflictions ?? [];
  const [toAdd, setToAdd] = useState('');
  const [hidden, setHiddenState] = useState(readListHidden);
  const available = byFr.filter((d) => !active.some((a) => a.key === d.key));
  const count = active.length + afflictions.length;

  function setHidden(next: boolean) {
    setHiddenState(next);
    try {
      localStorage.setItem(LIST_HIDDEN_KEY, next ? '1' : '0');
    } catch {
      // préférence non mémorisée : sans conséquence
    }
  }

  return (
    <section className="card" id="conditions">
      <h3>États et afflictions</h3>

      <label className="condition-add-label" htmlFor="condition-add">
        Ajouter un état
      </label>
      <form
        className="condition-add"
        onSubmit={(e) => {
          e.preventDefault();
          if (toAdd) onChange(addCondition(state, toAdd));
          setToAdd('');
        }}
      >
        <select id="condition-add" value={toAdd} onChange={(e) => setToAdd(e.target.value)}>
          <option value="">Choisir un état…</option>
          {available.map((d) => (
            <option key={d.key} value={d.key}>
              {d.fr}
            </option>
          ))}
        </select>
        <button type="submit" className="secondary" disabled={!toAdd}>
          Ajouter
        </button>
      </form>

      <span className="condition-add-label">
        Ajouter une affliction (maladie, poison, malédiction)
      </span>
      <AddAffliction state={state} onChange={onChange} />

      <div className="card-head conditions-list-head">
        <h4>En cours ({count})</h4>
        <span>
          {!hidden && active.length > 1 && (
            <button
              type="button"
              className="link-button"
              onClick={() => {
                if (window.confirm('Retirer tous les états ?')) onChange(clearConditions(state));
              }}
            >
              Tout retirer
            </button>
          )}
          {count > 0 && (
            <button
              type="button"
              className="link-button"
              aria-expanded={!hidden}
              onClick={() => setHidden(!hidden)}
            >
              {hidden ? 'Afficher' : 'Masquer'}
            </button>
          )}
        </span>
      </div>

      {count === 0 && <p className="muted">Aucun état. Tout va bien… pour l’instant.</p>}
      {!hidden && count > 0 && (
        <>
          <ul className="conditions">
            {active.map((c) => (
              <ConditionRow key={c.key} c={c} state={state} onChange={onChange} />
            ))}
            {afflictions.map((a) => (
              <AfflictionRow key={a.id} a={a} state={state} onChange={onChange} />
            ))}
          </ul>
          <p className="legend">
            Les malus des états sont appliqués aux chiffres de la fiche, en rouge : touchez-les pour
            le détail. Le stade d’une affliction se suit ici ; ses effets (ex. Stupéfié 2)
            s’ajoutent comme états pour être appliqués.
          </p>
        </>
      )}
    </section>
  );
}
