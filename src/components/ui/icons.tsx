"use client";

import React from 'react';
import { cn } from '../../lib/utils';

export interface IconProps {
  className?: string;
}

/**
 * Base comun de los iconos propios.
 *
 * Rejilla de 24, mismo grosor de trazo y remates redondeados, para que se lean
 * como un juego. El color lo heredan del texto (`currentColor`).
 */
const Glyph: React.FC<IconProps & { children: React.ReactNode }> = ({
  className,
  children,
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    className={cn('h-6 w-6', className)}
  >
    {children}
  </svg>
);

/**
 * Expandir: cuatro esquinas abiertas hacia fuera.
 *
 * Indica que una imagen se abre en grande, con la misma idea minimalista que la
 * flecha de volver arriba y sin recurrir a una lupa.
 */
export const ExpandIcon: React.FC<IconProps> = (props) => (
  <Glyph {...props}>
    <path d="M4 9V5.25a1.25 1.25 0 0 1 1.25-1.25H9" />
    <path d="M15 4h3.75A1.25 1.25 0 0 1 20 5.25V9" />
    <path d="M20 15v3.75A1.25 1.25 0 0 1 18.75 20H15" />
    <path d="M9 20H5.25A1.25 1.25 0 0 1 4 18.75V15" />
  </Glyph>
);

/** Flecha lateral, apuntando a la derecha; se gira para la izquierda. */
export const ChevronIcon: React.FC<IconProps> = (props) => (
  <Glyph {...props}>
    <path d="M9.5 5.5 16 12l-6.5 6.5" />
  </Glyph>
);

/** Aspa para quitar o cerrar. */
export const CloseIcon: React.FC<IconProps> = (props) => (
  <Glyph {...props}>
    <path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" />
  </Glyph>
);
