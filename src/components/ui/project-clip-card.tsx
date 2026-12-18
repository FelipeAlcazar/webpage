import React from 'react';
import { cn } from '../../lib/utils';
import ProjectGallery from './project-gallery';
import type { Project, Technology } from '../../types';

interface ProjectClipCardProps {
  project: Project;
  technologies: Technology[];
}

/**
 * Tarjeta con video entre las demas: el clip entero y sin nada encima, y la
 * ficha en el mismo orden que las otras tarjetas. En pantalla grande ocupa dos
 * huecos (dos tarjetas de 24rem y su separacion) con el video a un lado, en una
 * columna de 38rem que con 24rem de alto tiene su proporcion; en el resto, un
 * hueco con el video arriba.
 *
 * Toda la tarjeta es pulsable: el enlace del boton se estira por encima de ella.
 * Si el video lleva controles (movimiento reducido), quedan por encima.
 */
const ProjectClipCard: React.FC<ProjectClipCardProps> = ({ project, technologies }) => (
  <article
    className="group relative flex [&_video[controls]]:z-40 w-96 max-w-full flex-col overflow-hidden rounded-2xl bg-slate-900 text-center shadow-lg sm:w-80 md:w-72 lg:grid lg:h-96 lg:w-[50.5rem] lg:grid-cols-[38rem_minmax(0,1fr)]"
    style={{ backgroundColor: project.galleryBackdrop }}
  >
    <ProjectGallery
      clips={project.gallery ?? []}
      title={project.title}
      ratio={project.galleryRatio}
      backdrop={project.galleryBackdrop}
      showCaption={false}
    />

    <div className="flex flex-col items-center justify-center gap-2 px-5 pb-4 pt-3 lg:px-4">
      <h3 className="text-xl font-bold text-white">{project.title}</h3>
      <p className="text-sm leading-relaxed text-emerald-50 lg:text-[13px] lg:leading-snug">{project.text}</p>
      {project.link && (
        <a
          href={project.link}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            // Sin opacidad ni filtros al pasar por encima: encerrarian la capa
            // pulsable dentro del boton.
            'mt-1 rounded px-4 py-2 text-sm font-bold text-white transition-shadow group-hover:shadow-lg after:absolute after:inset-0 after:z-30 after:rounded-2xl focus:outline-none focus-visible:after:ring-4 focus-visible:after:ring-inset focus-visible:after:ring-sky-400',
            project.buttonColor ?? 'bg-blue-500'
          )}
        >
          {project.buttonText ?? 'Ir a GitHub'}
        </a>
      )}
      <ul className="mt-4 flex gap-2">
        {project.technologies.map((name) => {
          const technology = technologies.find((t) => t.name === name);
          return (
            technology && (
              <li key={name}>
                <img src={technology.darkLogo ?? technology.logo} alt={name} title={name} className="h-6 w-6" />
              </li>
            )
          );
        })}
      </ul>
    </div>
  </article>
);

export default ProjectClipCard;
