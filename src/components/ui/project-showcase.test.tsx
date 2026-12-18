import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import ProjectShowcase from './project-showcase';
import { projects } from '../../data/projects';
import { technologies } from '../../data/technologies';

beforeEach(() => {
  jest.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
  jest.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

const mando = projects.find((project) => project.id === 'into-the-mando')!;

describe('ProjectShowcase con Into The Mando', () => {
  it('ordena los clips: explorar, decorar y construir, navegar y pescar', () => {
    render(<ProjectShowcase project={mando} technologies={technologies} />);
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Explorar',
      'Decorar y construir',
      'Navegar',
      'Pescar',
    ]);
  });

  it('cuenta como se desarrolla en un parrafo, sin lista de pasos', () => {
    render(<ProjectShowcase project={mando} technologies={technologies} />);
    const lead = screen.getByText('Cómo lo desarrollo.');
    expect(lead.parentElement).toHaveTextContent('Claude Code y Antigravity');
    // La unica lista es la de tecnologias.
    expect(screen.getAllByRole('list')).toHaveLength(1);
  });

  it('en movil, plegada, solo ensena el titulo y la descripcion corta', () => {
    render(<ProjectShowcase project={mando} technologies={technologies} />);
    const button = screen.getByRole('button', { name: 'Ver más' });
    const details = document.getElementById(button.getAttribute('aria-controls') ?? '');

    // Solo existe en movil, y empieza cerrado sin afectar a pantallas anchas.
    expect(button).toHaveClass('sm:hidden');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(details).toHaveClass('invisible', 'grid-rows-[0fr]', 'sm:visible', 'sm:contents');
    // La descripcion corta se queda fuera; dentro van como se desarrolla, las
    // tecnologias y la nota.
    const description = screen.getByText(mando.text);
    expect(details).not.toContainElement(description);
    expect(details).toHaveTextContent('Cómo lo desarrollo.');
    expect(details).toContainElement(screen.getByRole('list'));
    expect(details).toHaveTextContent('repositorio privado');
    // La leyenda del clip, encima del titulo, tampoco se ve plegada.
    const caption = screen.getByText(mando.gallery![0].caption);
    expect(caption).toHaveClass('max-sm:hidden');
    // El titulo se queda fuera, siempre a la vista.
    expect(details).not.toContainElement(screen.getByRole('heading', { name: 'INTO THE MANDO' }));

    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveTextContent('Ver menos');
    expect(details).toHaveClass('visible', 'grid-rows-[1fr]');
    expect(details).not.toHaveClass('invisible');
    expect(caption).not.toHaveClass('max-sm:hidden');
  });

  it('muestra las tecnologias en orden y todas con su logo', () => {
    render(<ProjectShowcase project={mando} technologies={technologies} />);
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['Claude', 'Antigravity', 'Godot', 'Blender']);
    items.forEach((item) => expect(item.querySelector('img')).not.toBeNull());
  });
});
