import { useState, type FormEvent } from 'react';
import type { GameState } from '../../game/state.ts';
import {
  addNote,
  filterNotes,
  NOTE_CATEGORIES,
  removeNote,
  updateNote,
  type Note,
  type NoteCategory,
  type NoteDraft,
} from '../../game/notes.ts';

interface Props {
  state: GameState;
  onChange: (next: GameState) => void;
}

const categoryLabel = (k: NoteCategory) => NOTE_CATEGORIES.find((c) => c.key === k)?.label ?? k;

const dateFr = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

function NoteEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial: NoteDraft;
  onSave: (d: NoteDraft) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const empty = !draft.title.trim() && !draft.body.trim();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!empty) onSave(draft);
  }

  return (
    <form className="note-editor" onSubmit={submit}>
      <input
        aria-label="Titre"
        placeholder="Titre (ex. Séance 1 : la crypte)"
        value={draft.title}
        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
      />
      <select
        aria-label="Catégorie"
        value={draft.category}
        onChange={(e) => setDraft({ ...draft, category: e.target.value as NoteCategory })}
      >
        {NOTE_CATEGORIES.map((c) => (
          <option key={c.key} value={c.key}>
            {c.label}
          </option>
        ))}
      </select>
      <textarea
        aria-label="Texte"
        rows={8}
        placeholder="Ce qui s’est passé, ce que le MJ a révélé, un nom à retenir…"
        value={draft.body}
        onChange={(e) => setDraft({ ...draft, body: e.target.value })}
      />
      <div className="form-actions">
        <button
          type="button"
          className="secondary"
          onClick={() => {
            const changed =
              draft.title !== initial.title ||
              draft.body !== initial.body ||
              draft.category !== initial.category;
            if (!changed || window.confirm('Abandonner les modifications de cette note ?')) {
              onCancel();
            }
          }}
        >
          Annuler
        </button>
        <button type="submit" className="primary" disabled={empty}>
          Enregistrer
        </button>
      </div>
    </form>
  );
}

function NoteCard({
  note,
  onEdit,
  onDelete,
}: {
  note: Note;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const long = note.body.length > 280 || note.body.split('\n').length > 5;

  return (
    <li className="note">
      <div className="note-head">
        <span className="badge">{categoryLabel(note.category)}</span>
        <span className="note-date" title={`Modifiée le ${dateFr(note.updatedAt)}`}>
          {dateFr(note.createdAt)}
        </span>
      </div>
      {note.title && <h4 className="note-title">{note.title}</h4>}
      {note.body.trim() && (
        <p className={long && !open ? 'note-body clamped' : 'note-body'}>{note.body}</p>
      )}
      <div className="note-actions">
        {long && (
          <button type="button" className="link-button" onClick={() => setOpen((o) => !o)}>
            {open ? 'Réduire' : 'Lire la suite'}
          </button>
        )}
        <button type="button" className="link-button" onClick={onEdit}>
          Modifier
        </button>
        <button type="button" className="link-button danger" onClick={onDelete}>
          Supprimer
        </button>
      </div>
    </li>
  );
}

export function NotesTab({ state, onChange }: Props) {
  const notes = state.notes ?? [];
  const [category, setCategory] = useState<NoteCategory | null>(null);
  const [query, setQuery] = useState('');
  /** null : aucun éditeur ; 'new' : nouvelle note ; sinon l'id de la note modifiée. */
  const [editing, setEditing] = useState<string | null>(null);

  const shown = filterNotes(notes, { category, query });
  const count = (k: NoteCategory) => notes.filter((n) => n.category === k).length;
  const editedNote = notes.find((n) => n.id === editing);

  return (
    <>
      <section className="card">
        <div className="card-head">
          <h3>Notes de campagne</h3>
          {editing === null && (
            <button type="button" className="link-button" onClick={() => setEditing('new')}>
              + Nouvelle note
            </button>
          )}
        </div>
        {editing === 'new' && (
          <NoteEditor
            initial={{ title: '', body: '', category: category ?? 'session' }}
            onCancel={() => setEditing(null)}
            onSave={(d) => {
              onChange(addNote(state, d));
              setEditing(null);
            }}
          />
        )}
        {editing === null && notes.length === 0 && (
          <p className="muted">
            Notez ici ce qui se passe en partie : résumés de séance, informations du MJ, lore,
            personnages rencontrés, lieux, quêtes…
          </p>
        )}
      </section>

      {notes.length > 0 && (
        <section className="card">
          <input
            type="search"
            className="note-search"
            aria-label="Chercher dans les notes"
            placeholder="Chercher dans les notes…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="chips" role="group" aria-label="Catégorie">
            <button
              type="button"
              className={category === null ? 'chip active' : 'chip'}
              aria-pressed={category === null}
              onClick={() => setCategory(null)}
            >
              Toutes ({notes.length})
            </button>
            {NOTE_CATEGORIES.filter((c) => count(c.key) > 0).map((c) => (
              <button
                key={c.key}
                type="button"
                className={category === c.key ? 'chip active' : 'chip'}
                aria-pressed={category === c.key}
                onClick={() => setCategory(category === c.key ? null : c.key)}
              >
                {c.label} ({count(c.key)})
              </button>
            ))}
          </div>

          {shown.length === 0 && <p className="muted">Aucune note ne correspond.</p>}
          <ul className="notes">
            {shown.map((n) =>
              n.id === editing && editedNote ? (
                <li key={n.id} className="note">
                  <NoteEditor
                    initial={{ title: n.title, body: n.body, category: n.category }}
                    onCancel={() => setEditing(null)}
                    onSave={(d) => {
                      onChange(updateNote(state, n.id, d));
                      setEditing(null);
                    }}
                  />
                </li>
              ) : (
                <NoteCard
                  key={n.id}
                  note={n}
                  onEdit={() => setEditing(n.id)}
                  onDelete={() => {
                    const name = n.title || 'cette note';
                    if (window.confirm(`Supprimer « ${name} » ? Cette action est définitive.`)) {
                      onChange(removeNote(state, n.id));
                    }
                  }}
                />
              ),
            )}
          </ul>
        </section>
      )}
    </>
  );
}
