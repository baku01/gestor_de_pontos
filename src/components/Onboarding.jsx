import { useState } from 'react';
import { NAME_MAX, cleanName } from '../lib/store.js';
import { Icon } from './Icon.jsx';

const LOGO = `${import.meta.env.BASE_URL}icons/icon.svg`;

/** Primeiro acesso: pede o nome, que fica salvo no aparelho e vai para o PDF. */
export function Onboarding({ onDone }) {
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);
  const clean = cleanName(name);
  const invalid = touched && !clean;

  const submit = (event) => {
    event.preventDefault();
    setTouched(true);
    if (clean) onDone(clean);
  };

  return (
    <main className="onboarding">
      <div className="onboarding__card">
        <img className="onboarding__logo" src={LOGO} alt="" width="72" height="72" />
        <p className="onboarding__eyebrow">Gestor de Pontos</p>
        <h1 className="onboarding__title">Seu espelho de ponto, no bolso</h1>
        <p className="onboarding__text">
          Registre os horários de cada dia, veja as horas trabalhadas calculadas na hora e gere o espelho de ponto em PDF.
          Funciona mesmo sem internet.
        </p>

        <form className="onboarding__form" onSubmit={submit} noValidate>
          <label className="field-label" htmlFor="onboarding-name">Como você se chama?</label>
          <input
            id="onboarding-name"
            className={`text-input${invalid ? ' text-input--error' : ''}`}
            type="text"
            autoComplete="name"
            autoCapitalize="words"
            enterKeyHint="done"
            maxLength={NAME_MAX}
            placeholder="Nome do funcionário"
            value={name}
            aria-invalid={invalid}
            aria-describedby="onboarding-help"
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched(true)}
            autoFocus
          />
          <p id="onboarding-help" className={`field-help${invalid ? ' field-help--error' : ''}`}>
            {invalid ? 'Digite seu nome para continuar.' : 'Ele aparece no app e no cabeçalho do PDF.'}
          </p>
          <button className="btn btn--primary btn--block" type="submit">
            Começar
            <Icon name="next" />
          </button>
        </form>

        <p className="onboarding__privacy">
          <Icon name="check" className="icon icon--sm" />
          Seus dados ficam salvos apenas neste aparelho.
        </p>
      </div>
    </main>
  );
}
