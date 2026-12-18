import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import TechnologyFilter from './technology-filter';
import { technologies } from '../../data/technologies';

// framer-motion es ESM y Jest no lo transforma; la entrada no se prueba aqui.
jest.mock('./blur-fade', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const originalWidth = window.innerWidth;
const setWidth = (width: number) =>
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width });

afterEach(() => setWidth(originalWidth));

const renderFilter = (selected: string[] = []) =>
  render(
    <TechnologyFilter technologies={technologies} selectedTechnologies={selected} onFilterChange={() => {}} />
  );

const tiles = () => Array.from(document.querySelectorAll('button[title]')).map((b) => b.getAttribute('title'));

describe('TechnologyFilter plegado', () => {
  it('en pantalla grande ensena una fila de 8 y el resto al pedirlo', () => {
    setWidth(1440);
    renderFilter();
    expect(tiles()).toHaveLength(8);

    fireEvent.click(screen.getByRole('button', { name: `Ver ${technologies.length - 8} más` }));
    expect(tiles()).toHaveLength(technologies.length);

    fireEvent.click(screen.getByRole('button', { name: 'Ver menos' }));
    expect(tiles()).toHaveLength(8);
  });

  it('en movil ensena 6', () => {
    setWidth(375);
    renderFilter();
    expect(tiles()).toHaveLength(6);
  });

  it('pone las marcadas al principio, sin alargar la fila', () => {
    setWidth(1440);
    renderFilter(['Tailwind CSS', 'Claude']);
    expect(tiles()).toHaveLength(8);
    // Delante las marcadas, en el orden elegido; detras las demas.
    expect(tiles().slice(0, 2)).toEqual(['Claude', 'Tailwind CSS']);
    expect(tiles().filter((name) => name === 'Claude')).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: `Ver ${technologies.length - 8} más` })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Quitar filtros' })).toBeInTheDocument();
  });

  it('plegada, ensena todas las marcadas aunque pasen de una fila', () => {
    setWidth(375);
    const many = technologies.slice(0, 9).map((tech) => tech.name);
    renderFilter(many);
    expect(tiles()).toHaveLength(9);
    expect(tiles().every((name) => many.includes(name!))).toBe(true);
  });
});

describe('boton IA', () => {
  const ai = ['Claude', 'Antigravity', 'GitHub Copilot'];

  const renderWith = (selected: string[]) => {
    const onFilterChange = jest.fn();
    render(
      <TechnologyFilter technologies={technologies} selectedTechnologies={selected} onFilterChange={onFilterChange} />
    );
    return onFilterChange;
  };

  it('es un boton redondo aparte, el primero, y filtra por las tres IAs', () => {
    const onFilterChange = renderWith(['React']);
    const button = screen.getByRole('button', { name: 'IA' });
    // El primero de todos y fuera del grupo de ordenacion.
    expect(screen.getAllByRole('button')[0]).toBe(button);
    expect(screen.getByRole('button', { name: 'Más usado' }).parentElement).not.toContainElement(button);
    expect(button).toHaveClass('rounded-full');
    expect(button).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(button);
    expect(onFilterChange).toHaveBeenCalledWith(ai);
  });

  it('activo se marca, y al pulsarlo de nuevo quita el filtro', () => {
    const onFilterChange = renderWith(ai);
    const button = screen.getByRole('button', { name: 'IA' });
    expect(button).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(button);
    expect(onFilterChange).toHaveBeenCalledWith([]);
  });
});

describe('icono de una tecnologia marcada', () => {
  it('los que son un bloque usan su version recortada, no el filtro', () => {
    const solid = ['JavaScript', 'TypeScript', 'C#', 'Node.js', 'Angular', 'Spring Boot'];
    renderFilter(solid);
    solid.forEach((name) => {
      const icon = screen.getByRole('img', { name: `${name} logo` });
      expect(icon.getAttribute('src')).toMatch(/-white\.svg$/);
      expect(icon).not.toHaveClass('invert');
    });
  });

  it('el resto se sigue pintando de blanco', () => {
    renderFilter(['React']);
    expect(screen.getByRole('img', { name: 'React logo' })).toHaveClass('brightness-0', 'invert');
  });
});

describe('chispas del boton IA', () => {
  const sparkles = () => document.querySelectorAll('[data-sparkle]');

  it('saltan al pulsarlo, no antes, y no se leen en voz alta', () => {
    renderFilter();
    expect(sparkles()).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'IA' }));
    expect(sparkles()).toHaveLength(6);
    sparkles().forEach((sparkle) => expect(sparkle).toHaveAttribute('aria-hidden', 'true'));
  });

  it('cada pulsacion las lanza de nuevo', () => {
    renderFilter();
    const button = screen.getByRole('button', { name: 'IA' });
    fireEvent.click(button);
    const first = sparkles()[0];
    fireEvent.click(button);
    expect(sparkles()).toHaveLength(6);
    expect(sparkles()[0]).not.toBe(first);
  });
});

