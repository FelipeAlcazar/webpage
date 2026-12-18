import React, { useState } from 'react';
import { cn } from '../../lib/utils';
import { ChevronIcon } from './icons';
import ProjectGallery from './project-gallery';
import type { Project, Technology } from '../../types';

interface ProjectShowcaseProps {
  project: Project;
  technologies: Technology[];
}

/**
 * Tarjeta ancha para un proyecto con clips: el carrusel a un lado y la ficha al
 * otro (debajo, si no caben bien juntos). Los clips son panoramicos, y en las
 * tarjetas cuadradas se recortarian y quedarian tapados por el texto.
 *
 * Al lado del video la ficha usa letra algo mayor y se reparte de arriba abajo,
 * para quedar a su altura sin huecos. En movil es demasiado de golpe: plegada solo
 * quedan el titulo y la descripcion corta; la leyenda del clip, como se
 * desarrolla, las tecnologias y la nota salen al pedirlas.
 */
const ProjectShowcase: React.FC<ProjectShowcaseProps> = ({ project, technologies }) => {
  const [open, setOpen] = useState(false);
  const detailsId = `${project.id}-detalles`;

  return (
    <article className="mx-auto grid w-full max-w-2xl overflow-hidden rounded-2xl bg-white text-left shadow-lg min-[1180px]:max-w-6xl min-[1180px]:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      <ProjectGallery
        clips={project.gallery ?? []}
        title={project.title}
        mobileCaption={open}
      />

      <div className="flex flex-col justify-between gap-3 px-5 pb-3 pt-2 sm:p-5">
        <h3 className="text-center text-2xl font-bold text-black sm:text-left">{project.title}</h3>
        <p className="text-center text-sm leading-relaxed text-gray-700 [text-wrap:balance] sm:text-left sm:[text-wrap:wrap] min-[1180px]:text-[15px]">
          {project.text}
        </p>

        {/* Plegado solo en movil: la fila pasa de 0fr a 1fr, que anima la altura
            sin tener que medirla. Desde `sm` las dos capas desaparecen de la
            maqueta (`contents`) y su contenido se reparte por la columna. */}
        <div
          id={detailsId}
          className={cn(
            'grid transition-[grid-template-rows,visibility] duration-300 motion-reduce:transition-none sm:visible sm:contents',
            open ? 'visible grid-rows-[1fr]' : 'invisible -mt-3 grid-rows-[0fr]'
          )}
        >
          <div className="flex min-h-0 flex-col gap-3 overflow-hidden sm:contents">
            {project.process && (
              <p className="text-sm leading-relaxed text-gray-700 min-[1180px]:text-[15px]">
                <strong className="font-semibold text-black">Cómo lo desarrollo. </strong>
                {project.process}
              </p>
            )}
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2 sm:flex sm:flex-wrap sm:gap-x-5">
              {project.technologies.map((name) => {
                const technology = technologies.find((t) => t.name === name);
                return (
                  <li key={name} className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                    {technology && <img src={technology.logo} alt="" className="h-6 w-6" />}
                    {name}
                  </li>
                );
              })}
            </ul>
            {project.note && <p className="text-xs italic text-gray-500">{project.note}</p>}
          </div>
        </div>

        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => setOpen((value) => !value)}
          className="flex items-center gap-1 self-center py-1 text-sm font-semibold text-sky-600 focus:outline-none focus-visible:underline sm:hidden"
        >
          {open ? 'Ver menos' : 'Ver más'}
          <ChevronIcon className={cn('h-4 w-4 transition-transform duration-300', open ? '-rotate-90' : 'rotate-90')} />
        </button>
      </div>
    </article>
  );
};

export default ProjectShowcase;
