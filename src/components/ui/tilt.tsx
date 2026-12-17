"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

/** Curva estandar de Material. Evita el `linear`/`ease` por defecto. */
const EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';
const SETTLE_MS = 260;

/**
 * Indica si merece la pena activar la inclinacion 3D.
 *
 * Solo es true en dispositivos con raton de verdad y sin "reducir movimiento"
 * activado. En movil devuelve false y los componentes no registran ningun
 * listener de raton: el coste en pantallas tactiles es cero.
 */
const useMediaFlags = (): { finePointer: boolean; motionAllowed: boolean } => {
  const [flags, setFlags] = useState({ finePointer: false, motionAllowed: false });

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const update = (): void => {
      setFlags({
        finePointer: finePointer.matches,
        motionAllowed: !reducedMotion.matches,
      });
    };

    update();
    finePointer.addEventListener('change', update);
    reducedMotion.addEventListener('change', update);

    return () => {
      finePointer.removeEventListener('change', update);
      reducedMotion.removeEventListener('change', update);
    };
  }, []);

  return flags;
};

/** True solo con raton de verdad y sin "reducir movimiento" activado. */
export const usePointerTilt = (): boolean => {
  const { finePointer, motionAllowed } = useMediaFlags();
  return finePointer && motionAllowed;
};

export interface TiltProps {
  children: React.ReactNode;
  className?: string;
  /** Angulo maximo en grados. Cuanto mas pequeno es el elemento, menos conviene. */
  maxTilt?: number;
  /** Aumento al pasar el raton. 1 lo desactiva. */
  hoverScale?: number;
  /** Si se pasa, el elemento se renderiza como enlace. */
  href?: string;
  label?: string;
  /**
   * Responder tambien al dedo. Apagado por defecto: en algo que se pulsa
   * competiria con el toque. Util en bloques que solo se miran, como un texto.
   */
  enableTouch?: boolean;
}

/**
 * Envoltorio que inclina a su hijo siguiendo al raton.
 *
 * El `transform` se escribe directamente sobre el nodo dentro de un
 * requestAnimationFrame, sin pasar por el estado de React: no hay un solo
 * re-render mientras se mueve el raton. El rectangulo se mide una vez al
 * entrar, no en cada frame, para no forzar reflows.
 *
 * Los hijos que quieran despegarse del plano solo tienen que usar
 * `translateZ`: este contenedor ya mantiene el espacio 3D.
 */
const Tilt: React.FC<TiltProps> = ({
  children,
  className,
  maxTilt = 7,
  hoverScale = 1.02,
  href,
  label,
  enableTouch = false,
}) => {
  const { finePointer, motionAllowed } = useMediaFlags();
  const enabled = finePointer && motionAllowed;
  const touchEnabled = enableTouch && !finePointer && motionAllowed;
  const nodeRef = useRef<HTMLElement>(null);
  const frameRef = useRef<number | null>(null);
  const boundsRef = useRef<DOMRect | null>(null);
  const pendingRef = useRef({ rotateX: 0, rotateY: 0 });

  const flush = useCallback((): void => {
    frameRef.current = null;
    const node = nodeRef.current;
    if (!node) return;

    const { rotateX, rotateY } = pendingRef.current;
    node.style.transform =
      `perspective(1200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) ` +
      `scale3d(${hoverScale}, ${hoverScale}, 1)`;
  }, [hoverScale]);

  const handleMouseEnter = useCallback((): void => {
    const node = nodeRef.current;
    if (!node) return;
    boundsRef.current = node.getBoundingClientRect();
    node.style.willChange = 'transform';
    // Mientras se sigue al raton no hay transicion: el rAF ya da continuidad.
    node.style.transition = 'none';
  }, []);

  const applyFromPoint = useCallback((clientX: number, clientY: number): void => {
    const bounds = boundsRef.current;
    if (!bounds) return;

    const ratioX = (clientX - bounds.left) / bounds.width;
    const ratioY = (clientY - bounds.top) / bounds.height;

    pendingRef.current = {
      rotateY: (ratioX - 0.5) * maxTilt * 2,
      rotateX: (0.5 - ratioY) * maxTilt * 2,
    };

    if (frameRef.current === null) {
      frameRef.current = window.requestAnimationFrame(flush);
    }
  }, [flush, maxTilt]);

  const handleMouseMove = useCallback((event: React.MouseEvent): void => {
    applyFromPoint(event.clientX, event.clientY);
  }, [applyFromPoint]);

  const reset = useCallback((): void => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    boundsRef.current = null;

    const node = nodeRef.current;
    if (!node) return;
    // Al soltar si hay transicion: el elemento vuelve a su sitio con calma.
    node.style.transition = `transform ${SETTLE_MS}ms ${EASING}`;
    node.style.transform = '';
    node.style.willChange = 'auto';
  }, []);

  const handleTouchStart = useCallback((event: React.TouchEvent): void => {
    const node = nodeRef.current;
    if (!node) return;
    boundsRef.current = node.getBoundingClientRect();
    node.style.willChange = 'transform';
    node.style.transition = 'none';
    applyFromPoint(event.touches[0].clientX, event.touches[0].clientY);
  }, [applyFromPoint]);

  const handleTouchMove = useCallback((event: React.TouchEvent): void => {
    // Sin preventDefault: la pagina tiene que seguir desplazandose con normalidad.
    applyFromPoint(event.touches[0].clientX, event.touches[0].clientY);
  }, [applyFromPoint]);

  useEffect(() => () => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
    }
  }, []);

  const handlers = {
    ...(enabled
      ? {
          onMouseEnter: handleMouseEnter,
          onMouseMove: handleMouseMove,
          onMouseLeave: reset,
        }
      : {}),
    ...(touchEnabled
      ? {
          onTouchStart: handleTouchStart,
          onTouchMove: handleTouchMove,
          onTouchEnd: reset,
          onTouchCancel: reset,
        }
      : {}),
  };

  const shared = {
    className: cn('block [transform-style:preserve-3d]', className),
    style: { transformStyle: 'preserve-3d' as const },
    ...handlers,
  };

  if (href) {
    return (
      <a
        ref={nodeRef as React.RefObject<HTMLAnchorElement>}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        {...shared}
      >
        {children}
      </a>
    );
  }

  return (
    <div ref={nodeRef as React.RefObject<HTMLDivElement>} {...shared}>
      {children}
    </div>
  );
};

export default Tilt;
