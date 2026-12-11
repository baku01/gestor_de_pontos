import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppFooter } from './components/AppFooter.jsx';
import { DayEditor } from './components/DayEditor.jsx';
import { DayList } from './components/DayList.jsx';
import { Icon } from './components/Icon.jsx';
import { MonthNav } from './components/MonthNav.jsx';
import { NameDialog } from './components/NameDialog.jsx';
import { Onboarding } from './components/Onboarding.jsx';
import { PdfReadyDialog } from './components/PdfReadyDialog.jsx';
import { ToastRegion, useToast } from './components/Toast.jsx';
import { currentMonth, daysOfMonth, monthLabel, sameMonth, todayISO } from './lib/date.js';
import { requestPersistentStorage, usePersistentStore } from './lib/store.js';
import { analyzeDay, formatHoursLong, isEmptyEntry } from './lib/time.js';
import { consumeUpdatedFlag, startUpdates } from './lib/update.js';

/** Data de hoje, atualizada ao virar o dia e ao voltar para o app. */
function useToday() {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const refresh = () => setToday(todayISO());
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  return today;
}

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return online;
}

export default function App() {
  const { toast, show: showToast, hide: hideToast } = useToast();
  const [state, dispatch, ready] = usePersistentStore(() => showToast('Não foi possível salvar neste aparelho (armazenamento cheio ou bloqueado).'));
  const today = useToday();
  const online = useOnline();
  const [period, setPeriod] = useState(currentMonth);
  const [editingDay, setEditingDay] = useState(null);
  const [nameOpen, setNameOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdf, setPdf] = useState(null); // PDF gerado aguardando: compartilhar ou baixar

  // Atualização automática: versão nova é baixada e aplicada sozinha (ver src/lib/update.js).
  useEffect(() => startUpdates(), []);
  // Pede ao navegador para manter os dados mesmo com pouco espaço (não depende de internet).
  useEffect(() => { requestPersistentStorage(); }, []);
  useEffect(() => {
    if (consumeUpdatedFlag()) showToast('Aplicativo atualizado. Seus dados continuam salvos.');
  }, [showToast]);

  const days = useMemo(() => daysOfMonth(period), [period]);
  const summary = useMemo(() => {
    let minutes = 0;
    let worked = 0;
    let pending = 0;
    for (const day of days) {
      const entry = state.entries[day.iso];
      if (!entry) continue;
      const info = analyzeDay(entry);
      minutes += info.minutes;
      if (info.minutes > 0) worked += 1;
      if (info.errors.length || info.hasPartial) pending += 1;
    }
    return { minutes, worked, pending };
  }, [days, state.entries]);

  const isCurrentMonth = sameMonth(period, currentMonth(new Date(`${today}T12:00:00`)));
  const todayDay = isCurrentMonth ? days.find((d) => d.iso === today) : null;

  const openDay = useCallback((day) => setEditingDay(day), []);

  const saveDay = (values) => {
    const iso = editingDay.iso;
    dispatch({ type: 'setEntry', iso, entry: values });
    setEditingDay(null);
    requestPersistentStorage();
    showToast(isEmptyEntry(values) ? 'Horários removidos.' : 'Horários salvos.');
  };

  const removeDay = () => {
    const iso = editingDay.iso;
    const previous = state.entries[iso];
    dispatch({ type: 'removeEntry', iso });
    setEditingDay(null);
    showToast('Horários do dia removidos.', {
      label: 'Desfazer',
      onClick: () => dispatch({ type: 'setEntry', iso, entry: previous }),
    });
  };

  // Gera o PDF no aparelho (offline) e abre a janela "Compartilhar / Baixar".
  const generatePdf = async () => {
    if (pdfBusy) return;
    setPdfBusy(true);
    try {
      const { createTimesheetPdf, pdfFileName } = await import('./lib/pdf.js');
      const blob = createTimesheetPdf({ name: state.name, period, entries: state.entries });
      setPdf({
        blob,
        filename: pdfFileName(state.name, period),
        title: `Espelho de ponto de ${monthLabel(period)}`,
        pending: summary.pending,
      });
    } catch (error) {
      console.error(error);
      showToast('Não foi possível gerar o PDF. Tente novamente.');
    } finally {
      setPdfBusy(false);
    }
  };

  const downloadPdf = async () => {
    const { downloadBlob } = await import('./lib/pdf.js');
    downloadBlob(pdf.blob, pdf.filename);
    setPdf(null);
    showToast('PDF baixado.');
  };

  if (!ready) return <div className="boot" aria-busy="true" />;

  if (!state.name) {
    return (
      <>
        <Onboarding onDone={(name) => { dispatch({ type: 'setName', name }); requestPersistentStorage(); }} />
        <ToastRegion toast={toast} onHide={hideToast} />
      </>
    );
  }

  return (
    <div className="app">
      <aside className="app__side">
        <header className="hello">
          <div className="hello__text">
            <p className="hello__greet">
              Olá,
              {!online ? (
                <span className="pill" title="Sem internet: tudo continua funcionando e salvo no aparelho.">
                  <Icon name="offline" className="icon icon--xs" /> Offline
                </span>
              ) : null}
            </p>
            <h1 className="hello__name">{state.name}</h1>
          </div>
          <button className="btn btn--tint btn--compact" type="button" onClick={() => setNameOpen(true)}>
            <Icon name="edit" className="icon icon--sm" />
            Editar nome
          </button>
        </header>

        <MonthNav period={period} onChange={setPeriod} />

        <section className="summary" aria-label="Resumo do mês">
          <p className="summary__label">Horas trabalhadas no mês</p>
          <p className="summary__value">{formatHoursLong(summary.minutes)}</p>
          <p className="summary__meta">
            {summary.worked === 1 ? '1 dia com horas registradas' : `${summary.worked} dias com horas registradas`}
            {summary.pending ? ` · ${summary.pending} incompleto(s)` : ''}
          </p>
          <div className="summary__actions">
            {todayDay ? (
              <button className="btn btn--on-dark" type="button" onClick={() => openDay(todayDay)}>
                <Icon name="clock" />
                Registrar hoje
              </button>
            ) : (
              <button className="btn btn--on-dark" type="button" onClick={() => setPeriod(currentMonth())}>
                <Icon name="today" />
                Ir para o mês atual
              </button>
            )}
            <button className="btn btn--light" type="button" onClick={generatePdf} disabled={pdfBusy} aria-busy={pdfBusy}>
              <Icon name="pdf" />
              {pdfBusy ? 'Gerando…' : 'Gerar PDF'}
            </button>
          </div>
        </section>
      </aside>

      <main className="app__main">
        <DayList days={days} entries={state.entries} today={today} onOpen={openDay} />
      </main>

      <AppFooter />

      <DayEditor
        day={editingDay}
        saved={editingDay ? state.entries[editingDay.iso] : null}
        onSave={saveDay}
        onRemove={removeDay}
        onClose={() => setEditingDay(null)}
      />
      <NameDialog
        open={nameOpen}
        currentName={state.name}
        onSave={(name) => { dispatch({ type: 'setName', name }); setNameOpen(false); showToast('Nome atualizado.'); }}
        onClose={() => setNameOpen(false)}
      />
      <PdfReadyDialog
        pdf={pdf}
        onDownload={downloadPdf}
        onClose={() => setPdf(null)}
        onError={() => showToast('Não foi possível compartilhar. Tente baixar o PDF.')}
      />
      <ToastRegion toast={toast} onHide={hideToast} />
    </div>
  );
}
