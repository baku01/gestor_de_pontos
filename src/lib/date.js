/** Datas do calendário (sempre no fuso do aparelho, sem horas). */
import { pad2 } from './time.js';

export const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const MONTHS_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
export const WEEKDAYS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
export const WEEKDAYS_SHORT = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** { year, month } com month de 0 a 11. */
export function currentMonth(now = new Date()) {
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function addMonths({ year, month }, delta) {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

export function sameMonth(a, b) {
  return a.year === b.year && a.month === b.month;
}

export function isoDate(year, month, day) {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

export function todayISO(now = new Date()) {
  return isoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Todos os dias do mês, com dia da semana. */
export function daysOfMonth({ year, month }) {
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: count }, (_, i) => {
    const day = i + 1;
    const weekday = new Date(year, month, day).getDay();
    return {
      iso: isoDate(year, month, day),
      day,
      weekday,
      weekend: weekday === 0 || weekday === 6,
    };
  });
}

/** "2026-12-01" → "01/12/2026" */
export function formatBR(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** "2026-12-01" → "01/12" */
export function formatDayMonth(iso) {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

export function monthLabel({ year, month }) {
  return `${MONTHS[month]}/${year}`;
}
