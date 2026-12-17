import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import DraggableHeadline from './draggable-headline';

/**
 * jsdom no implementa la captura de puntero, que es lo que usa el componente
 * para seguir al cursor aunque se salga de la letra.
 */
beforeAll(() => {
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
    Element.prototype.releasePointerCapture = () => {};
  }
  window.requestAnimationFrame = (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  };
});

const segments = [{ text: 'Ab' }, { text: 'cd', className: 'text-sky-600' }];

const letterNodes = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll('p[aria-hidden] span.inline-block > span.animate-letter-in'));

/**
 * jsdom no implementa PointerEvent, asi que `fireEvent.pointerMove` llega sin
 * coordenadas. Se usa MouseEvent, que si las lleva, con el nombre del evento
 * de puntero: React escucha por nombre de tipo.
 */
const pointerEvent = (type: string, clientX: number, clientY: number): MouseEvent => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  return event;
};

/** Simula arrastrar una letra desde (0,0) hasta (dx, dy). */
const drag = (node: HTMLElement, dx: number, dy: number): void => {
  fireEvent(node, pointerEvent('pointerdown', 0, 0));
  fireEvent(node, pointerEvent('pointermove', dx, dy));
  fireEvent(node, pointerEvent('pointerup', dx, dy));
};

describe('DraggableHeadline', () => {
  it('pone cada letra en su propio elemento arrastrable', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);

    const letters = letterNodes(container);
    expect(letters.map((el) => el.textContent)).toEqual(['A', 'b', 'c', 'd']);
  });

  it('conserva el texto corrido para lectores de pantalla', () => {
    render(<DraggableHeadline segments={segments} label="Abcd" />);
    expect(screen.getByText('Abcd')).toHaveClass('sr-only');
  });

  it('respeta las clases de cada trozo', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);

    const letters = letterNodes(container);
    expect(letters[0]).not.toHaveClass('text-sky-600');
    expect(letters[2]).toHaveClass('text-sky-600');
  });

  it('no muestra siluetas mientras nada se ha movido', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    expect(container.querySelectorAll('.animate-slot-blink')).toHaveLength(0);
  });

  it('deja la letra desplazada y marca su hueco al arrastrarla', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);

    drag(letterNodes(container)[1], 60, 40);

    expect(letterNodes(container)[1].style.transform).toContain('translate(60px, 40px)');
    expect(container.querySelectorAll('.animate-slot-blink')).toHaveLength(1);
  });

  it('devuelve la letra a su hueco con un clic sin arrastre', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);

    drag(letterNodes(container)[1], 60, 40);
    expect(container.querySelectorAll('.animate-slot-blink')).toHaveLength(1);

    // Un movimiento por debajo del umbral cuenta como clic.
    drag(letterNodes(container)[1], 1, 1);

    expect(letterNodes(container)[1].style.transform).toBe('');
    expect(container.querySelectorAll('.animate-slot-blink')).toHaveLength(0);
  });

  it('permite mover varias letras a la vez', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);

    drag(letterNodes(container)[0], 30, 10);
    drag(letterNodes(container)[3], -25, 50);

    expect(container.querySelectorAll('.animate-slot-blink')).toHaveLength(2);
  });

  it('no muestra ninguna pista: es un easter egg', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);

    expect(container.querySelectorAll('button')).toHaveLength(0);
    expect(container.textContent).not.toMatch(/arrastra/i);

    // Tampoco despues de mover una letra.
    drag(letterNodes(container)[0], 40, 20);
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('parte en palabras para que el titular pueda cambiar de linea', () => {
    const { container } = render(
      <DraggableHeadline segments={[{ text: 'Hola, soy Felipe' }]} label="Hola, soy Felipe" />
    );

    const words = container.querySelectorAll('p[aria-hidden] > span.whitespace-nowrap');
    expect(words).toHaveLength(3);
    expect(Array.from(words).map((el) => el.textContent)).toEqual(['Hola,', 'soy', 'Felipe']);
  });
});
