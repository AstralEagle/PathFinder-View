import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { signed } from '../i18n/translate.ts';
import type { Adjustment, Reason } from '../rules/conditions.ts';
import { Modal } from './Modal.tsx';

interface Props {
  /** Valeur sans les états. */
  base: number;
  adjustment: Adjustment;
  /** Ce que représente la valeur, pour le titre de la fenêtre (« CA », « Volonté »…). */
  label: string;
  /** Affichage d'un nombre : signé (+5) pour un test, brut (18) pour un DD ou la CA. */
  format?: (n: number) => string;
  /** Rendu personnalisé de la valeur finale (ex. 1re / 2e / 3e attaque). */
  render?: (value: number) => ReactNode;
  /** Note ajoutée sous le détail (ex. malus qui ne s'appliquent qu'en partie). */
  hint?: string;
}

const TYPE_LABEL: Record<Reason['type'], string> = {
  status: 'statut',
  circumstance: 'circonstances',
};

function reasonLabel(r: Reason): string {
  const name = r.def.valued ? `${r.def.fr} ${r.value}` : r.def.fr;
  return r.via ? `${name} (via ${r.via.fr})` : name;
}

/** Fenêtre « pourquoi ce chiffre ? » : base, malus des états, total. */
export function AdjustmentDialog({
  base,
  adjustment,
  label,
  format = signed,
  hint,
  onClose,
}: Omit<Props, 'render'> & { onClose: () => void }) {
  const ignored = adjustment.reasons.some((r) => !r.counted);
  return (
    <Modal title={label} onClose={onClose}>
      <p className="muted">Valeur modifiée par vos états.</p>
      <dl className="breakdown">
        <div>
          <dt>Valeur de la fiche</dt>
          <dd>{format(base)}</dd>
        </div>
        {adjustment.reasons.map((r, i) => (
          <div key={i} className={r.counted ? undefined : 'not-counted'}>
            <dt>
              {reasonLabel(r)}
              <span className="muted"> · malus de {TYPE_LABEL[r.type]}</span>
              {!r.counted && <span className="muted"> · non cumulé</span>}
            </dt>
            <dd>−{r.amount}</dd>
          </div>
        ))}
        <div className="breakdown-total">
          <dt>Total</dt>
          <dd>{format(base + adjustment.total)}</dd>
        </div>
      </dl>
      {ignored && (
        <p className="legend">
          Les malus de même type (statut, circonstances) ne se cumulent pas : seul le plus fort
          compte.
        </p>
      )}
      {hint && <p className="legend">{hint}</p>}
      <p className="legend">Les états se gèrent dans l’onglet Combat, section « États ».</p>
    </Modal>
  );
}

/**
 * Valeur de la fiche, corrigée par les états. Sans état qui la touche : texte simple.
 * Sinon : en couleur, et touchable pour voir le détail.
 */
export function AdjustedValue({ base, adjustment, label, format = signed, render, hint }: Props) {
  const [open, setOpen] = useState(false);
  const value = base + adjustment.total;
  const content = render ? render(value) : format(value);
  if (adjustment.reasons.length === 0) return <>{content}</>;

  return (
    <>
      <button
        type="button"
        className={adjustment.total < 0 ? 'adjusted malus' : 'adjusted'}
        title="Modifié par vos états : touchez pour le détail"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
      >
        {content}
      </button>
      {/* Rendue dans <body> : sinon la fenêtre hérite du style du chiffre (gros, gras…). */}
      {open &&
        createPortal(
          <AdjustmentDialog
            base={base}
            adjustment={adjustment}
            label={label}
            format={format}
            hint={hint}
            onClose={() => setOpen(false)}
          />,
          document.body,
        )}
    </>
  );
}
