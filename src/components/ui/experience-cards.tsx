"use client";

import React, { useState } from 'react';
import BlurFade from './blur-fade';
import Collapse from './collapse';
import Tilt from './tilt';
import { Experience } from '../../types';
import { cn, countMonths, formatDuration, formatMonthYear } from '../../lib/utils';

/** Flecha que gira al abrir. Es la unica senal de que la tarjeta se despliega. */
const Chevron: React.FC<{ open: boolean; className?: string }> = ({ open, className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={cn(
      'h-5 w-5 shrink-0 transition-transform duration-200 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)]',
      open && 'rotate-180',
      className
    )}
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

/** Enlace a la web de la empresa. Vive dentro del detalle desplegado. */
const CompanyLink: React.FC<{ experience: Experience }> = ({ experience }) => (
  <a
    href={experience.url}
    target="_blank"
    rel="noopener noreferrer"
    onClick={(event) => event.stopPropagation()}
    className="self-start text-sm font-semibold text-sky-600 underline decoration-sky-300 underline-offset-4 transition-colors duration-150 hover:text-sky-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
  >
    Ver {experience.company}
  </a>
);

/**
 * Estado de apertura de una tarjeta.
 *
 * La tarjeta es un boton, no un enlace: el clic abre y cierra. Por eso tambien
 * responde a Enter y espacio, que es lo que se espera de un boton.
 */
const useExpandable = () => {
  const [open, setOpen] = useState(false);

  const toggle = (): void => setOpen((value) => !value);

  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggle();
    }
  };

  return { open, toggle, onKeyDown };
};

interface CardProps {
  experience: Experience;
}

/**
 * El puesto actual.
 *
 * La tarjeta es blanca como las demas, asi que los logos se leen sin ponerles
 * ningun fondo detras. Lo que la distingue es la banda azul vertical a todo lo
 * alto, con la palabra girada.
 *
 * La banda es sky-700 y no sky-600 (el acento de la web) porque encima va texto
 * blanco pequeno: sobre sky-600 el contraste es 4.2:1, por debajo del minimo de
 * 4.5:1, y sobre sky-700 sube a 5.9:1.
 *
 * Nada de `overflow-hidden` en la tarjeta: aplanaria el espacio 3D y los
 * `translateZ` de dentro dejarian de despegarse. La banda se redondea sola.
 */
const FeaturedExperienceCard: React.FC<CardProps> = ({ experience }) => {
  const months = countMonths(experience.startDate, experience.endDate);
  const { open, toggle, onKeyDown } = useExpandable();

  return (
    <Tilt maxTilt={6}>
      <article
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={toggle}
        onKeyDown={onKeyDown}
        className="flex cursor-pointer rounded-xl bg-white shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
      >
        <div className="flex w-10 shrink-0 items-center justify-center rounded-l-xl bg-sky-700 sm:w-12">
          <span
            className="text-xs font-bold uppercase tracking-[0.2em] text-white sm:text-sm"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            Ahora
          </span>
        </div>

        <div className="flex flex-1 flex-col p-6 sm:p-8">
          {/* A todo el ancho, el logo y el titulo en linea aprovechan el espacio
              que de otro modo quedaria vacio a la derecha. Apilados en movil. */}
          <div className="flex items-start justify-between gap-6">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:gap-8">
              <img
                src={experience.logo}
                alt={experience.logoAlt}
                loading="lazy"
                className="h-9 w-auto max-w-[200px] shrink-0 object-contain object-left sm:h-11"
                style={{ transform: 'translateZ(35px)' }}
              />

              <div style={{ transform: 'translateZ(18px)' }}>
                <h3 className="text-xl font-bold leading-tight text-slate-900 sm:text-2xl">
                  {experience.role}
                </h3>
                <p className="mt-1 text-lg font-semibold italic text-sky-600">
                  {experience.company}
                </p>
                <p className="mt-1 text-base text-slate-500">
                  Desde {formatMonthYear(experience.startDate).toLowerCase()}
                  <span className="text-slate-400"> · {formatDuration(months)}</span>
                </p>
              </div>
            </div>

            <Chevron open={open} className="mt-1 shrink-0 text-slate-400" />
          </div>

          <Collapse open={open}>
            <div className="flex flex-col gap-3 pt-5">
              <p className="text-[15px] leading-relaxed text-slate-700">
                {experience.context}
              </p>
              <ul className="flex flex-col gap-2">
                {experience.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className="relative pl-4 text-sm leading-relaxed text-slate-600 before:absolute before:left-0 before:top-[0.65em] before:h-1 before:w-1 before:rounded-full before:bg-sky-600"
                  >
                    {highlight}
                  </li>
                ))}
              </ul>
              <CompanyLink experience={experience} />
            </div>
          </Collapse>
        </div>
      </article>
    </Tilt>
  );
};

