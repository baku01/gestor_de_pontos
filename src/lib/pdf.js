/**
 * Espelho de ponto em PDF (A4), gerado no próprio aparelho, inclusive offline.
 * Este módulo é carregado sob demanda (import dinâmico) para não pesar na abertura.
 */
import { jsPDF } from 'jspdf';
import { daysOfMonth, formatBR, monthLabel, WEEKDAYS } from './date.js';
import { analyzeDay, formatHHMM, formatHoursLong, pad2 } from './time.js';

const COLOR = {
  brand: '#1b6b5c',
  brandDark: '#0f4a3f',
  tint: '#e3f1ec',
  ink: '#16201d',
  muted: '#5d6b66',
  line: '#b9c7c2',
  lineSoft: '#d6e0dc',
  warn: '#a15c00',
};

const PAGE = { w: 210, h: 297 };
const M = 12; // margem lateral
const CONTENT_W = PAGE.w - M * 2;
const COLUMNS = [
  { key: 'date', label: 'Data', w: 27 },
  { key: 'weekday', label: 'Dia da semana', w: 35 },
  { key: 'e1', label: 'Entrada 1', w: 24 },
  { key: 's1', label: 'Saída 1', w: 24 },
  { key: 'e2', label: 'Entrada 2', w: 24 },
  { key: 's2', label: 'Saída 2', w: 24 },
  { key: 'total', label: 'Total do dia', w: 28 },
];
const HEADER_H = 7;
const DASH = '—';

/** Mantém só caracteres que a fonte padrão do PDF (WinAnsi) sabe desenhar. */
const WIN_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');
export function toPdfText(value) {
  let out = '';
  for (const ch of String(value)) {
    const code = ch.codePointAt(0);
    if (code <= 0xff || WIN_EXTRA.has(ch)) out += ch;
    else {
      const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      out += base && base.codePointAt(0) <= 0xff ? base : '?';
    }
  }
  return out;
}

/** Linhas da tabela + total do período (mesma regra de cálculo da tela). */
export function buildRows(period, entries) {
  let totalMinutes = 0;
  let workedDays = 0;
  const rows = daysOfMonth(period).map((d) => {
    const entry = entries[d.iso] ?? {};
    const info = analyzeDay(entry);
    totalMinutes += info.minutes;
    if (info.minutes > 0) workedDays += 1;
    return {
      ...d,
      date: formatBR(d.iso),
      weekdayName: WEEKDAYS[d.weekday],
      e1: entry.e1 || DASH,
      s1: entry.s1 || DASH,
      e2: entry.e2 || DASH,
      s2: entry.s2 || DASH,
      total: formatHHMM(info.minutes),
      warn: info.errors.length > 0 || info.hasPartial,
    };
  });
  return { rows, totalMinutes, workedDays };
}

function slug(text) {
  return String(text)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'funcionario';
}

export function pdfFileName(name, { year, month }) {
  return `espelho_ponto_${slug(name)}_${year}_${pad2(month + 1)}.pdf`;
}

/**
 * @param {{ name: string, period: { year: number, month: number }, entries: object, now?: Date }} input
 * @returns {Blob}
 */
