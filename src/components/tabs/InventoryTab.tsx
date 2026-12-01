import { useEffect, useState, type FormEvent } from 'react';
import type { Character, EquipmentItem, Money } from '../../pathbuilder/model.ts';
import { adjustConsumable, isConsumable, type GameState } from '../../game/state.ts';
import {
  addMoney,
  COIN_LABEL,
  COINS,
  currentMoney,
  formatMoney,
  isZero,
  setMoney,
  spendMoney,
  type Coin,
} from '../../game/money.ts';
import {
  addItem,
  isHidden,
  itemQty,
  removeAddedItem,
  setItemHidden,
  setItemQty,
  updateAddedItem,
  type AddedItem,
} from '../../game/items.ts';
import { searchItems, type ItemSearchHit } from '../../details/packs.ts';
import { trCoreOr } from '../../i18n/translate.ts';
import { useTr } from '../../sources/TranslationContext.ts';
import { armorName, armorRunes, weaponName, weaponRunes } from '../../i18n/itemNames.ts';
import { Name } from '../Name.tsx';
import { Stepper } from '../Stepper.tsx';

interface Props {
  c: Character;
  state: GameState;
  onChange: (next: GameState) => void;
}

// --- Argent ---

/** Pièces de la plus grande à la plus petite, pour l'affichage. */
const COINS_DESC = [...COINS].reverse() as Coin[];

type MoneyMode = 'gain' | 'spend' | 'set';

const MONEY_MODES: Record<MoneyMode, { title: string; submit: string }> = {
  gain: { title: 'Gagner', submit: 'Ajouter' },
  spend: { title: 'Dépenser', submit: 'Payer' },
  set: { title: 'Corriger le total', submit: 'Enregistrer' },
};

