import React from 'react';
import { render, screen } from '@testing-library/react';
import InteractiveText from './interactive-text';
import { buildBio } from '../../data/bio';

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });

  // jsdom no trae ResizeObserver, que es lo que usa el componente para volver
  // a medir las letras cuando cambia el ancho.
  (global as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

/**
 * Texto tal y como lo ve el lector.
 *
 * Un <br> no aporta nada a `textContent` pero si parte la linea, asi que se
 * cambia por un espacio antes de leer: de lo contrario dos parrafos seguidos
 * pareceria que van pegados.
 */
const visibleText = (container: HTMLElement): string => {
  const paragraph = container.querySelector('p');
  if (!paragraph) return '';

  const clone = paragraph.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('br').forEach((br) => br.replaceWith(' '));

  return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
};

describe('InteractiveText', () => {
  it('no deforma el texto al partirlo en letras', () => {
    const segments = buildBio(25);
    const { container } = render(<InteractiveText segments={segments} />);

    const expected = segments
      .map((segment) => segment.text)
      .join('')
      .replace(/\s+/g, ' ')
      .trim();

    expect(visibleText(container)).toBe(expected);
  });

  it('conserva los acentos y los signos de apertura', () => {
    const { container } = render(
      <InteractiveText segments={[{ text: '¡Espero que te guste! Alcázar Informático' }]} />
    );

    expect(visibleText(container)).toBe('¡Espero que te guste! Alcázar Informático');
  });

  it('mantiene unidas las letras de una misma palabra', () => {
    const { container } = render(<InteractiveText segments={[{ text: 'hola mundo' }]} />);

    const words = container.querySelectorAll('p > span.inline-block');
    expect(words).toHaveLength(2);
    expect(words[0].textContent).toBe('hola');
    expect(words[1].textContent).toBe('mundo');
  });

  it('pone cada letra en su propio span', () => {
    const { container } = render(<InteractiveText segments={[{ text: 'abc' }]} />);

    const letters = container.querySelectorAll('p > span > span');
    expect(letters).toHaveLength(3);
    expect(Array.from(letters).map((el) => el.textContent)).toEqual(['a', 'b', 'c']);
  });

  it('marca solo las letras de los trozos destacados', () => {
    const { container } = render(
      <InteractiveText segments={[{ text: 'soy ' }, { text: 'azul', accent: true }]} />
    );

    const accented = container.querySelectorAll('span.text-sky-600');
    expect(accented).toHaveLength(4);
    expect(Array.from(accented).map((el) => el.textContent).join('')).toBe('azul');
  });

  it('separa los parrafos con saltos de linea', () => {
    const { container } = render(
      <InteractiveText segments={[{ text: 'uno.\n\ndos.' }]} />
    );

    expect(container.querySelectorAll('br')).toHaveLength(2);
    expect(visibleText(container)).toBe('uno. dos.');
  });

  it('ofrece el texto corrido a los lectores de pantalla', () => {
    render(<InteractiveText segments={[{ text: 'Hola ' }, { text: 'mundo', accent: true }]} />);

    expect(screen.getByText('Hola mundo')).toHaveClass('sr-only');
  });
});
