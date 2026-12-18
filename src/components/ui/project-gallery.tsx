"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';
import { useOnScreen } from '../../lib/use-on-screen';
import { ChevronIcon } from './icons';
import type { GalleryClip } from '../../types';

/** Desplazamiento horizontal, en px, a partir del cual cuenta como deslizar. */
const SWIPE_DISTANCE = 40;

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Zonas laterales para pasar de clip: todo el lado es pulsable, y una sombra
 * suave pegada al borde lo marca sin tapar el video. El foco del teclado se
 * senala en la flecha: un recuadro alrededor de toda la zona cortaba la imagen.
 */
const sideClass =
  'group absolute top-0 z-10 flex w-1/5 items-center from-slate-900/45 to-transparent to-50% px-1 text-white opacity-80 transition-opacity duration-200 [-webkit-tap-highlight-color:transparent] hover:opacity-100 focus:outline-none focus-visible:opacity-100';
const chevronClass = 'h-7 w-7 rounded-full drop-shadow group-focus-visible:bg-slate-900/70';

interface ProjectGalleryProps {
  clips: GalleryClip[];
  title: string;
  /** En movil la leyenda del clip solo se ensena cuando la ficha esta desplegada. */
  mobileCaption?: boolean;
  showCaption?: boolean;
  /** Proporcion del video si no es 16:9, p. ej. '800 / 506'. */
  ratio?: string;
  /** Con fondo, el video se ve entero y ese color rellena lo que sobre. */
  backdrop?: string;
}

/**
 * Carrusel de clips de un proyecto.
 *
 * Los clips se reproducen como un carrete: al acabar uno empieza el siguiente.
 * Tambien se cambia pulsando los laterales, con las pestanas o deslizando el
 * dedo. Una barra en el borde inferior muestra el avance del clip en curso.
 *
 * Rendimiento: solo se reproduce el clip visible, y solo mientras el carrusel
 * esta en pantalla; los demas no se descargan hasta que les toca. El avance se
 * escribe directamente en el nodo, sin estado de React.
 */
