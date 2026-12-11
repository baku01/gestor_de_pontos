import { useEffect, useState } from 'react';
import { BUILD_ID, checkForUpdate, updatesSupported } from '../lib/update.js';
import { Icon } from './Icon.jsx';

const MESSAGES = {
  checking: 'Procurando atualização…',
  current: 'Você já está na versão mais recente.',
  installing: 'Atualizando… o app vai reiniciar sozinho. Seus dados continuam salvos.',
  offline: 'Sem conexão para verificar agora. O app continua funcionando offline.',
  unsupported: 'Atualização automática indisponível neste modo.',
};

const buildLabel = new Date(BUILD_ID).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Botão "Instalar app" quando o navegador oferece (Android/Chrome/Edge). */
function useInstallPrompt() {
  const [prompt, setPrompt] = useState(null);
  useEffect(() => {
    const onPrompt = (event) => { event.preventDefault(); setPrompt(event); };
    const onInstalled = () => setPrompt(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);
  const install = async () => {
    if (!prompt) return;
    prompt.prompt();
    await prompt.userChoice.catch(() => {});
    setPrompt(null);
  };
  return [Boolean(prompt), install];
}

/** Rodapé: instalar, versão instalada e verificação manual (a automática já roda sozinha). */
export function AppFooter() {
  const [status, setStatus] = useState(null);
  const [canInstall, install] = useInstallPrompt();

  const onCheck = async () => {
    setStatus('checking');
    setStatus(await checkForUpdate());
  };

  return (
    <footer className="app-footer">
      {canInstall ? (
        <button className="btn btn--tint btn--compact" type="button" onClick={install}>
          <Icon name="install" />
          Instalar app
        </button>
      ) : null}
      <p className="app-footer__text">Dados salvos apenas neste aparelho · Versão de {buildLabel}</p>
      {updatesSupported ? (
        <button className="btn btn--text btn--compact" type="button" disabled={status === 'checking' || status === 'installing'} onClick={onCheck}>
          <Icon name="refresh" />
          Verificar atualizações
        </button>
      ) : null}
      <p className="app-footer__status" role="status">{status ? MESSAGES[status] : ''}</p>
    </footer>
  );
}
