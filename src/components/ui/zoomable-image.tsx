"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/utils';
import { ExpandIcon } from './icons';

interface ZoomableImageProps {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Imagen que se abre en grande al hacer clic y se cierra con otro clic.
 *
 * La capa ampliada se monta con un portal sobre el `body`. Es necesario: si
 * colgase del sitio donde esta la miniatura, heredaria la inclinacion 3D del
 * contenedor y sus limites, y no podria ocupar la pantalla.
 */
const ZoomableImage: React.FC<ZoomableImageProps> = ({ src, alt, className }) => {
  const [open, setOpen] = useState(false);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') close();
    };

    // Mientras la imagen esta abierta, la pagina de detras no se desplaza.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, close]);

  return (
    <>
      {/* El indicador va sobre la imagen y no en el cursor: asi tambien se ve
          en movil, donde no hay puntero que cambiar. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Ampliar imagen: ${alt}`}
        className="group relative block w-full cursor-pointer appearance-none border-0 bg-transparent p-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
      >
        <img src={src} alt={alt} className={cn('block', className)} />
        <span className="pointer-events-none absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-md bg-slate-900/55 text-white opacity-70 transition-opacity duration-150 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)] group-hover:opacity-100">
          <ExpandIcon className="h-5 w-5" />
        </span>
      </button>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            onClick={close}
            className="fixed inset-0 z-50 flex cursor-zoom-out items-center justify-center bg-slate-900/90 p-4 sm:p-8"
          >
            <img
              src={src}
              alt={alt}
              className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar"
              className="absolute right-4 top-4 rounded-md px-3 py-2 text-2xl leading-none text-white/80 transition-colors duration-150 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              ×
            </button>
          </div>,
          document.body
        )}
    </>
  );
};

export default ZoomableImage;
