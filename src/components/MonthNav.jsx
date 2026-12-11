import { useState } from 'react';
import { MONTHS, MONTHS_SHORT, addMonths, currentMonth, sameMonth } from '../lib/date.js';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';

/** Seletor de mês: ‹ Dezembro 2026 › — toque no centro para escolher mês e ano. */
export function MonthNav({ period, onChange }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const prev = addMonths(period, -1);
  const next = addMonths(period, 1);

  return (
    <nav className="month-nav card" aria-label="Mês">
      <button className="icon-btn icon-btn--tint" type="button" onClick={() => onChange(prev)} aria-label={`Mês anterior (${MONTHS[prev.month]} ${prev.year})`}>
        <Icon name="prev" />
      </button>
      <button className="month-nav__current" type="button" onClick={() => setPickerOpen(true)} aria-label={`${MONTHS[period.month]} de ${period.year}. Escolher outro mês`}>
        <span className="month-nav__month">{MONTHS[period.month]}</span>
        <span className="month-nav__year">{period.year}<Icon name="caret" className="icon icon--xs" /></span>
      </button>
      <button className="icon-btn icon-btn--tint" type="button" onClick={() => onChange(next)} aria-label={`Próximo mês (${MONTHS[next.month]} ${next.year})`}>
        <Icon name="next" />
      </button>

      <Dialog open={pickerOpen} onClose={() => setPickerOpen(false)} className="dialog--card" aria-labelledby="month-picker-title">
        <MonthPicker
          period={period}
          onPick={(value) => { onChange(value); setPickerOpen(false); }}
          onClose={() => setPickerOpen(false)}
        />
      </Dialog>
    </nav>
  );
}

function MonthPicker({ period, onPick, onClose }) {
  const [year, setYear] = useState(period.year);
  const today = currentMonth();

  return (
    <div className="dialog__body">
      <h2 id="month-picker-title" className="dialog__title">Escolher mês</h2>
      <div className="year-stepper">
        <button className="icon-btn icon-btn--tint" type="button" onClick={() => setYear((y) => y - 1)} aria-label="Ano anterior">
          <Icon name="prev" />
        </button>
        <span className="year-stepper__value" aria-live="polite">{year}</span>
        <button className="icon-btn icon-btn--tint" type="button" onClick={() => setYear((y) => y + 1)} aria-label="Próximo ano">
          <Icon name="next" />
        </button>
      </div>
      <div className="month-grid">
        {MONTHS_SHORT.map((label, month) => {
          const value = { year, month };
          const selected = sameMonth(value, period);
          const current = sameMonth(value, today);
          return (
            <button
              key={label}
              type="button"
              className={`month-grid__item${selected ? ' is-selected' : ''}${current ? ' is-current' : ''}`}
              aria-pressed={selected}
              aria-label={`${MONTHS[month]} de ${year}${current ? ' (mês atual)' : ''}`}
              onClick={() => onPick(value)}
            >
              {label}
            </button>
          );
        })}
      </div>
      <div className="dialog__actions">
        <button className="btn btn--ghost" type="button" onClick={onClose}>Cancelar</button>
        <button className="btn btn--tint" type="button" onClick={() => onPick(today)}>
          <Icon name="today" />
          Mês atual
        </button>
      </div>
    </div>
  );
}