function MoneyForm({
  mode,
  current,
  onDone,
  onCancel,
}: {
  mode: MoneyMode;
  current: Money;
  onDone: (m: Money) => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<Record<Coin, string>>(
    () =>
      Object.fromEntries(COINS.map((c) => [c, mode === 'set' ? String(current[c]) : ''])) as Record<
        Coin,
        string
      >,
  );
  const [error, setError] = useState<string | null>(null);
  const amount: Money = Object.fromEntries(
    COINS.map((c) => [c, Math.max(0, Math.trunc(Number(values[c]) || 0))]),
  ) as unknown as Money;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (mode === 'set') return onDone(amount);
    if (isZero(amount)) return setError('Indiquez un montant.');
    if (mode === 'gain') return onDone(addMoney(current, amount));
    const paid = spendMoney(current, amount);
    if (!paid) return setError(`Pas assez d’argent (vous avez ${formatMoney(current)}).`);
    onDone(paid);
  }

  return (
    <form className="money-form" onSubmit={submit}>
      <h4>{MONEY_MODES[mode].title}</h4>
      <div className="money-inputs">
        {COINS_DESC.map((c) => (
          <label key={c}>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={values[c]}
              placeholder="0"
              onChange={(e) => {
                setError(null);
                setValues((v) => ({ ...v, [c]: e.target.value }));
              }}
            />
            <span>{COIN_LABEL[c]}</span>
          </label>
        ))}
      </div>
      {mode === 'spend' && (
        <p className="legend">La monnaie est rendue automatiquement (1 po = 10 pa = 100 pc).</p>
      )}
      {error && (
        <p className="detail-notice" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="button" className="secondary" onClick={onCancel}>
          Annuler
        </button>
        <button type="submit" className="primary">
          {MONEY_MODES[mode].submit}
        </button>
      </div>
    </form>
  );
}

function MoneyCard({ c, state, onChange }: Props) {
  const [mode, setMode] = useState<MoneyMode | null>(null);
  const m = currentMoney(state, c);

  return (
    <section className="card">
      <h3>Argent</h3>
      <p className="money">
        {COINS_DESC.map((coin) => (
          <span key={coin}>
            {m[coin]} {COIN_LABEL[coin]}
          </span>
        ))}
      </p>
      {mode ? (
        <MoneyForm
          key={mode}
          mode={mode}
          current={m}
          onCancel={() => setMode(null)}
          onDone={(next) => {
            onChange(setMoney(state, c, next));
            setMode(null);
          }}
        />
      ) : (
        <div className="money-actions">
          <button type="button" className="hp-btn plus" onClick={() => setMode('gain')}>
            Gagner
          </button>
          <button type="button" className="hp-btn minus" onClick={() => setMode('spend')}>
            Dépenser
          </button>
          <button type="button" className="secondary" onClick={() => setMode('set')}>
            Corriger
          </button>
        </div>
      )}
    </section>
  );
}

// --- Équipement ---

/** Choix du rangement : porté directement ou dans un contenant de Pathbuilder (nom traduit). */
function ContainerOptions({ c }: { c: Character }) {
  const trName = useTr();
  return (
    <>
      <option value="">Porté directement</option>
      {c.containers.map((ct) => (
        <option key={ct.id} value={ct.id}>
          {trName(ct.name) ?? ct.name}
        </option>
      ))}
    </>
  );
}

function PathbuilderItem({
  e,
  editing,
  state,
  onChange,
}: Omit<Props, 'c'> & { e: EquipmentItem; editing: boolean }) {
  const trName = useTr();
  const label = trName(e.name) ?? e.name;
  const tracked = isConsumable(e) && e.name in state.consumables;
  const qty = itemQty(state, e);

  return (
    <li className={tracked ? 'item consumable' : 'item'}>
      <Name en={e.name} detail={{ kind: 'item' }} />
      {tracked ? (
        <Stepper
          value={state.consumables[e.name] ?? 0}
          label={label}
          onChange={(d) => onChange(adjustConsumable(state, e.name, d))}
        />
      ) : editing ? (
        <Stepper
          value={qty}
          label={label}
          onChange={(d) => onChange(setItemQty(state, e, qty + d))}
        />
      ) : (
        qty !== 1 && <span className="qty">× {qty}</span>
      )}
      {editing && (
        <button
          type="button"
          className="link-button"
          onClick={() => onChange(setItemHidden(state, e, true))}
        >
          Masquer
        </button>
      )}
    </li>
  );
}

function AddedItemRow({
  a,
  c,
  editing,
  state,
  onChange,
}: Props & { a: AddedItem; editing: boolean }) {
  const update = (patch: Parameters<typeof updateAddedItem>[2]) =>
    onChange(updateAddedItem(state, a.id, patch));

  const name = a.en ? (
    <Name en={a.en} fr={a.name} detail={{ kind: 'item' }} />
  ) : (
    <span className="name" title={a.name}>
      {a.name}
    </span>
  );

  if (editing) {
    return (
      <li className="item added editing">
        <div className="added-fields">
          {a.en ? (
            name
          ) : (
            <input
              aria-label="Nom"
              defaultValue={a.name}
              onBlur={(e) => update({ name: e.target.value })}
            />
          )}
          <select
            aria-label="Rangement"
            value={a.containerId ?? ''}
            onChange={(e) => update({ containerId: e.target.value || null })}
          >
            <ContainerOptions c={c} />
          </select>
          <textarea
            aria-label={`Note pour ${a.name}`}
            rows={2}
            placeholder="Note (facultative)"
            defaultValue={a.note ?? ''}
            onBlur={(e) => update({ note: e.target.value })}
          />
        </div>
        <Stepper value={a.qty} label={a.name} onChange={(d) => update({ qty: a.qty + d })} />
        <button
          type="button"
          className="icon-button danger"
          aria-label={`Supprimer ${a.name}`}
          onClick={() => {
            if (window.confirm(`Supprimer « ${a.name} » de l’inventaire ?`)) {
              onChange(removeAddedItem(state, a.id));
            }
          }}
        >
          ✕
        </button>
      </li>
    );
  }

  return (
    <li className="item added">
      <span className="added-main">
        <span className="added-name">
          {name}
          {!a.en && <span className="badge">Perso</span>}
        </span>
        {a.note && (
          <span className="ammo-note" title={a.note}>
            {a.note}
          </span>
        )}
      </span>
      <Stepper value={a.qty} label={a.name} onChange={(d) => update({ qty: a.qty + d })} />
    </li>
  );
}

function ItemGroup({
  c,
  state,
  onChange,
  editing,
  pb,
  added,
}: Props & { editing: boolean; pb: EquipmentItem[]; added: AddedItem[] }) {
  return (
    <ul className="items">
      {pb.map((e, i) => (
        <PathbuilderItem
          key={`${e.name}-${i}`}
          e={e}
          editing={editing}
          state={state}
          onChange={onChange}
        />
      ))}
      {added.map((a) => (
        <AddedItemRow key={a.id} a={a} c={c} editing={editing} state={state} onChange={onChange} />
      ))}
    </ul>
  );
}

function EquipmentCard({ c, state, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const visible = c.equipment.filter((e) => !isHidden(state, e));
  const hidden = c.equipment.filter((e) => isHidden(state, e));
  const added = state.addedItems ?? [];
  const inGroup = (id: string | null) => ({
    pb: visible.filter((e) => e.containerId === id),
    added: added.filter((a) => a.containerId === id),
  });
  const loose = inGroup(null);
  const empty = visible.length === 0 && added.length === 0;

  return (
    <section className="card">
      <div className="card-head">
        <h3>Équipement</h3>
        {(c.equipment.length > 0 || added.length > 0) && (
          <button type="button" className="link-button" onClick={() => setEditing((e) => !e)}>
            {editing ? 'Terminer' : 'Modifier'}
          </button>
        )}
      </div>
      {empty && <p className="muted">Aucun objet.</p>}
      <ItemGroup c={c} state={state} onChange={onChange} editing={editing} {...loose} />
      {c.containers.map((ct) => {
        const g = inGroup(ct.id);
        return (
          <div key={ct.id} className="container">
            <h4>
              <Name en={ct.name} />
            </h4>
            {g.pb.length === 0 && g.added.length === 0 ? (
              <p className="muted">Vide.</p>
            ) : (
              <ItemGroup c={c} state={state} onChange={onChange} editing={editing} {...g} />
            )}
          </div>
        );
      })}
      {editing && hidden.length > 0 && (
        <div className="container hidden-items">
          <h4>Objets masqués ({hidden.length})</h4>
          <ul className="items">
            {hidden.map((e, i) => (
              <li key={`${e.name}-${i}`} className="item">
                <Name en={e.name} />
                <button
                  type="button"
                  className="link-button"
                  onClick={() => onChange(setItemHidden(state, e, false))}
                >
                  Réafficher
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {editing && (
        <p className="legend">
          Les objets de Pathbuilder peuvent être masqués (vendus, perdus) ou changer de quantité ;
          ceux ajoutés ici peuvent être renommés, rangés, annotés ou supprimés.
        </p>
      )}
    </section>
  );
}

// --- Ajout d'objets ---

type Search =
  | { state: 'idle' }
  | { state: 'loading' }
  | { state: 'done'; hits: ItemSearchHit[] }
  | { state: 'error' };

function useItemSearch(query: string): Search {
  const [result, setResult] = useState<{ query: string; search: Search } | null>(null);
  const q = query.trim();

  useEffect(() => {
    if (q.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchItems(q)
        .then((hits) => !cancelled && setResult({ query: q, search: { state: 'done', hits } }))
        .catch(() => !cancelled && setResult({ query: q, search: { state: 'error' } }));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q]);

  if (q.length < 2) return { state: 'idle' };
  return result?.query === q ? result.search : { state: 'loading' };
}

function AddItemCard({ c, state, onChange }: Props) {
  const [query, setQuery] = useState('');
  const [qty, setQty] = useState('1');
  const [containerId, setContainerId] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  const search = useItemSearch(query);
  const name = query.trim();

  function add(item: { en?: string; name: string }) {
    onChange(
      addItem(state, {
        ...item,
        qty: Math.max(1, Math.trunc(Number(qty) || 1)),
        containerId: containerId || null,
      }),
    );
    setAdded(item.name);
    setQuery('');
    setQty('1');
  }

  return (
    <section className="card">
      <h3>Ajouter un objet</h3>
      <label className="field">
        <span>Nom (français ou anglais) :</span>
        <input
          type="search"
          value={query}
          placeholder="ex. corde, potion de soins…"
          onChange={(e) => {
            setAdded(null);
            setQuery(e.target.value);
          }}
        />
      </label>
      <div className="add-options">
        <label>
          Quantité
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
        {c.containers.length > 0 && (
          <label>
            Ranger dans
            <select value={containerId} onChange={(e) => setContainerId(e.target.value)}>
              <ContainerOptions c={c} />
            </select>
          </label>
        )}
      </div>

      {added && (
        <p className="detail-notice ok" role="status">
          « {added} » ajouté à l’inventaire.
        </p>
      )}

      {search.state === 'loading' && (
        <p className="muted" role="status">
          Recherche… (la première fois, la liste des objets se télécharge)
        </p>
      )}
      {search.state === 'error' && (
        <p className="detail-notice" role="alert">
          Liste des objets indisponible (hors connexion ?). Vous pouvez créer un objet perso.
        </p>
      )}
      {search.state === 'done' && search.hits.length === 0 && (
        <p className="muted">Aucun objet trouvé dans les règles.</p>
      )}
      {search.state === 'done' && search.hits.length > 0 && (
        <ul className="items search-hits">
          {search.hits.map((h) => (
            <li key={h.en} className="item">
              <Name en={h.en} fr={h.fr} detail={{ kind: 'item' }} />
              <button
                type="button"
                className="secondary"
                onClick={() => add({ en: h.en, name: h.fr })}
              >
                Ajouter
              </button>
            </li>
          ))}
        </ul>
      )}

      {name && (
        <button type="button" className="secondary full" onClick={() => add({ name })}>
          Créer l’objet perso « {name} »
        </button>
      )}
      <p className="legend">
        Un objet des règles a son nom officiel et sa description. Un objet perso (butin, objet
        d’histoire…) n’a que le nom que vous lui donnez.
      </p>
    </section>
  );
}

// --- Onglet ---

export function InventoryTab({ c, state, onChange }: Props) {
  const trName = useTr();

  return (
    <>
      <MoneyCard c={c} state={state} onChange={onChange} />

      <section className="card">
        <h3>Armes</h3>
        {c.weapons.length === 0 && <p className="muted">Aucune arme.</p>}
        <ul className="items">
          {c.weapons.map((w, i) => (
            <li key={`${w.name}-${i}`} className="item">
              <Name
                {...weaponName(w, trName)}
                detail={{ kind: 'item', en: w.name, runes: weaponRunes(w) }}
              />
              {w.qty !== 1 && <span className="qty">× {w.qty}</span>}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h3>Armure</h3>
        {c.armor.length === 0 && <p className="muted">Aucune armure.</p>}
        <ul className="items">
          {c.armor.map((a, i) => (
            <li key={`${a.name}-${i}`} className="item">
              <span>
                <Name
                  {...armorName(a, trName)}
                  detail={{ kind: 'item', en: a.name, runes: armorRunes(a) }}
                />
                <span className="muted">
                  {' '}
                  · {trCoreOr('armorCategories', a.prof)}
                  {a.worn ? ' · portée' : ''}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <EquipmentCard c={c} state={state} onChange={onChange} />
      <AddItemCard c={c} state={state} onChange={onChange} />
    </>
  );
}
