import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { pad2, toMinutes } from '../lib/time.js';
import { Dialog } from './Dialog.jsx';

const ITEM_H = 48; // altura de cada número da roda (igual ao CSS .wheel__item)
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

/**
 * Seletor de horário próprio do app (substitui o relógio nativo do Android,
 * que em alguns aparelhos aparece cortado com fonte/tela ampliada).
 * Duas rodas (hora e minuto) com rolagem por "ímã"; funciona com toque, mouse e teclado.
 */
export function TimePicker({ open, label, value, fallback, onPick, onClear, onClose }) {
  return (
    // data-dirty: a atualização automática não recarrega enquanto o seletor está aberto.
    <Dialog open={open} onClose={onClose} className="dialog--picker" aria-labelledby="time-picker-title" data-dirty="true">
      {open ? <PickerBody label={label} value={value} fallback={fallback} onPick={onPick} onClear={onClear} onClose={onClose} /> : null}
    </Dialog>
  );
}

function split(value) {
  const minutes = toMinutes(value);
  return minutes == null ? null : { h: Math.floor(minutes / 60), m: minutes % 60 };
}

function PickerBody({ label, value, fallback, onPick, onClear, onClose }) {
  const start = split(value) ?? split(fallback) ?? { h: 8, m: 0 };
  const [h, setH] = useState(start.h);
  const [m, setM] = useState(start.m);
  const [jump, setJump] = useState(0); // força as rodas a irem para um novo valor (botão "Agora")

  const now = () => {
    const d = new Date();
    setH(d.getHours());
    setM(d.getMinutes());
    setJump((n) => n + 1);
  };

  return (
    <div className="picker">
      <p className="picker__label" id="time-picker-title">{label}</p>
      <p className="picker__value" aria-live="polite">
        <span>{pad2(h)}</span>:<span>{pad2(m)}</span>
      </p>

      <div className="picker__wheels">
        <Wheel items={HOURS} value={h} onChange={setH} label="Hora" jump={jump} />
        <span className="picker__colon" aria-hidden="true">:</span>
        <Wheel items={MINUTES} value={m} onChange={setM} label="Minuto" jump={jump} />
        <div className="picker__band" aria-hidden="true" />
      </div>

      <div className="picker__quick">
        <button className="chip" type="button" onClick={now}>Agora</button>
        {value ? <button className="chip chip--danger" type="button" onClick={onClear}>Limpar</button> : null}
      </div>
      <div className="picker__actions">
        <button className="btn btn--ghost" type="button" onClick={onClose}>Cancelar</button>
        <button className="btn btn--primary" type="button" onClick={() => onPick(`${pad2(h)}:${pad2(m)}`)}>Definir</button>
      </div>
    </div>
  );
}

function Wheel({ items, value, onChange, label, jump }) {
  const ref = useRef(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  // Posição inicial (sem animação) e ao tocar em "Agora". A janela pode ainda
  // não estar visível no primeiro quadro, então tenta até ela ter altura.
  useLayoutEffect(() => {
    let frame = 0;
    let tries = 0;
    const place = () => {
      const el = ref.current;
      if (!el) return;
      if (el.clientHeight === 0 && tries++ < 30) {
        frame = requestAnimationFrame(place);
        return;
      }
      el.scrollTop = valueRef.current * ITEM_H;
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [jump]);

  // Valor muda enquanto a roda gira.
  useEffect(() => {
    const el = ref.current;
    const onScroll = () => {
      const index = Math.min(items.length - 1, Math.max(0, Math.round(el.scrollTop / ITEM_H)));
      if (index !== valueRef.current) onChange(items[index]);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [items, onChange]);

  const go = (index) => {
    const clamped = (index + items.length) % items.length;
    ref.current?.scrollTo({ top: clamped * ITEM_H, behavior: 'smooth' });
    onChange(items[clamped]);
  };

  const onKeyDown = (event) => {
    const step = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5 }[event.key];
    if (step) {
      event.preventDefault();
      go(value + step);
    } else if (event.key === 'Home') {
      event.preventDefault();
      go(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      go(items.length - 1);
    }
  };

  return (
    <div
      ref={ref}
      className="wheel"
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${label}-${value}`}
      onKeyDown={onKeyDown}
    >
      {items.map((item) => (
        <div
          key={item}
          id={`${label}-${item}`}
          role="option"
          aria-selected={item === value}
          className={`wheel__item${item === value ? ' is-selected' : ''}`}
          onClick={() => go(item)}
        >
          {pad2(item)}
        </div>
      ))}
    </div>
  );
}
