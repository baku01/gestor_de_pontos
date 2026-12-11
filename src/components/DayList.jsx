import { memo } from 'react';
import { WEEKDAYS, WEEKDAYS_SHORT } from '../lib/date.js';
import { analyzeDay, formatHHMM, isEmptyEntry } from '../lib/time.js';
import { Icon } from './Icon.jsx';

/** Resumo do dia mostrado no cartão: "08:00 – 12:00 · 13:00 – 17:00". */
function describe(entry) {
  if (isEmptyEntry(entry)) return { text: 'Toque para registrar horários', state: 'empty' };
  const span = (a, b) => (a || b ? `${a || '--:--'} – ${b || '--:--'}` : '');
  const parts = [span(entry.e1, entry.s1), span(entry.e2, entry.s2)].filter(Boolean);
  // Cada período fica inteiro na mesma linha; a quebra (se precisar) acontece entre eles.
  const text = parts.map((part, i) => (
    <span key={i}><span className="nowrap">{part}{i < parts.length - 1 ? ' ·' : ''}</span>{i < parts.length - 1 ? ' ' : ''}</span>
  ));
  const info = analyzeDay(entry);
  if (info.errors.length) return { text, state: 'error', note: 'Horário inválido' };
  if (info.hasPartial) return { text, state: 'partial', note: 'Incompleto' };
  return { text, state: 'ok' };
}

export const DayList = memo(function DayList({ days, entries, today, onOpen }) {
  return (
    <ol className="day-list" aria-label="Dias do mês">
      {days.map((day) => {
        const entry = entries[day.iso];
        const minutes = entry ? analyzeDay(entry).minutes : 0;
        const desc = describe(entry);
        const isToday = day.iso === today;
        const classes = ['day-card'];
        if (day.weekend) classes.push('day-card--weekend');
        if (isToday) classes.push('day-card--today');
        if (desc.state !== 'empty') classes.push('day-card--filled');
        return (
          <li key={day.iso} id={`day-${day.iso}`}>
            <button className={classes.join(' ')} type="button" onClick={() => onOpen(day)} aria-current={isToday ? 'date' : undefined}>
              <span className="day-card__date">
                <span className="day-card__num">{String(day.day).padStart(2, '0')}</span>
                <span className="day-card__wd">{WEEKDAYS_SHORT[day.weekday]}</span>
              </span>
              <span className="day-card__body">
                <span className="day-card__name">
                  {WEEKDAYS[day.weekday]}
                  {isToday ? <span className="badge">Hoje</span> : null}
                </span>
                <span className={`day-card__desc day-card__desc--${desc.state}`}>
                  {desc.text}
                </span>
                {desc.note ? (
                  <span className={`day-card__note day-card__note--${desc.state}`}>
                    <Icon name="alert" className="icon icon--xs" />
                    {desc.note}
                  </span>
                ) : null}
              </span>
              <span className={`day-card__total${minutes ? '' : ' day-card__total--none'}`}>
                {minutes ? formatHHMM(minutes) : '—'}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
});
