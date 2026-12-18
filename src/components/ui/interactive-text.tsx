"use client";

import React, { useCallback, useEffect, useRef } from 'react';
import { cn } from '../../lib/utils';
import { BioSegment } from '../../data/bio';

/** Radio de influencia del puntero, en px. Fuera de el la letra no cambia. */
const RADIUS = 150;
/** Cuanto crece la letra justo bajo el puntero. 1 = nada. */
const MAX_SCALE = 1.14;

/**
 * Color en reposo y color encendido, para texto normal y para destacado. El
 * normal se enciende en azul; el destacado, que ya es azul, en turquesa
 * (cyan-500): oscurecerlo lo acercaba al negro y no se notaba.
 */
const TONES = {
  normal: { from: [15, 23, 42], to: [2, 132, 199] },
  accent: { from: [2, 132, 199], to: [6, 182, 212] },
} as const;

/** Mezcla dos colores. `amount` 0 deja el primero, 1 deja el segundo. */
const mix = (
  from: readonly [number, number, number] | readonly number[],
  to: readonly [number, number, number] | readonly number[],
  amount: number
): string => {
  const channel = (index: number): number =>
    Math.round(from[index] + (to[index] - from[index]) * amount);
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
};

interface Piece {
  char: string;
  accent: boolean;
}

interface Word {
  pieces: Piece[];
  /** Separador que va detras: espacio, salto de parrafo o nada. */
  after: ' ' | '\n\n' | '';
}

/** Parte los trozos de texto en palabras, y cada palabra en letras. */
const toWords = (segments: BioSegment[]): Word[] => {
  const words: Word[] = [];
  let current: Piece[] = [];

  const flush = (after: Word['after']): void => {
    if (current.length > 0 || after === '\n\n') {
      words.push({ pieces: current, after });
      current = [];
    } else if (words.length > 0) {
      words[words.length - 1].after = after;
    }
  };

  segments.forEach(({ text, accent = false }) => {
    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];

      if (char === '\n') {
        // Los parrafos llegan como "\n\n": se consume el segundo.
        if (text[index + 1] === '\n') index += 1;
        flush('\n\n');
        continue;
      }

      if (char === ' ') {
        flush(' ');
        continue;
      }

      current.push({ char, accent });
    }
  });

  flush('');
  return words;
};

interface InteractiveTextProps {
  segments: BioSegment[];
  className?: string;
}

/**
 * Texto cuyas letras se adelantan y giran segun lo cerca que esta el puntero.
 *
 * No inclina el bloque entero: cada letra es su propio objeto 3D, con su propia
 * perspectiva, y reacciona solo a la distancia al cursor.
 *
 * Como se mantiene fluido con varios cientos de letras:
 *
 *  - Las posiciones se miden UNA vez (y al cambiar el tamano), no en cada
 *    frame. Medirlas por frame serian cientos de lecturas de layout.
 *  - Por frame solo se lee un rectangulo, el del contenedor.
 *  - Solo se escribe el estilo de las letras dentro del radio, mas las que
 *    acaban de salir y hay que devolver a su sitio. El resto no se toca.
 *  - Todo ocurre fuera del estado de React: ni un re-render al mover el raton.
 *
 * En tactil responde al dedo mientras se arrastra, sin bloquear el scroll. Con
 * "reducir movimiento" activado no se registra ningun listener y el texto se
 * comporta como texto normal.
 */
