import { useState } from 'react';
import { WEEKDAYS, formatDayMonth, todayISO } from '../lib/date.js';
import { FIELDS, FIELD_LABELS, analyzeDay, cleanEntry, formatHHMM, isEmptyEntry, pad2 } from '../lib/time.js';
import { Dialog } from './Dialog.jsx';
import { DirtyMarker } from './NameDialog.jsx';
import { Icon } from './Icon.jsx';

/** Registro dos horários de um dia. Tela cheia no celular; janela no tablet/desktop. */
export function DayEditor({ day, saved, onSave, onRemove, onClose }) {
  return (
    <Dialog open={Boolean(day)} onClose={onClose} className="dialog--sheet" aria-labelledby="day-editor-title">
      {day ? <DayForm key={day.iso} day={day} saved={saved} onSave={onSave} onRemove={onRemove} onClose={onClose} /> : null}
    </Dialog>
  );
}

function nowHHMM() {
  const now = new Date();
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

function DayForm({ day, saved, onSave, onRemove, onClose }) {
  const initial = cleanEntry(saved);
  const [values, setValues] = useState(initial);
  const info = analyzeDay(values);
  const dirty = FIELDS.some((f) => values[f] !== initial[f]);
  const hasSaved = !isEmptyEntry(initial);
  const isToday = day.iso === todayISO();

  const set = (field, value) => setValues((v) => ({ ...v, [field]: value }));

  const submit = (event) => {
    event.preventDefault();
    if (info.errors.length) return;
    onSave(values);
  };

  const field = (key) => (
    <div className="time-row" key={key}>
      <label className="time-row__label" htmlFor={`t-${key}`}>{FIELD_LABELS[key]}</label>
      <div className="time-row__control">
        {values[key] ? (
          <button className="clear-btn" type="button" onClick={() => set(key, '')} aria-label={`Limpar ${FIELD_LABELS[key]}`}>
            <Icon name="close" className="icon icon--sm" />
          </button>
        ) : isToday ? (
          <button className="chip" type="button" onClick={() => set(key, nowHHMM())} aria-label={`${FIELD_LABELS[key]}: usar horário atual`}>
            Agora
          </button>
        ) : null}
        <div className={`time-input${values[key] ? ' time-input--filled' : ''}`}>
          <input
            id={`t-${key}`}
            type="time"
            step="60"
            value={values[key]}
            onChange={(e) => set(key, e.target.value)}
            onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* navegador sem showPicker */ } }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <form className="editor" onSubmit={submit} noValidate>
      <DirtyMarker dirty={dirty} />
      <header className="editor__bar">
        <button className="btn btn--text" type="button" onClick={onClose}>Cancelar</button>
        <div className="editor__heading">
          <h2 id="day-editor-title" className="editor__title">{WEEKDAYS[day.weekday]}</h2>
          <p className="editor__date">{formatDayMonth(day.iso)}{isToday ? ' · Hoje' : ''}</p>
        </div>
        <span className="editor__bar-spacer" aria-hidden="true" />
      </header>

      <div className="editor__content">
        <p className="editor__hint">Toque em um campo para selecionar o horário.</p>

        <section className="card editor__fields" aria-label="Horários do dia">
          {field('e1')}
          {field('s1')}
          <div className="divider" role="separator"><span>Segundo período</span></div>
          {field('e2')}
          {field('s2')}
        </section>

        {info.errors.length ? (
          <div className="alert" role="alert">
            <Icon name="alert" />
            <ul>{info.errors.map((msg) => <li key={msg}>{msg}</li>)}</ul>
          </div>
        ) : null}

        <div className="total-box" aria-live="polite">
          <div>
            <p className="total-box__title">Total calculado</p>
            <p className="total-box__sub">Somente períodos completos e válidos</p>
          </div>
          <p className="total-box__value">{formatHHMM(info.minutes)}</p>
        </div>

        <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={info.errors.length > 0}>
          Salvar horários
        </button>
        <button className="btn btn--danger-outline btn--block" type="button" disabled={!hasSaved} onClick={onRemove}>
          Remover todos os horários
        </button>
      </div>
    </form>
  );
}
