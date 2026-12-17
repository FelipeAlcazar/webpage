import React from 'react';
import { TimelineItem } from '../types';

export const timelineData: TimelineItem[] = [
  {
    title: "Bachillerato",
    content: (
      <>
        <div className="relative">
          <time className="block sm:absolute sm:left-0 sm:translate-y-0.5 inline-flex items-center justify-center text-xs font-semibold uppercase w-20 h-6 mb-3 sm:mb-0 text-emerald-600 bg-emerald-100 rounded-full">Jul 2019</time>
          <div className="text-xl font-bold text-slate-900 sm:ml-24">Bachillerato en Ciencias Sociales y Humanidades</div>
        </div>
        <div className="text-slate-500 italic sm:ml-24">
          Realizado en IES Berenguela de Castilla, Bolaños de Calatrava (Ciudad Real).
        </div>
        <div className="text-slate-500 italic sm:ml-24 mt-2">
          1 de septiembre de 2017 - 1 de julio de 2019
        </div>
      </>
    ),
  },
  {
    title: "Certificación oficial en Inglés",
    content: (
      <>
        <div className="relative">
          <time className="block sm:absolute sm:left-0 sm:translate-y-0.5 inline-flex items-center justify-center text-xs font-semibold uppercase w-20 h-6 mb-3 sm:mb-0 text-emerald-600 bg-emerald-100 rounded-full">Nov 2020</time>
          <div className="text-xl font-bold text-slate-900 sm:ml-24">Certificación en lengua inglesa ISE III - CEFR Nivel C1</div>
        </div>
        <div className="text-slate-500 italic sm:ml-24">
          Certificación oficial expedida por Trinity College London.
        </div>
        <div className="text-slate-500 italic sm:ml-24 mt-2">
          2 de noviembre de 2020
        </div>
      </>
    ),
  },
  {
    title: "Ciclo Formativo",
    content: (
      <>
        <div className="relative">
          <time className="block sm:absolute sm:left-0 sm:translate-y-0.5 inline-flex items-center justify-center text-xs font-semibold uppercase w-20 h-6 mb-3 sm:mb-0 text-emerald-600 bg-emerald-100 rounded-full">Jun 2021</time>
          <div className="text-xl font-bold text-slate-900 sm:ml-24">Ciclo Formativo de Grado Superior en Desarrollo de Aplicaciones Multiplataforma</div>
        </div>
        <div className="text-slate-500 italic sm:ml-24">
          Realizado en IES Maestre de Calatrava, Ciudad Real. Modalidad bilingüe.
        </div>
        <div className="text-slate-500 italic sm:ml-24 mt-2">
          1 de septiembre de 2019 - 1 de junio de 2021
        </div>
      </>
    ),
  },
  {
    title: "Grado en Ingeniería Informática",
    content: (
      <>
        <div className="relative">
          <time className="block sm:absolute sm:left-0 sm:translate-y-0.5 inline-flex items-center justify-center text-xs font-semibold uppercase w-20 h-6 mb-3 sm:mb-0 text-emerald-600 bg-emerald-100 rounded-full">Jul 2025</time>
          <div className="text-xl font-bold text-slate-900 sm:ml-24">Grado en Ingeniería Informática </div>
        </div>
        <div className="text-slate-500 italic sm:ml-24">
            Título expedido por la <a href="https://esi.uclm.es/" className="font-semibold not-italic text-sky-600 underline decoration-sky-300 underline-offset-4 transition-colors duration-150 hover:text-sky-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500">Escuela Superior de Informática</a> de la Universidad de Castilla-La Mancha. Mención bilingüe con especialización en tecnologías de la información.
        </div>
        <div className="text-slate-500 italic sm:ml-24 mt-2">1 de septiembre de 2021 - 21 de Julio de 2025</div>
      </>
    ),
  },
{
    title: "Máster en Dirección Estratégica",
    content: (
      <>
        <div className="relative">
          <time className="block sm:absolute sm:left-0 sm:translate-y-0.5 inline-flex items-center justify-center text-xs font-semibold uppercase w-20 h-6 mb-3 sm:mb-0 text-emerald-600 bg-emerald-100 rounded-full">
            Jul 2026
          </time>
          <div className="text-xl font-bold text-slate-900 sm:ml-24">
            Máster en Dirección Estratégica en Tecnologías de la Información
          </div>
        </div>
        <div className="text-slate-500 italic sm:ml-24">
          Formación avanzada en gestión, liderazgo y tecnología para dirigir la transformación digital y proyectos innovadores en empresas. Modalidad online, impartido por la <a href="https://www.uclm.es/" className="font-semibold not-italic text-sky-600 underline decoration-sky-300 underline-offset-4 transition-colors duration-150 hover:text-sky-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500">Universidad de Castilla-La Mancha</a>.
        </div>
        <div className="text-slate-500 italic sm:ml-24 mt-2">
          29 de septiembre de 2025 - julio de 2026
        </div>
      </>
    ),
  },
];
