import { useEffect, useReducer, useRef, useState } from 'react';
import { backupGet, backupPut } from './backup.js';
import { ISO_DATE } from './date.js';
import { cleanEntry, isEmptyEntry } from './time.js';

/*
 * Estado salvo SOMENTE no aparelho (localStorage). Nada é enviado à internet.
 * Atualizações do app trocam apenas os arquivos do cache do service worker;
 * esta chave nunca é apagada por elas.
 *
 * { version: 1, name: "Pedro", entries: { "2026-12-01": { e1, s1, e2, s2 } } }
 */
export const STORAGE_KEY = 'gestor-de-pontos:v1';
export const NAME_MAX = 80;

export const defaultState = () => ({ version: 1, name: '', entries: {} });

export function cleanName(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
}

/** Valida e normaliza qualquer coisa lida do armazenamento. */
export function sanitize(raw) {
  const state = defaultState();
  if (!raw || typeof raw !== 'object') return state;
  state.name = cleanName(raw.name);
  if (raw.entries && typeof raw.entries === 'object') {
    for (const [iso, entry] of Object.entries(raw.entries)) {
      if (!ISO_DATE.test(iso)) continue;
      const clean = cleanEntry(entry);
      if (!isEmptyEntry(clean)) state.entries[iso] = clean;
    }
  }
  return state;
}

/** Lê o localStorage. found = havia dados salvos e válidos. */
export function readLocal() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (!text) return { state: defaultState(), found: false };
    return { state: sanitize(JSON.parse(text)), found: true };
  } catch {
    return { state: defaultState(), found: false };
  }
}

export function loadState() {
  return readLocal().state;
}

const hasData = (state) => Boolean(state.name) || Object.keys(state.entries).length > 0;

function reducer(state, action) {
  switch (action.type) {
    case 'setName':
      return { ...state, name: cleanName(action.name) };
    case 'setEntry': {
      const entries = { ...state.entries };
      const clean = cleanEntry(action.entry);
      if (isEmptyEntry(clean)) delete entries[action.iso];
      else entries[action.iso] = clean;
      return { ...state, entries };
    }
    case 'removeEntry': {
      if (!state.entries[action.iso]) return state;
      const entries = { ...state.entries };
      delete entries[action.iso];
      return { ...state, entries };
    }
    case 'replace':
      return action.state;
    default:
      return state;
  }
}

/**
 * Estado + gravação automática no aparelho.
 *
 * Cada alteração é salva na hora em DOIS lugares locais: localStorage (leitura
 * instantânea ao abrir) e IndexedDB (cópia de segurança). Se o localStorage
 * estiver vazio ou corrompido, os dados são recuperados do IndexedDB.
 * Nada disso é tocado por atualizações do app, por fechar o app ou por ficar offline.
 *
 * @returns {[state, dispatch, ready]} ready = false só enquanto confere a cópia de segurança
 */
export function usePersistentStore(onSaveError) {
  const [initial] = useState(readLocal);
  const [state, dispatch] = useReducer(reducer, initial.state);
  const [ready, setReady] = useState(initial.found);
  const skipSave = useRef(false);
  const onSaveErrorRef = useRef(onSaveError);
  onSaveErrorRef.current = onSaveError;

  // Ao abrir sem dados no localStorage: tenta recuperar a cópia do IndexedDB.
  useEffect(() => {
    if (initial.found) return undefined;
    let cancelled = false;
    const timeout = new Promise((resolve) => { setTimeout(resolve, 2000, null); });
    Promise.race([backupGet(STORAGE_KEY), timeout])
      .then((saved) => {
        if (cancelled || !saved) return;
        const restored = sanitize(saved);
        if (hasData(restored)) dispatch({ type: 'replace', state: restored });
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; };
  }, [initial]);

  useEffect(() => {
    if (skipSave.current) { skipSave.current = false; return; }
    // Estado vazio (antes do primeiro acesso) nunca sobrescreve dados salvos.
    if (!hasData(state)) return;
    let localOk = true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      localOk = false;
    }
    backupPut(STORAGE_KEY, state)
      .catch(() => { if (!localOk) onSaveErrorRef.current?.(); });
  }, [state]);

  // Outra aba/janela do app alterou os dados: mostra a versão mais nova.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY || event.newValue == null) return;
      skipSave.current = true;
      dispatch({ type: 'replace', state: loadState() });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return [state, dispatch, ready];
}

/** Pede ao navegador para não apagar os dados quando faltar espaço. */
export function requestPersistentStorage() {
  navigator.storage?.persist?.().catch(() => {});
}