const InteractiveText: React.FC<InteractiveTextProps> = ({ segments, className }) => {
  const containerRef = useRef<HTMLParagraphElement>(null);
  const charsRef = useRef<HTMLSpanElement[]>([]);
  const centersRef = useRef<Float64Array>(new Float64Array(0));
  const activeRef = useRef<Uint8Array>(new Uint8Array(0));
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const frameRef = useRef<number | null>(null);

  const words = toWords(segments);
  const plainText = segments.map((segment) => segment.text).join('');

  /** Guarda el centro de cada letra respecto al contenedor. */
  const measure = useCallback((): void => {
    const chars = charsRef.current;
    const centers = new Float64Array(chars.length * 2);

    for (let i = 0; i < chars.length; i += 1) {
      const el = chars[i];
      if (!el) continue;
      centers[i * 2] = el.offsetLeft + el.offsetWidth / 2;
      centers[i * 2 + 1] = el.offsetTop + el.offsetHeight / 2;
    }

    centersRef.current = centers;
    activeRef.current = new Uint8Array(chars.length);
  }, []);

  const paint = useCallback((): void => {
    frameRef.current = null;

    const container = containerRef.current;
    const chars = charsRef.current;
    const centers = centersRef.current;
    const active = activeRef.current;
    if (!container || centers.length === 0) return;

    const pointer = pointerRef.current;

    if (!pointer) {
      for (let i = 0; i < chars.length; i += 1) {
        if (active[i]) {
          chars[i].style.color = '';
          chars[i].style.transform = '';
          active[i] = 0;
        }
      }
      return;
    }

    // Una sola lectura de layout por frame.
    const bounds = container.getBoundingClientRect();
    const px = pointer.x - bounds.left;
    const py = pointer.y - bounds.top;

    for (let i = 0; i < chars.length; i += 1) {
      const dx = centers[i * 2] - px;
      const dy = centers[i * 2 + 1] - py;
      const distance = Math.hypot(dx, dy);
      const el = chars[i];

      if (distance > RADIUS) {
        if (active[i]) {
          el.style.color = '';
          el.style.transform = '';
          active[i] = 0;
        }
        continue;
      }

      // 1 justo bajo el puntero, 0 en el borde. Al cuadrado para que la luz
      // quede concentrada en vez de tenir medio parrafo por igual.
      const linear = 1 - distance / RADIUS;
      const strength = linear * linear;

      const tone = el.dataset.accent === '1' ? TONES.accent : TONES.normal;
      el.style.color = mix(tone.from, tone.to, strength);
      el.style.transform = `scale(${(1 + (MAX_SCALE - 1) * strength).toFixed(3)})`;
      active[i] = 1;
    }
  }, []);

  const schedule = useCallback((): void => {
    if (frameRef.current === null) {
      frameRef.current = window.requestAnimationFrame(paint);
    }
  }, [paint]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Sin raton no hay efecto: en tactil no aporta nada y no se registra nada.
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    measure();

    const onPointerMove = (event: MouseEvent): void => {
      pointerRef.current = { x: event.clientX, y: event.clientY };
      schedule();
    };

    const onLeave = (): void => {
      pointerRef.current = null;
      schedule();
    };

    container.addEventListener('mousemove', onPointerMove);
    container.addEventListener('mouseleave', onLeave);

    const observer = new ResizeObserver(measure);
    observer.observe(container);

    return () => {
      container.removeEventListener('mousemove', onPointerMove);
      container.removeEventListener('mouseleave', onLeave);
      observer.disconnect();
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, [measure, schedule]);

  charsRef.current = [];
  let charIndex = 0;

  return (
    <>
      {/* El texto troceado no se lee bien letra a letra, asi que se oculta a
          los lectores de pantalla y se les ofrece la version corrida. */}
      <span className="sr-only">{plainText}</span>

      <p ref={containerRef} aria-hidden="true" className={cn('relative select-none', className)}>
        {words.map((word, wordIndex) => (
          <React.Fragment key={wordIndex}>
            {word.pieces.length > 0 && (
              <span className="inline-block whitespace-nowrap">
                {word.pieces.map((piece, pieceIndex) => {
                  const index = charIndex;
                  charIndex += 1;
                  return (
                    <span
                      key={pieceIndex}
                      ref={(el) => {
                        if (el) charsRef.current[index] = el;
                      }}
                      data-accent={piece.accent ? '1' : '0'}
                      className={cn(
                        'inline-block transition-[color,transform] duration-200 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)]',
                        piece.accent && 'font-semibold italic text-sky-600'
                      )}
                    >
                      {piece.char}
                    </span>
                  );
                })}
              </span>
            )}
            {word.after === ' ' && ' '}
            {word.after === '\n\n' && (
              <>
                <br />
                <br />
              </>
            )}
          </React.Fragment>
        ))}
      </p>
    </>
  );
};

export default InteractiveText;
