/**
 * Cálculo de horas. Funções puras (testadas em time.test.js).
 *
 * Um dia tem dois períodos: (Entrada 1 → Saída 1) e (Entrada 2 → Saída 2).
 * Só entram no total os períodos COMPLETOS e VÁLIDOS:
 *   - entrada e saída preenchidas;
 *   - saída depois da entrada;
 *   - o 2º período começa depois (ou no mesmo minuto) do fim do 1º.
 */
export const FIELDS = ['e1', 's1', 'e2', 's2'];
export const FIELD_LABELS = { e1: 'Entrada 1', s1: 'Saída 1', e2: 'Entrada 2', s2: 'Saída 2' };

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const pad2 = (n) => String(n).padStart(2, '0');

/** "08:30" → 510. Valor inválido/vazio → null. */
export function toMinutes(value) {
  const match = TIME_RE.exec(value ?? '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function isTime(value) {
  return TIME_RE.test(value ?? '');
}

/** Normaliza um registro vindo do armazenamento/formulário: só "HH:MM" ou "". */
export function cleanEntry(entry) {
  const out = {};
  for (const field of FIELDS) out[field] = isTime(entry?.[field]) ? entry[field] : '';
  return out;
}

export function isEmptyEntry(entry) {
  return FIELDS.every((field) => !entry?.[field]);
}

/**
 * Analisa um dia.
 * @returns {{ minutes: number, periods: Array<{ status: 'empty'|'partial'|'invalid'|'ok', minutes: number }>, errors: string[], complete: boolean }}
 */
export function analyzeDay(entry) {
  const e = cleanEntry(entry);
  const pairs = [['e1', 's1'], ['e2', 's2']];
  const errors = [];
  const periods = pairs.map(([inKey, outKey]) => {
    const start = toMinutes(e[inKey]);
    const end = toMinutes(e[outKey]);
    if (start == null && end == null) return { status: 'empty', minutes: 0, start, end };
    if (start == null || end == null) return { status: 'partial', minutes: 0, start, end };
    if (end <= start) {
      errors.push(`${FIELD_LABELS[outKey]} precisa ser depois da ${FIELD_LABELS[inKey]}.`);
      return { status: 'invalid', minutes: 0, start, end };
    }
    return { status: 'ok', minutes: end - start, start, end };
  });

  // O 2º período não pode começar antes do fim do 1º.
  const [p1, p2] = periods;
  const p1End = p1.end ?? p1.start;
  const p2Start = p2.start ?? p2.end;
  if (p1End != null && p2Start != null && p2Start < p1End && p2.status !== 'invalid') {
    errors.push('O segundo período precisa começar depois do fim do primeiro.');
    if (p2.status === 'ok') { p2.status = 'invalid'; p2.minutes = 0; }
  }

  const minutes = periods.reduce((sum, p) => sum + p.minutes, 0);
  const filled = periods.filter((p) => p.status !== 'empty');
  return {
    minutes,
    periods,
    errors,
    complete: filled.length > 0 && filled.every((p) => p.status === 'ok'),
    hasPartial: periods.some((p) => p.status === 'partial'),
  };
}

export function dayMinutes(entry) {
  return analyzeDay(entry).minutes;
}

/** 510 → "08:30" (total do dia). Passa de 24h sem problema: 1500 → "25:00". */
export function formatHHMM(minutes) {
  const m = Math.max(0, Math.round(minutes || 0));
  return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
}

/** 9930 → "165h 30min" (total do mês). */
export function formatHoursLong(minutes) {
  const m = Math.max(0, Math.round(minutes || 0));
  return `${Math.floor(m / 60)}h ${pad2(m % 60)}min`;
}
