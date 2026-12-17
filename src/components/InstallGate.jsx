import { useEffect, useState, useSyncExternalStore } from 'react';
import { detectPlatform, installState, promptInstall, subscribeInstall } from '../lib/install.js';
import { startUpdates } from '../lib/update.js';
import { Icon } from './Icon.jsx';

const LOGO = `${import.meta.env.BASE_URL}icons/icon.svg`;
const APP_URL = `${window.location.host}${import.meta.env.BASE_URL}`;

let snapshot = installState();
const getSnapshot = () => {
  const next = installState();
  if (next.canPrompt !== snapshot.canPrompt || next.installed !== snapshot.installed) snapshot = next;
  return snapshot;
};

const STEPS = {
  ios: [
    <>Toque em <strong>Compartilhar</strong> (quadrado com seta para cima) na barra do navegador.</>,
    <>Escolha <strong>Adicionar à Tela de Início</strong> e toque em <strong>Adicionar</strong>.</>,
    <>Abra o app pelo ícone <strong>Pontos</strong> na tela inicial.</>,
  ],
  android: [
    <>Toque no menu <strong>⋮</strong> do navegador.</>,
    <>Escolha <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</>,
    <>Abra o app pelo ícone <strong>Pontos</strong> na tela inicial.</>,
  ],
  desktop: [
    <>Abra <strong>{APP_URL}</strong> no celular.</>,
    <>Instale pelo botão <strong>Instalar app</strong> ou pelo menu do navegador.</>,
    <>Abra o app pelo ícone <strong>Pontos</strong> na tela inicial.</>,
  ],
};

const HINTS = {
  ios: 'Se a opção não aparecer, abra este endereço no Safari.',
  android: 'Se a opção não aparecer, abra este endereço no Chrome.',
  desktop: 'No computador, o Chrome e o Edge também instalam pelo ícone de instalação na barra de endereço.',
};

/**
 * Tela mostrada quando o app é aberto como site (no navegador): ele só funciona instalado.
 * Aqui nada é lido nem gravado; os dados só existem dentro do app instalado.
 */
export function InstallGate() {
  const { canPrompt, installed } = useSyncExternalStore(subscribeInstall, getSnapshot);
  const [platform] = useState(detectPlatform);
  const [dismissed, setDismissed] = useState(false);

  // Mantém o service worker: o app instalado precisa dele para abrir offline e se atualizar.
  useEffect(() => startUpdates(), []);

  const install = async () => {
    const outcome = await promptInstall();
    setDismissed(outcome === 'dismissed');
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

            {canPrompt ? (
              <button className="btn btn--primary btn--block btn--lg install-gate__cta" type="button" onClick={install}>
                <Icon name="install" />
                Instalar app
              </button>
            ) : (
              <ol className="install-gate__steps">
                {STEPS[platform].map((step, index) => <li key={index}>{step}</li>)}
              </ol>
            )}

            <p className="install-gate__hint" role="status">
              {dismissed ? 'A instalação foi cancelada. Toque em Instalar app quando quiser continuar.' : canPrompt ? '' : HINTS[platform]}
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
