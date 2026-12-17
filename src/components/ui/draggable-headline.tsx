"use client";

import React, { useCallback, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

/** Movimiento, en px, por debajo del cual un arrastre cuenta como clic. */
const CLICK_THRESHOLD = 4;
/** Inclinacion maxima que coge una letra al soltarla, en grados. */
const MAX_DROP_TILT = 12;

export interface HeadlineSegment {
  text: string;
  /** Clases del texto: color, cursiva, peso. */
  className?: string;
}

interface Offset {
  x: number;
  y: number;
}

interface Letter {
  char: string;
  className?: string;
  /** Indice global, el que ordena la entrada y guarda la posicion. */
  index: number;
}

interface WordGroup {
  letters: Letter[];
  /** Si detras va un espacio que puede partir la linea. */
  space: boolean;
}

/** Parte los trozos en palabras y cada palabra en letras numeradas. */
const toWordGroups = (segments: HeadlineSegment[]): WordGroup[] => {
  const groups: WordGroup[] = [];
  let current: Letter[] = [];
  let index = 0;

  const flush = (space: boolean): void => {
    if (current.length > 0) {
      groups.push({ letters: current, space });
      current = [];
    } else if (space && groups.length > 0) {
      groups[groups.length - 1].space = true;
    }
  };

  segments.forEach(({ text, className }) => {
    // split('') y no for...of: el objetivo de compilacion es ES5. Vale para
    // letras acentuadas, que son todas de un solo code unit.
    text.split('').forEach((char) => {
      if (char === ' ') {
        flush(true);
        return;
      }
      current.push({ char, className, index });
      index += 1;
    });
  });

  flush(false);
  return groups;
};

interface DraggableHeadlineProps {
  segments: HeadlineSegment[];
  className?: string;
  /** Texto corrido para lectores de pantalla. */
  label: string;
}

/**
 * Titular cuyas letras se pueden arrastrar y soltar donde se quiera.
 *
 * Como esta montado:
 *
 *  - Cada letra ocupa su hueco normal en el texto. Lo que se mueve es una capa
 *    por encima, con `transform`, asi que el titular NUNCA se reorganiza por
 *    mucho que se desplacen las letras.
 *  - Mientras una letra esta fuera de su sitio, en el hueco queda su silueta
 *    parpadeando, que marca de donde salio.
 *  - Un clic sin arrastre devuelve la letra a su hueco.
 *
 * Durante el arrastre el `transform` se escribe directamente sobre el nodo, sin
 * pasar por el estado de React: no hay re-renders mientras se mueve el dedo o
 * el raton. El estado solo se toca al empezar y al soltar.
 *
 * Usa Pointer Events, que cubren raton, dedo y lapiz con el mismo codigo, y
 * `setPointerCapture` para que la letra siga al puntero aunque se salga de ella.
 */
const DraggableHeadline: React.FC<DraggableHeadlineProps> = ({
  segments,
  className,
  label,
}) => {
  const groups = toWordGroups(segments);

  const [offsets, setOffsets] = useState<Record<number, Offset>>({});
  const [dragging, setDragging] = useState<number | null>(null);

  const nodesRef = useRef<Record<number, HTMLSpanElement | null>>({});
  const dragRef = useRef<{
    index: number;
    startX: number;
    startY: number;
    origin: Offset;
    moved: number;
  } | null>(null);
  const frameRef = useRef<number | null>(null);
  const pendingRef = useRef<Offset>({ x: 0, y: 0 });

  const paint = useCallback((): void => {
    frameRef.current = null;
    const drag = dragRef.current;
    if (!drag) return;

    const node = nodesRef.current[drag.index];
    if (!node) return;

    const { x, y } = pendingRef.current;
    const tilt = Math.max(-MAX_DROP_TILT, Math.min(MAX_DROP_TILT, x * 0.06));
    node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg)`;
  }, []);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLSpanElement>, index: number): void => {
      const node = nodesRef.current[index];
      if (!node) return;

      node.setPointerCapture(event.pointerId);
      node.style.transition = 'none';

      dragRef.current = {
        index,
        startX: event.clientX,
        startY: event.clientY,
        origin: offsets[index] ?? { x: 0, y: 0 },
        moved: 0,
      };
      pendingRef.current = dragRef.current.origin;

      setDragging(index);
    },
    [offsets]
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLSpanElement>): void => {
      const drag = dragRef.current;
      if (!drag) return;

      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));

      pendingRef.current = { x: drag.origin.x + dx, y: drag.origin.y + dy };
      if (frameRef.current === null) {
        frameRef.current = window.requestAnimationFrame(paint);
      }
    },
    [paint]
  );

  const onPointerUp = useCallback((): void => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDragging(null);
    if (!drag) return;

    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    const node = nodesRef.current[drag.index];
    if (node) node.style.transition = '';

    // Un clic seco devuelve la letra a su hueco; un arrastre la deja donde este.
    const isClick = drag.moved < CLICK_THRESHOLD;
    const next = isClick ? { x: 0, y: 0 } : pendingRef.current;

    setOffsets((current) => {
      const updated = { ...current };
      if (next.x === 0 && next.y === 0) {
        delete updated[drag.index];
      } else {
        updated[drag.index] = next;
      }
      return updated;
    });

    if (node && isClick) node.style.transform = '';
  }, []);

  return (
    <div className={cn('relative', className)}>
      <span className="sr-only">{label}</span>

      <p aria-hidden="true" className="select-none">
        {groups.map((group, groupIndex) => (
          <React.Fragment key={groupIndex}>
            <span className="inline-block whitespace-nowrap">
              {group.letters.map((letter) => {
                const offset = offsets[letter.index];
                const isOut = Boolean(offset) || dragging === letter.index;

                return (
                  <span key={letter.index} className="relative inline-block">
                    {/* Silueta del hueco: solo mientras la letra esta fuera. */}
                    {isOut && (
                      <span
                        className="pointer-events-none absolute inset-0 animate-slot-blink motion-reduce:animate-none"
                        style={{
                          color: 'transparent',
                          WebkitTextStrokeWidth: '1.5px',
                          WebkitTextStrokeColor: 'rgba(2, 132, 199, 0.6)',
                        }}
                      >
                        {letter.char}
                      </span>
                    )}

                    <span
                      ref={(node) => {
                        nodesRef.current[letter.index] = node;
                      }}
                      onPointerDown={(event) => onPointerDown(event, letter.index)}
                      onPointerMove={onPointerMove}
                      onPointerUp={onPointerUp}
                      onPointerCancel={onPointerUp}
                      style={{
                        transform: offset
                          ? `translate(${offset.x}px, ${offset.y}px) rotate(${Math.max(
                              -MAX_DROP_TILT,
                              Math.min(MAX_DROP_TILT, offset.x * 0.06)
                            ).toFixed(1)}deg)`
                          : undefined,
                        touchAction: 'none',
                        animationDelay: `${letter.index * 0.045}s`,
                      }}
                      className={cn(
                        'relative inline-block animate-letter-in cursor-grab touch-none',
                        'transition-transform duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]',
                        'motion-reduce:animate-none',
                        dragging === letter.index && 'z-20 cursor-grabbing',
                        letter.className
                      )}
                    >
                      {letter.char}
                    </span>
                  </span>
                );
              })}
            </span>
            {group.space && ' '}
          </React.Fragment>
        ))}
      </p>

    </div>
  );
};

export default DraggableHeadline;
