import React from 'react';
import { render, screen } from '@testing-library/react';
import ProjectClipCard from './project-clip-card';
import { projects } from '../../data/projects';
import { technologies } from '../../data/technologies';

beforeEach(() => {
  jest.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
  jest.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

const mulsurv = projects.find((project) => project.id === 'mulsurv')!;

describe('ProjectClipCard con MulSurv', () => {
  it('es una tarjeta pequena, mezclada con las demas y no arriba', () => {
    expect(mulsurv.featured).toBeFalsy();
    expect(mulsurv.gallery).toHaveLength(1);
    expect(projects.indexOf(mulsurv)).toBeGreaterThan(2);
    expect(projects[projects.indexOf(mulsurv) + 1].id).toBe('tecweb-lists');
    expect(projects.filter((project) => project.featured).map((project) => project.id)).toEqual([
      'into-the-mando',
    ]);
  });

  it('solo ensena el video: sin pestanas, flechas ni leyenda, y con su proporcion', () => {
    render(<ProjectClipCard project={mulsurv} technologies={technologies} />);
    expect(document.querySelector('video')).not.toBeNull();
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText(mulsurv.gallery![0].caption)).toBeNull();
    const stage = document.querySelector<HTMLElement>('[data-stage]')!;
    expect(stage.style.aspectRatio).toBe('800 / 506');
  });

  it('lleva titulo, descripcion, enlace y los iconos de sus tecnologias', () => {
    render(<ProjectClipCard project={mulsurv} technologies={technologies} />);
    expect(screen.getByRole('heading', { name: 'MulSurv' })).toBeInTheDocument();
    expect(screen.getByText(mulsurv.text)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/FelipeAlcazar/MulSurv'
    );
    expect(screen.getByRole('img', { name: 'VS Code' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Python' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'GitHub Copilot' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')[0].querySelector('img')).toHaveAttribute('alt', 'GitHub Copilot');
  });

  it('en pantalla grande ocupa dos huecos, a la altura de las demas y sin recortar el video', () => {
    render(<ProjectClipCard project={mulsurv} technologies={technologies} />);
    expect(screen.getByRole('article')).toHaveClass('lg:grid', 'lg:h-96', 'lg:w-[50.5rem]');
    // La columna del video tiene su proporcion (38rem x 24rem): sin franjas.
    expect(screen.getByRole('article')).toHaveClass('lg:grid-cols-[38rem_minmax(0,1fr)]');
    expect(document.querySelector('video')).toHaveClass('object-contain');
    expect(document.querySelector<HTMLElement>('[data-stage]')!.style.backgroundColor).not.toBe('');
  });

  it('toda la tarjeta lleva a GitHub, con un solo enlace', () => {
    render(<ProjectClipCard project={mulsurv} technologies={technologies} />);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    // El enlace del boton se estira hasta cubrir la tarjeta.
    expect(screen.getByRole('link')).toHaveClass('after:absolute', 'after:inset-0');
    expect(screen.getByRole('article')).toHaveClass('relative');
  });

  it('lleva el color oscuro del juego, con texto claro e iconos sin fondo', () => {
    render(<ProjectClipCard project={mulsurv} technologies={technologies} />);
    expect(screen.getByRole('article').style.backgroundColor).toBe('rgb(20, 48, 31)');
    expect(screen.getByRole('article')).not.toHaveClass('bg-white');
    expect(screen.getByRole('heading', { name: 'MulSurv' })).toHaveClass('text-white');
    // Sin ficha detras; Copilot, que es negro, usa su version blanca.
    const copilot = screen.getByRole('img', { name: 'GitHub Copilot' });
    expect(copilot.closest('li')).not.toHaveClass('bg-white');
    expect(copilot.getAttribute('src')).toMatch(/github-copilot-white\.svg$/);
  });
});
