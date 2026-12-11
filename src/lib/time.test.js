import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeDay, formatHHMM, formatHoursLong, toMinutes } from './time.js';
import { daysOfMonth } from './date.js';
import { sanitize } from './store.js';

test('converte horários', () => {
  assert.equal(toMinutes('08:30'), 510);
  assert.equal(toMinutes('24:00'), null);
  assert.equal(toMinutes(''), null);
});

test('dia completo com dois períodos', () => {
  const r = analyzeDay({ e1: '08:00', s1: '12:00', e2: '13:00', s2: '17:30' });
  assert.equal(r.minutes, 8 * 60 + 30);
  assert.equal(r.complete, true);
  assert.deepEqual(r.errors, []);
});

test('só períodos completos entram no total', () => {
  assert.equal(analyzeDay({ e1: '08:00', s1: '12:00', e2: '13:00' }).minutes, 240);
  assert.equal(analyzeDay({ e1: '08:00' }).minutes, 0);
  assert.equal(analyzeDay({ e1: '08:00' }).hasPartial, true);
  assert.equal(analyzeDay({ e2: '13:00', s2: '18:00' }).minutes, 300);
});

test('períodos inválidos não contam', () => {
  const r = analyzeDay({ e1: '12:00', s1: '08:00' });
  assert.equal(r.minutes, 0);
  assert.equal(r.errors.length, 1);
  const overlap = analyzeDay({ e1: '08:00', s1: '12:00', e2: '11:00', s2: '17:00' });
  assert.equal(overlap.minutes, 240);
  assert.equal(overlap.errors.length, 1);
});

test('formatos', () => {
  assert.equal(formatHHMM(0), '00:00');
  assert.equal(formatHHMM(510), '08:30');
  assert.equal(formatHoursLong(9930), '165h 30min');
  assert.equal(formatHoursLong(0), '0h 00min');
});

test('dias do mês', () => {
  const dec = daysOfMonth({ year: 2026, month: 11 });
  assert.equal(dec.length, 31);
  assert.equal(dec[0].weekday, 2); // 01/12/2026 é terça-feira
  assert.equal(daysOfMonth({ year: 2028, month: 1 }).length, 29);
});

test('dados salvos inválidos são ignorados', () => {
  const s = sanitize({ name: '  Ana   Maria ', entries: { '2026-12-01': { e1: '08:00', s1: 'xx' }, bad: { e1: '08:00' }, '2026-12-02': {} } });
  assert.equal(s.name, 'Ana Maria');
  assert.deepEqual(Object.keys(s.entries), ['2026-12-01']);
  assert.equal(s.entries['2026-12-01'].s1, '');
});