describe('tarjetas de las tecnologias de IA', () => {
  const tile = (name: string) => document.querySelector(`button[title="${name}"]`)!;

  it('marcadas se rellenan con el degradado del boton IA, no en azul', () => {
    renderFilter(['Claude', 'React']);
    expect(tile('Claude').className).toContain('linear-gradient(315deg,#0ea5e9');
    expect(tile('Claude')).not.toHaveClass('bg-sky-600');
    expect(tile('React')).toHaveClass('bg-sky-600');
  });

  it('sin marcar llevan el borde en ese degradado', () => {
    setWidth(1440);
    renderFilter();
    fireEvent.click(screen.getByRole('button', { name: /^Ver / }));
    expect(tile('Antigravity').className).toContain('padding-box');
    expect(tile('Antigravity').className).toContain('border-box');
    expect(tile('Docker')).toHaveClass('border-gray-300');
  });
});

describe('colores en movimiento', () => {
  it('fluyen en el boton IA y en sus tecnologias, y en nada mas', () => {
    setWidth(1440);
    renderFilter(['Claude', 'React']);
    fireEvent.click(screen.getByRole('button', { name: /^Ver / }));
    const tile = (name: string) => document.querySelector(`button[title="${name}"]`)!;

    [screen.getByRole('button', { name: 'IA' }), tile('Claude'), tile('Antigravity')].forEach((element) =>
      expect(element).toHaveClass('animate-ai-flow', 'motion-reduce:[animation-play-state:paused]')
    );
    expect(tile('React')).not.toHaveClass('animate-ai-flow');
    expect(tile('Docker')).not.toHaveClass('animate-ai-flow');
  });
});

describe('chispas en las tecnologias de IA', () => {
  const sparklesBy = (name: string) =>
    document.querySelector(`button[title="${name}"]`)!.parentElement!.querySelectorAll('[data-sparkle]');

  it('pulsar una lanza las chispas desde esa tarjeta, y luego se retiran', () => {
    jest.useFakeTimers();
    renderFilter();
    fireEvent.click(document.querySelector('button[title="VS Code"]')!);
    expect(document.querySelectorAll('[data-sparkle]')).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: /^Ver / }));
    fireEvent.click(document.querySelector('button[title="Claude"]')!);
    expect(sparklesBy('Claude')).toHaveLength(6);
    expect(document.querySelectorAll('[data-sparkle]')).toHaveLength(6);

    // Retiradas: si la tarjeta cambia de sitio despues, no se repiten.
    act(() => {
      jest.advanceTimersByTime(1500);
    });
    expect(document.querySelectorAll('[data-sparkle]')).toHaveLength(0);
    jest.useRealTimers();
  });
});

describe('las chispas solo celebran marcar', () => {
  it('quitar el filtro con "IA" no las lanza', () => {
    renderFilter(['Claude', 'Antigravity', 'GitHub Copilot']);
    fireEvent.click(screen.getByRole('button', { name: 'IA' }));
    expect(document.querySelectorAll('[data-sparkle]')).toHaveLength(0);
  });

  it('desmarcar una tarjeta de IA tampoco', () => {
    renderFilter(['Claude']);
    fireEvent.click(document.querySelector('button[title="Claude"]')!);
    expect(document.querySelectorAll('[data-sparkle]')).toHaveLength(0);
  });
});

describe('velocidad de los colores', () => {
  it('nada en lo que fluye pisa su duracion ni su curva', () => {
    // Con tailwindcss-animate, `duration-*` y `ease-*` tambien mandan sobre las
    // animaciones: un `duration-300` dejaba el ciclo en 0,3 segundos.
    setWidth(1440);
    renderFilter(['Claude']);
    fireEvent.click(screen.getByRole('button', { name: /^Ver / }));
    const flowing = Array.from(document.querySelectorAll('.animate-ai-flow'));
    expect(flowing.length).toBeGreaterThanOrEqual(4);
    flowing.forEach((element) => expect(element.className).not.toMatch(/(^| )(duration|ease)-/));
  });
});

describe('Quitar filtros', () => {
  it('avisa en rojo al pasar por encima, no en azul', () => {
    renderFilter(['React']);
    const button = screen.getByRole('button', { name: 'Quitar filtros' });
    expect(button).toHaveClass('hover:text-red-600', 'hover:border-red-400');
    expect(button).not.toHaveClass('hover:text-sky-600', 'hover:border-sky-400');
  });
});
