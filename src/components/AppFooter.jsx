import { useState } from 'react';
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

/** Rodapé: versão instalada e verificação manual (a automática já roda sozinha). */
export function AppFooter() {
  const [status, setStatus] = useState(null);

  const onCheck = async () => {
    setStatus('checking');
    setStatus(await checkForUpdate());
  };

  return (
    <footer className="app-footer">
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
