import { useState } from 'react';
import { NAME_MAX, cleanName } from '../lib/store.js';
import { Dialog } from './Dialog.jsx';

/** Alterar o nome (aparece no app e nos próximos PDFs). */
export function NameDialog({ open, currentName, onSave, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} className="dialog--card" aria-labelledby="name-dialog-title">
      <NameForm currentName={currentName} onSave={onSave} onClose={onClose} />
    </Dialog>
  );
}

function NameForm({ currentName, onSave, onClose }) {
  const [name, setName] = useState(currentName);
  const clean = cleanName(name);
  const initial = (clean || currentName || '?').charAt(0).toUpperCase();
  const dirty = clean !== currentName;

  const submit = (event) => {
    event.preventDefault();
    if (!clean) return;
    onSave(clean);
  };

  return (
    <form className="dialog__body" onSubmit={submit} noValidate>
      <DirtyMarker dirty={dirty} />
      <div className="avatar" aria-hidden="true">{initial}</div>
      <h2 id="name-dialog-title" className="dialog__title">Alterar nome</h2>
      <p className="dialog__text">Este nome aparecerá no aplicativo e nos próximos PDFs.</p>
      <label className="field-label" htmlFor="name-input">Nome do funcionário</label>
      <input
        id="name-input"
        className={`text-input${!clean ? ' text-input--error' : ''}`}
        type="text"
        autoComplete="name"
        autoCapitalize="words"
        enterKeyHint="done"
        maxLength={NAME_MAX}
        value={name}
        aria-invalid={!clean}
        onChange={(e) => setName(e.target.value)}
        autoFocus
      />
      {!clean ? <p className="field-help field-help--error">O nome não pode ficar vazio.</p> : null}
      <div className="dialog__actions">
        <button className="btn btn--ghost" type="button" onClick={onClose}>Cancelar</button>
        <button className="btn btn--primary" type="submit" disabled={!clean}>Salvar nome</button>
      </div>
    </form>
  );
}

/**
 * Marca o <dialog> aberto como "com alterações" (data-dirty) para a atualização
 * automática esperar a pessoa terminar antes de recarregar.
 */
export function DirtyMarker({ dirty }) {
  return (
    <span
      hidden
      ref={(el) => {
        const dialog = el?.closest('dialog');
        if (dialog) dialog.dataset.dirty = String(dirty);
      }}
    />
  );
}
