import { useEffect, useState, useSyncExternalStore } from 'react';
import { detectPlatform, installState, promptInstall, subscribeInstall, waitForPrompt } from '../lib/install.js';
import { startUpdates } from '../lib/update.js';
import { Icon } from './Icon.jsx';

const LOGO = `${import.meta.env.BASE_URL}icons/icon.svg`;

let snapshot = installState();
const getSnapshot = () => {
  const next = installState();
  if (next.canPrompt !== snapshot.canPrompt || next.installed !== snapshot.installed) snapshot = next;
  return snapshot;
};

/**
 * O iPhone/iPad não permite instalar por botão (regra da Apple): só pelo Compartilhar do Safari.
 * Nos demais, o botão abre direto a janela de instalação do navegador.
 */
const IOS_STEPS = [
  <>Toque em <strong>Compartilhar</strong> (quadrado com seta para cima) na barra do Safari.</>,
  <>Escolha <strong>Adicionar à Tela de Início</strong> e toque em <strong>Adicionar</strong>.</>,
];

/**
 * Tela mostrada quando o app é aberto como site (no navegador): ele só funciona instalado.
 * Aqui nada é lido nem gravado; os dados só existem dentro do app instalado.
 */
export function InstallGate() {
  const { canPrompt, installed } = useSyncExternalStore(subscribeInstall, getSnapshot);
  const [platform] = useState(detectPlatform);
  const [dismissed, setDismissed] = useState(false);
  const [help, setHelp] = useState(null); // null | 'ios' | 'retry' | 'unavailable'
  const [busy, setBusy] = useState(false);

  // Mantém o service worker: o app instalado precisa dele para abrir offline e se atualizar.
  useEffect(() => startUpdates(), []);

  // Abre direto a janela de instalação do navegador. Se ela ainda não estiver pronta
  // (a página acabou de abrir), espera alguns segundos por ela antes de desistir.
  const install = async () => {
    if (platform === 'ios') {
      setHelp('ios');
      return;
    }
    setDismissed(false);
    setHelp(null);
    if (!canPrompt) {
      setBusy(true);
      const ready = await waitForPrompt(3000);
      setBusy(false);
      if (!ready) {
        setHelp('unavailable');
        return;
      }
    }
    const outcome = await promptInstall();
    setDismissed(outcome === 'dismissed');
    if (outcome === 'retry') setHelp('retry');
    else if (outcome === 'unavailable') setHelp('unavailable');
  };

  return (
    <main className="onboarding install-gate">
      <div className="onboarding__card">
        <img className="onboarding__logo" src={LOGO} alt="" width="72" height="72" />
        <p className="onboarding__eyebrow">Gestor de Pontos</p>

        {installed ? (
          <>
            <h1 className="onboarding__title">App instalado</h1>
            <p className="onboarding__text">
              Feche esta página e abra o app pelo ícone <strong>Pontos</strong> na tela inicial.
            </p>
          </>
        ) : (
          <>
            <h1 className="onboarding__title">Instale o app para usar</h1>
            <p className="onboarding__text">
              O Gestor de Pontos só funciona instalado no celular. Assim seus horários ficam guardados apenas no
              aparelho, dentro do app, e nada fica salvo no navegador.
            </p>

            <button className="btn btn--primary btn--block btn--lg install-gate__cta" type="button" aria-busy={busy} disabled={busy} onClick={install}>
              <Icon name="install" />
              {busy ? 'Preparando…' : 'Instalar app'}
            </button>

            {help === 'ios' ? (
              <ol className="install-gate__steps">
                {IOS_STEPS.map((step, index) => <li key={index}>{step}</li>)}
              </ol>
            ) : null}

            <p className="install-gate__hint" role="status">
              {dismissed
                ? 'A instalação foi cancelada. Toque em Instalar app quando quiser continuar.'
                : help === 'retry'
                  ? 'O navegador está pronto. Toque em Instalar app de novo.'
                  : help === 'unavailable'
                  ? 'Este navegador não liberou a instalação. Abra o link no Chrome (Android) ou no Edge e toque em Instalar app de novo.'
                  : ''}
            </p>
            <p className="install-gate__hint">
              Já instalou? Abra pelo ícone <strong>Pontos</strong> na tela inicial.
            </p>
          </>
        )}

        <p className="onboarding__privacy">
          <Icon name="check" className="icon icon--sm" />
          Seus dados ficam salvos apenas neste aparelho.
        </p>
      </div>
    </main>
  );
}
