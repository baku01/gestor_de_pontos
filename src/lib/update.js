/**
 * Atualização automática do app instalado (PWA) — mesmo mecanismo do projeto
 * "Ordem de Chegada":
 *
 * - Procura versão nova ao abrir, ao voltar para o app, ao voltar a internet
 *   e a cada 15 minutos (registration.update(), sem cache HTTP).
 * - O service worker novo baixa tudo, assume sozinho (skipWaiting + claim) e
 *   avisa a página (SW_ACTIVATED). A página então recarrega sozinha, SEM pedir
 *   confirmação. Se a pessoa estiver no meio de uma edição (janela aberta com
 *   alterações), o recarregamento espera ela terminar, para não perder nada.
 * - O nome e os horários ficam em localStorage: atualizar NÃO apaga nada.
 */
export const BUILD_ID = __BUILD_ID__;
export const updatesSupported = import.meta.env.PROD && 'serviceWorker' in navigator;

const AUTO_CHECK_MS = 15 * 60_000;
const MIN_GAP_MS = 30_000;
const IDLE_POLL_MS = 1500;
export const UPDATED_FLAG = 'gestor-de-pontos:updated';

let registration = null;
let lastCheck = 0;

async function runCheck() {
  if (!registration) return 'unsupported';
  lastCheck = Date.now();
  try {
    await registration.update();
  } catch {
    return 'offline';
  }
  return registration.installing || registration.waiting ? 'installing' : 'current';
}

/** Verificação pedida pelo usuário. Se houver versão nova, a página recarrega sozinha. */
export function checkForUpdate() {
  return runCheck();
}

/** Há uma edição em andamento? Então o recarregamento espera. */
export function isUserBusy() {
  return Boolean(document.querySelector('dialog[open][data-dirty="true"]'));
}

function applyUpdate() {
  try {
    sessionStorage.setItem(UPDATED_FLAG, '1');
  } catch { /* sem sessionStorage: só não mostra o aviso */ }
  window.location.reload();
}

/** Recarrega agora ou assim que a edição em andamento terminar (salvar/cancelar). */
function applyWhenIdle() {
  if (!isUserBusy()) {
    applyUpdate();
    return;
  }
  const timer = setInterval(() => {
    if (!isUserBusy()) {
      clearInterval(timer);
      applyUpdate();
    }
  }, IDLE_POLL_MS);
}

/** @returns {() => void} desfaz os ouvintes */
export function startUpdates() {
  if (!updatesSupported) return () => {};

  let applying = false;
  const onMessage = (event) => {
    const data = event.data;
    if (data?.type !== 'SW_ACTIVATED' || data.build === BUILD_ID || applying) return; // mesma versão: nada a fazer
    applying = true;
    applyWhenIdle();
  };
  navigator.serviceWorker.addEventListener('message', onMessage);

  const maybeCheck = () => {
    if (document.visibilityState === 'visible' && Date.now() - lastCheck > MIN_GAP_MS) runCheck();
  };
  const timer = setInterval(maybeCheck, AUTO_CHECK_MS);
  document.addEventListener('visibilitychange', maybeCheck);
  window.addEventListener('online', maybeCheck);
  window.addEventListener('focus', maybeCheck);

  let cancelled = false;
  const register = () => {
    const base = import.meta.env.BASE_URL; // /gestor_de_pontos/
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base, updateViaCache: 'none' })
      .then((reg) => {
        if (cancelled) return;
        registration = reg;
        runCheck();
      })
      .catch(() => {});
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });

  return () => {
    cancelled = true;
    clearInterval(timer);
    navigator.serviceWorker.removeEventListener('message', onMessage);
    document.removeEventListener('visibilitychange', maybeCheck);
    window.removeEventListener('online', maybeCheck);
    window.removeEventListener('focus', maybeCheck);
  };
}

/** true uma única vez logo depois de uma atualização automática (para mostrar um aviso discreto). */
export function consumeUpdatedFlag() {
  try {
    const flag = sessionStorage.getItem(UPDATED_FLAG);
    sessionStorage.removeItem(UPDATED_FLAG);
    return flag === '1';
  } catch {
    return false;
  }
}