const ProjectGallery: React.FC<ProjectGalleryProps> = ({ clips, title, mobileCaption = true, showCaption = true, ratio, backdrop }) => {
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');
  const [reduced] = useState(prefersReducedMotion);

  const rootRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const barRef = useRef<HTMLSpanElement>(null);
  const swipeStart = useRef<number | null>(null);
  /** El gesto que acaba fue un deslizamiento: el clic que le sigue no cuenta. */
  const swiped = useRef(false);

  // Las portadas se piden al acercarse, no al abrir la pagina.
  const near = useOnScreen(rootRef, '300px');
  const [posters, setPosters] = useState(near);
  if (near && !posters) setPosters(true);

  const count = clips.length;
  const go = useCallback((index: number): void => setActive((index + count) % count), [count]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !rootRef.current) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.35,
    });
    observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, []);

  // Cada clip empieza desde el principio cuando le toca.
  useEffect(() => {
    const video = videoRefs.current[active];
    if (video && video.currentTime) video.currentTime = 0;
  }, [active]);

  useEffect(() => {
    videoRefs.current.forEach((video, i) => {
      if (!video) return;
      if (i === active && inView && !reduced) {
        video.muted = true;
        // El navegador puede negar la reproduccion (ahorro de bateria): se queda
        // el fotograma de portada.
        video.play()?.catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [active, inView, reduced]);

  const onTimeUpdate = (index: number): void => {
    const video = videoRefs.current[index];
    const bar = barRef.current;
    if (index !== active || !video || !bar || !video.duration) return;
    bar.style.transform = `scaleX(${Math.min(1, video.currentTime / video.duration)})`;
  };

  const onPointerUp = (event: React.PointerEvent): void => {
    if (swipeStart.current === null) return;
    const distance = event.clientX - swipeStart.current;
    swipeStart.current = null;
    if (count < 2 || Math.abs(distance) <= SWIPE_DISTANCE) return;
    swiped.current = true;
    go(active + (distance < 0 ? 1 : -1));
  };

  const onSideClick = (step: number): void => {
    if (swiped.current) return;
    go(active + step);
  };

  return (
    <div ref={rootRef} className="flex h-full min-w-0 flex-col">
      <div
        data-stage=""
        onPointerDown={(event) => {
          swiped.current = false;
          swipeStart.current = event.clientX;
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
        className="relative aspect-video w-full grow touch-pan-y overflow-hidden bg-slate-900"
        style={{ aspectRatio: ratio, backgroundColor: backdrop }}
      >
        {clips.map((clip, i) => (
          <video
            key={clip.src}
            ref={(node) => {
              videoRefs.current[i] = node;
            }}
            src={clip.src}
            poster={posters ? clip.poster : undefined}
            muted
            playsInline
            loop={count === 1}
            controls={reduced && i === active}
            preload={i === active && inView ? 'auto' : 'none'}
            aria-label={`${title}: ${clip.caption}`}
            aria-hidden={i === active ? undefined : true}
            onEnded={() => go(i + 1)}
            onTimeUpdate={() => onTimeUpdate(i)}
            className={cn(
              'absolute inset-0 h-full w-full transition-opacity duration-500',
              backdrop ? 'object-contain' : 'object-cover',
              i === active ? 'opacity-100' : 'pointer-events-none opacity-0'
            )}
          />
        ))}

        {count > 1 && (
          <>
            {/* Con los controles del navegador a la vista, no se tapan. */}
            <button
              type="button"
              aria-label="Clip anterior"
              onClick={() => onSideClick(-1)}
              className={cn(sideClass, 'left-0 justify-start bg-gradient-to-r', reduced ? 'bottom-16' : 'bottom-0')}
            >
              <ChevronIcon className={cn(chevronClass, 'rotate-180')} />
            </button>
            <button
              type="button"
              aria-label="Clip siguiente"
              onClick={() => onSideClick(1)}
              className={cn(sideClass, 'right-0 justify-end bg-gradient-to-l', reduced ? 'bottom-16' : 'bottom-0')}
            >
              <ChevronIcon className={chevronClass} />
            </button>
          </>
        )}

        {/* La clave hace que cada clip estrene barra: empieza en cero sin
            retroceder. Con los controles del navegador no hace falta. */}
        {!reduced && (
          <span
            key={active}
            data-progress=""
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 block h-1.5 bg-slate-900/40"
          >
            <span
              ref={barRef}
              className="block h-full w-full origin-left bg-sky-500 transition-transform duration-300 ease-linear"
              style={{ transform: 'scaleX(0)' }}
            />
          </span>
        )}
      </div>

      {count > 1 && (
        <div role="tablist" aria-label={`Clips de ${title}`} className="flex gap-2 px-4 pt-2">
          {clips.map((clip, i) => (
            <button
              key={clip.src}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => go(i)}
              className={cn(
                'flex-auto py-1 text-center text-xs font-semibold transition-colors duration-150 focus:outline-none focus-visible:underline focus-visible:underline-offset-4',
                i === active ? 'text-sky-700' : 'text-gray-500 hover:text-sky-600'
              )}
            >
              {clip.label}
            </button>
          ))}
        </div>
      )}

      {showCaption && (
        <p
          className={cn(
            // En movil el texto va centrado en un hueco de dos lineas (asi no salta
            // al cambiar de clip) y una linea fina lo separa de la ficha.
            'min-h-[3rem] px-4 pt-1 text-center text-sm text-gray-600 [text-wrap:balance] max-sm:mx-5 max-sm:flex max-sm:items-center max-sm:justify-center max-sm:border-b max-sm:border-gray-200 max-sm:px-0 max-sm:py-1 sm:min-h-[2rem] sm:pb-3',
            !mobileCaption && 'max-sm:hidden'
          )}
        >
          {clips[active].caption}
        </p>
      )}
    </div>
  );
};

export default ProjectGallery;