export function createTimesheetPdf({ name, period, entries, now = new Date() }) {
  const { rows, totalMinutes, workedDays } = buildRows(period, entries);
  const nameText = toPdfText(name);
  const periodText = toPdfText(monthLabel(period));

  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  doc.setProperties({
    title: toPdfText(`Espelho de ponto — ${name} — ${monthLabel(period)}`),
    subject: 'Espelho de ponto',
    author: nameText,
    creator: 'Gestor de Pontos',
  });
  doc.setLanguage?.('pt-BR');
  doc.setLineHeightFactor(1.15);

  // Título
  doc.setTextColor(COLOR.ink);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('ESPELHO DE PONTO', PAGE.w / 2, 18, { align: 'center', charSpace: 0.6 });

  // Nome e período
  const label = (y, title, value) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(title, M, y);
    const x = M + doc.getTextWidth(title) + 1.5;
    doc.setFont('helvetica', 'normal');
    doc.text(doc.splitTextToSize(value, CONTENT_W - (x - M))[0], x, y);
  };
  label(28, 'Nome:', nameText);
  label(34, 'Período:', periodText);

  // Tabela
  let y = 39;
  const rowH = Math.min(6.4, 192 / rows.length);
  const colX = [];
  COLUMNS.reduce((x, col) => { colX.push(x); return x + col.w; }, M);
  const center = (i) => colX[i] + COLUMNS[i].w / 2;

  doc.setFillColor(COLOR.brand);
  doc.rect(M, y, CONTENT_W, HEADER_H, 'F');
  doc.setTextColor('#ffffff');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  COLUMNS.forEach((col, i) => doc.text(toPdfText(col.label), center(i), y + HEADER_H / 2, { align: 'center', baseline: 'middle' }));
  y += HEADER_H;

  doc.setLineWidth(0.2);
  rows.forEach((row) => {
    if (row.weekend) {
      doc.setFillColor(COLOR.tint);
      doc.rect(M, y, CONTENT_W, rowH, 'F');
      doc.setFillColor(COLOR.brand);
      doc.rect(M, y, 0.8, rowH, 'F');
    }
    const mid = y + rowH / 2;
    doc.setFontSize(8);
    COLUMNS.forEach((col, i) => {
      let text = row[col.key];
      if (col.key === 'weekday') text = row.weekdayName;
      const isTotal = col.key === 'total';
      doc.setFont('helvetica', isTotal ? 'bold' : 'normal');
      const isDash = text === DASH;
      doc.setTextColor(isDash ? COLOR.muted : COLOR.ink);
      doc.text(toPdfText(text), center(i), mid, { align: 'center', baseline: 'middle' });
    });
    y += rowH;
    doc.setDrawColor(COLOR.lineSoft);
    doc.line(M, y, M + CONTENT_W, y);
  });

  // Grade: bordas externas e divisões das colunas
  const tableTop = 39;
  doc.setDrawColor(COLOR.line);
  doc.rect(M, tableTop, CONTENT_W, y - tableTop, 'S');
  colX.slice(1).forEach((x) => doc.line(x, tableTop + HEADER_H, x, y));

  // Totais
  y += 8;
  doc.setTextColor(COLOR.muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Dias com horas registradas: ${workedDays}`, M, y);
  doc.setTextColor(COLOR.ink);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text(`Total de horas trabalhadas: ${formatHoursLong(totalMinutes)}`, M + CONTENT_W, y, { align: 'right' });

  // Assinatura
  const signY = Math.max(y + 22, 262);
  doc.setDrawColor(COLOR.ink);
  doc.setLineWidth(0.3);
  doc.line(PAGE.w / 2 - 55, signY, PAGE.w / 2 + 55, signY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Assinatura do funcionário', PAGE.w / 2, signY + 5, { align: 'center' });

  const footY = signY + 15;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Nome:', M, footY);
  doc.setFont('helvetica', 'normal');
  doc.text(doc.splitTextToSize(nameText, 120)[0], M + doc.getTextWidth('Nome:') + 1.5, footY);
  const dateBlank = '____/____/________';
  doc.text(dateBlank, M + CONTENT_W, footY, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.text('Data:', M + CONTENT_W - doc.getTextWidth(dateBlank) - 1.5, footY, { align: 'right' });

  // Rodapé discreto
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(COLOR.muted);
  const generated = `Gerado em ${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} às ${pad2(now.getHours())}:${pad2(now.getMinutes())} pelo Gestor de Pontos`;
  doc.text(generated, PAGE.w / 2, PAGE.h - 8, { align: 'center' });

  return doc.output('blob');
}

/** Baixa o arquivo (no iPhone o Safari abre a visualização do PDF com "Compartilhar"). */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
