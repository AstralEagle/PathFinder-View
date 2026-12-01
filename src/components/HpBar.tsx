import { useRef, useState } from 'react';
import { FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { usePublishHeight } from './usePublishHeight.ts';
import { applyDamage, applyHealing, setTempHp, type GameState } from '../game/state.ts';

interface Props {
  state: GameState;
  max: number;
  onChange: (next: GameState) => void;
  /** La barre peut être réduite (onglets autres que Combat). */
  collapsible: boolean;
}

const COLLAPSED_KEY = 'pf2.hpBarCollapsed';

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Barre de PV en bas de l'écran. Toujours affichée dans l'onglet Combat ;
 * ailleurs, le joueur peut la masquer (seule reste la languette pour la rouvrir),
 * choix mémorisé sur l'appareil.
 */
export function HpBar({ state, max, onChange, collapsible }: Props) {
  const [amount, setAmount] = useState('');
  const [collapsedPref, setCollapsedPref] = useState(readCollapsed);
  const barRef = useRef<HTMLDivElement>(null);
  const { current, temp } = state.hp;
  const collapsed = collapsible && collapsedPref;

  function setCollapsed(next: boolean) {
    setCollapsedPref(next);
    try {
      localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0');
    } catch {
      // préférence non mémorisée : sans conséquence
    }
  }

  // Hauteur réelle de la barre (--hp-bar-h) : la page réserve exactement cet espace.
  usePublishHeight(barRef, '--hp-bar-h');
  if (collapsed) {
    return (
      <div className="hp-bar collapsed" ref={barRef} role="region" aria-label="Points de vie">
        <button
          type="button"
          className="hp-handle"
          aria-label="Afficher la barre de points de vie"
          title="Afficher"
          onClick={() => setCollapsed(false)}
        >
          <FaChevronUp aria-hidden="true" />
        </button>
      </div>
    );
  }
  const ratio = max > 0 ? Math.min(1, current / max) : 0;
  const value = Number.parseInt(amount, 10);
  const valid = Number.isFinite(value) && value > 0;

  function apply(kind: 'damage' | 'heal' | 'temp') {
    if (!valid) return;
    if (kind === 'damage') onChange(applyDamage(state, value));
    else if (kind === 'heal') onChange(applyHealing(state, value, max));
    else onChange(setTempHp(state, value));
    setAmount('');
  }

  return (
    <div className="hp-bar" ref={barRef} role="region" aria-label="Points de vie">
      {collapsible && (
        <button
          type="button"
          className="hp-handle"
          aria-label="Réduire la barre de points de vie"
          title="Réduire"
          onClick={() => setCollapsed(true)}
        >
          <FaChevronDown aria-hidden="true" />
        </button>
      )}
      <div className="hp-top">
        <div className="hp-count" aria-live="polite">
          <span className="hp-label">PV</span>
          <strong className={current === 0 ? 'hp-zero' : undefined}>{current}</strong>
          <span className="muted">/ {max}</span>
          {temp > 0 && (
            <button
              type="button"
              className="temp-chip"
              title="Retirer les PV temporaires"
              onClick={() => {
                if (window.confirm('Retirer les PV temporaires ?')) onChange(setTempHp(state, 0));
              }}
            >
              +{temp} temp.
            </button>
          )}
        </div>
        <div className="hp-quick">
          <button
            type="button"
            className="hp-btn minus"
            onClick={() => onChange(applyDamage(state, 5))}
          >
            −5
          </button>
          <button
            type="button"
            className="hp-btn minus"
            onClick={() => onChange(applyDamage(state, 1))}
          >
            −1
          </button>
          <button
            type="button"
            className="hp-btn plus"
            onClick={() => onChange(applyHealing(state, 1, max))}
          >
            +1
          </button>
          <button
            type="button"
            className="hp-btn plus"
            onClick={() => onChange(applyHealing(state, 5, max))}
          >
            +5
          </button>
        </div>
      </div>

      <div className="hp-gauge" aria-hidden="true">
        <div className="hp-gauge-fill" style={{ width: `${ratio * 100}%` }} />
      </div>

      <form
        className="hp-input"
        onSubmit={(e) => {
          e.preventDefault();
          apply('damage');
        }}
      >
        <input
          type="number"
          inputMode="numeric"
          min={1}
          placeholder="Valeur"
          aria-label="Valeur de dégâts ou de soins"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <button type="submit" className="hp-btn minus" disabled={!valid}>
          Dégâts
        </button>
        <button
          type="button"
          className="hp-btn plus"
          disabled={!valid}
          onClick={() => apply('heal')}
        >
          Soins
        </button>
        <button
          type="button"
          className="hp-btn temp"
          disabled={!valid}
          onClick={() => apply('temp')}
        >
          Temp.
        </button>
      </form>
    </div>
  );
}