/** Los puestos anteriores: mismo lenguaje, sin banda y con menos peso. */
const CompactExperienceCard: React.FC<CardProps> = ({ experience }) => {
  const months = countMonths(experience.startDate, experience.endDate);
  const { open, toggle, onKeyDown } = useExpandable();

  return (
    <Tilt maxTilt={5} className="h-full">
      <article
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={toggle}
        onKeyDown={onKeyDown}
        className="flex h-full cursor-pointer flex-col rounded-lg border border-slate-200 bg-white p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
      >
        <div className="flex items-start justify-between gap-4">
          <img
            src={experience.logo}
            alt={experience.logoAlt}
            loading="lazy"
            className="h-7 w-auto max-w-[140px] object-contain object-left"
            style={{ transform: 'translateZ(25px)' }}
          />
          <Chevron open={open} className="text-slate-400" />
        </div>

        <div className="mt-3" style={{ transform: 'translateZ(12px)' }}>
          <h3 className="text-base font-bold leading-tight text-slate-900">
            {experience.role}
          </h3>
          <p className="text-sm font-semibold italic text-sky-600">
            {experience.company}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {formatMonthYear(experience.startDate)} —{' '}
            {experience.endDate ? formatMonthYear(experience.endDate) : 'hoy'}
            <span className="text-slate-400"> · {formatDuration(months)}</span>
          </p>
        </div>

        <Collapse open={open}>
          <div className="flex flex-col gap-2 pt-3">
            <p className="text-sm leading-relaxed text-slate-600">{experience.context}</p>
            {experience.highlights.map((highlight) => (
              <p key={highlight} className="text-sm leading-relaxed text-slate-500">
                {highlight}
              </p>
            ))}
            <CompanyLink experience={experience} />
          </div>
        </Collapse>
      </article>
    </Tilt>
  );
};

interface ExperienceCardsProps {
  experiences: Experience[];
  className?: string;
}

/**
 * Experiencia profesional.
 *
 * El primer elemento de `experiences` se muestra destacado, asi que la lista
 * debe venir ordenada de mas reciente a mas antiguo, igual que el CV.
 *
 * Se apila en filas en lugar de repartirse en dos columnas: igualar dos
 * columnas que crecen por separado no se sostiene, porque al desplegar una
 * tarjeta sobra espacio en la otra. Asi cada fila mide lo que necesita.
 *
 * La destacada ocupa todo el ancho arriba; las anteriores van lado a lado
 * debajo, y se apilan en movil.
 *
 * La fila de abajo lleva `items-start` y no el estiramiento por defecto: con
 * el, desplegar una tarjeta estiraba a la de al lado hasta la misma altura y
 * parecia que se abrian las dos. Plegadas miden igual porque su contenido
 * tiene la misma forma.
 */
const ExperienceCards: React.FC<ExperienceCardsProps> = ({ experiences, className }) => {
  const [featured, ...previous] = experiences;

  if (!featured) return null;

  return (
    <BlurFade inView={true} delay={0.2} className={cn('w-full select-none', className)}>
      <div className="flex flex-col gap-4">
        <FeaturedExperienceCard experience={featured} />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {previous.map((experience) => (
            <div key={experience.id} className="sm:flex-1">
              <CompactExperienceCard experience={experience} />
            </div>
          ))}
        </div>
      </div>
    </BlurFade>
  );
};

export default ExperienceCards;
