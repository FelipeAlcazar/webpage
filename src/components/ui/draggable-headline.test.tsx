import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import DraggableHeadline from './draggable-headline';

/**
 * jsdom no maqueta nada: todos los rectangulos miden cero. Se le da una arena
 * de 800x600 y se colocan los huecos en fila, 40 px por letra, a y=100. Cada
 * letra mide 30 px de ancho salvo que el test diga otra cosa, y su hueco mide
 * lo que ella, o el ancho que le ponga el componente.
 */
const SLOT_WIDTH = 30;
let letterWidths: Record<number, number> = {};
const letterWidth = (index: number): number => letterWidths[index] ?? SLOT_WIDTH;

const rectAt = (left: number, width: number): DOMRect =>
  ({
    left,
    top: 100,
    width,
    height: 60,
    right: left + width,
    bottom: 160,
    x: left,
    y: 100,
    toJSON: () => ({}),
  } as DOMRect);

const slotRect = (index: number, node?: HTMLElement): DOMRect =>
  rectAt(40 * index, node?.style.width ? parseFloat(node.style.width) : letterWidth(index));

const slotIndexOf = (node: Element): number =>
  Number(node.closest('[data-slot]')?.getAttribute('data-slot'));

const letterBox = (prop: 'offsetWidth' | 'offsetHeight' | 'offsetLeft' | 'offsetTop') =>
  function get(this: HTMLElement): number {
    if (!this.hasAttribute('data-letter')) return 0;
    if (prop === 'offsetWidth') return letterWidth(slotIndexOf(this));
    if (prop === 'offsetHeight') return 60;
    return 0;
  };

const slotCenter = (index: number) => ({ x: 40 * index + letterWidth(index) / 2, y: 130 });

/** Cola de frames manual: un rAF sincrono se llamaria a si mismo sin fin. */
let frames: FrameRequestCallback[] = [];
let now = 0;

const flushFrames = (seconds: number): void => {
  act(() => {
    for (let t = 0; t < seconds && frames.length > 0; t += 1 / 60) {
      now += 1000 / 60;
      const pending = frames;
      frames = [];
      pending.forEach((callback) => callback(now));
    }
  });
};

const originalRect = Element.prototype.getBoundingClientRect;
const boxProps = ['offsetWidth', 'offsetHeight', 'offsetLeft', 'offsetTop'] as const;
const originalBox = boxProps.map((prop) =>
  Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop)
);

beforeAll(() => {
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.getBoundingClientRect = function rect(this: Element) {
    const slot = this.getAttribute('data-slot');
    if (slot !== null) return slotRect(Number(slot), this as HTMLElement);
    return { ...rectAt(0, 800), top: 0, y: 0, height: 600 } as DOMRect;
  };
  boxProps.forEach((prop) => {
    Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, get: letterBox(prop) });
  });
});

afterAll(() => {
  Element.prototype.getBoundingClientRect = originalRect;
  boxProps.forEach((prop, i) => {
    const descriptor = originalBox[i];
    if (descriptor) Object.defineProperty(HTMLElement.prototype, prop, descriptor);
  });
});

beforeEach(() => {
  frames = [];
  now = 0;
  letterWidths = {};
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.push(callback);
    return frames.length;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

const segments = [{ text: 'Ab' }, { text: 'cd', className: 'text-sky-600' }];

const letterNodes = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll('[data-letter]'));

/** Capa de la entrada de una letra: la que va justo dentro del hueco. */
const entranceOf = (letter: Element): HTMLElement =>
  letter.closest('[data-slot]')?.querySelector(':scope > span:not([data-ghost])') as HTMLElement;

const ghostSlots = (container: HTMLElement): number[] =>
  Array.from(container.querySelectorAll('[data-ghost]')).map((ghost) =>
    Number(ghost.parentElement?.getAttribute('data-slot'))
  );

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

/** Arrastra la letra desde el centro de su hueco hasta (x, y) y la suelta. */
const dragTo = (node: HTMLElement, from: { x: number; y: number }, x: number, y: number): void => {
  fireEvent(node, pointerEvent('pointerdown', from.x, from.y));
  // Varios pasos, como un raton de verdad, para que el muelle la lleve.
  for (let step = 1; step <= 10; step += 1) {
    fireEvent(
      node,
      pointerEvent('pointermove', from.x + ((x - from.x) * step) / 10, from.y + ((y - from.y) * step) / 10)
    );
    flushFrames(1 / 30);
  }
  flushFrames(0.5);
  fireEvent(node, pointerEvent('pointerup', x, y));
};

const click = (node: HTMLElement, at: { x: number; y: number }): void => {
  fireEvent(node, pointerEvent('pointerdown', at.x, at.y));
  fireEvent(node, pointerEvent('pointerup', at.x, at.y));
};

describe('DraggableHeadline', () => {
  it('pone cada letra en su propio elemento arrastrable', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    expect(letterNodes(container).map((el) => el.textContent)).toEqual(['A', 'b', 'c', 'd']);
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

  it('da a la caja de cada letra margen para lo que sobresale de la cursiva', () => {
    // Safari recorta una letra a su caja cuando la pinta en una capa aparte
    // (al moverla, por ejemplo). El margen no debe ensanchar la letra ni lo
    // que se puede tocar de ella.
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);

    letterNodes(container).forEach((letter) => {
      expect(letter.firstElementChild).toHaveClass(
        'px-[0.3em]',
        '-mx-[0.3em]',
        'pointer-events-none'
      );
    });
  });

  it('separa la animacion de entrada de la letra que se mueve', () => {
    // Una animacion CSS con relleno manda sobre el transform en linea: si
    // estuvieran en el mismo nodo, las letras no se moverian.
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);

    letterNodes(container).forEach((letter) => {
      expect(letter).not.toHaveClass('animate-letter-in');
      expect(letter.parentElement).toHaveClass('animate-letter-in');
    });
  });

  it('no muestra siluetas mientras nada se ha movido', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    expect(ghostSlots(container)).toEqual([]);
  });

  it('al sacar una letra deja su silueta, con su mismo estilo, y la letra cae', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    const letter = letterNodes(container)[2];

    dragTo(letter, slotCenter(2), 400, 300);
    expect(ghostSlots(container)).toEqual([2]);
    expect(container.querySelector('[data-ghost]')).toHaveClass('text-sky-600');

    const heldY = 300 - slotCenter(2).y;
    flushFrames(3);

    // Ha caido hasta el suelo de la arena (600 px de alto).
    const match = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(letter.style.transform);
    expect(match).not.toBeNull();
    expect(Number(match?.[2])).toBeGreaterThan(heldY + 200);
  });

  it('el hueco vacio queda en gris y solo emite pulsos mientras se lleva su letra', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    const letter = letterNodes(container)[1];
    const from = slotCenter(1);

    // Se coge y se aleja, sin soltar.
    fireEvent(letter, pointerEvent('pointerdown', from.x, from.y));
    fireEvent(letter, pointerEvent('pointermove', 400, 300));
    flushFrames(0.2);
    const pulse = (): Element | null => container.querySelector('[data-ghost] [data-pulse]');
    expect(pulse()).toHaveClass('animate-slot-pulse');

    fireEvent(letter, pointerEvent('pointerup', 400, 300));
    flushFrames(0.2);
    expect(ghostSlots(container)).toEqual([1]);
    expect(pulse()).toBeNull();
    // El hueco en si no parpadea nunca: es gris y quieto.
    expect(container.querySelector('[data-ghost]')?.className).not.toMatch(/animate-/);

    // Al volver a cogerla del suelo, su hueco vuelve a emitir pulsos.
    flushFrames(3);
    const match = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(letter.style.transform);
    const at = { x: from.x + Number(match?.[1]), y: from.y + Number(match?.[2]) };
    fireEvent(letter, pointerEvent('pointerdown', at.x, at.y));
    expect(pulse()).not.toBeNull();
    fireEvent(letter, pointerEvent('pointermove', at.x + 50, at.y));
    fireEvent(letter, pointerEvent('pointerup', at.x + 50, at.y));
    expect(pulse()).toBeNull();
  });

  it('una letra lanzada que pasa cerca de su sitio encaja sola', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    const letter = letterNodes(container)[1];
    const home = slotCenter(1);

    // Se suelta 70 px por encima de su hueco: demasiado lejos para encajar al
    // soltar, pero al caer pasa justo por el.
    dragTo(letter, home, home.x, home.y - 70);
    expect(ghostSlots(container)).toEqual([1]);

    flushFrames(3);

    expect(ghostSlots(container)).toEqual([]);
    expect(letter.style.transform).toBe('');
  });

  it('una letra lanzada no se queda en un hueco que no es el suyo por pasar cerca', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    const [first, second] = letterNodes(container);

    // Se vacia el hueco 0 y se deja caer la segunda letra justo encima de el.
    dragTo(first, slotCenter(0), 600, 300);
    flushFrames(3);
    dragTo(second, slotCenter(1), slotCenter(0).x, slotCenter(0).y - 70);
    flushFrames(3);

    expect(ghostSlots(container)).toEqual([0, 1]);
  });

  it('un clic en una letra suelta la devuelve a su hueco', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    const letter = letterNodes(container)[1];

    dragTo(letter, slotCenter(1), 400, 300);
    flushFrames(3);
    expect(ghostSlots(container)).toEqual([1]);

    click(letter, { x: 400, y: 500 });
    flushFrames(4);

    expect(ghostSlots(container)).toEqual([]);
    expect(letter.style.transform).toBe('');
  });

  it('una letra puede encajar en el hueco libre de otra', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    const [first, second] = letterNodes(container);

    dragTo(first, slotCenter(0), 600, 300);
    flushFrames(3);
    expect(ghostSlots(container)).toEqual([0]);

    // La segunda se suelta encima del hueco de la primera.
    dragTo(second, slotCenter(1), slotCenter(0).x, slotCenter(0).y);
    flushFrames(3);

    expect(ghostSlots(container)).toEqual([1]);
    expect(second.style.transform).toContain('translate3d(-40.0px, 0.0px, 0)');
  });

  it('un hueco toma el ancho de la letra que acoge, y lo recupera al irse', () => {
    letterWidths = { 0: 50 };
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    const [wide, narrow] = letterNodes(container);
    const slot1 = container.querySelector<HTMLElement>('[data-slot="1"]') as HTMLElement;

    // Se vacia el hueco 1 y se mete en el la letra ancha.
    dragTo(narrow, slotCenter(1), 600, 300);
    flushFrames(3);
    dragTo(wide, slotCenter(0), slotCenter(1).x, slotCenter(1).y);
    flushFrames(3);

    expect(ghostSlots(container)).toEqual([0]);
    expect(slot1.style.width).toBe('50px');
    // Queda centrada en el hueco ya ensanchado (40..90): centro 65; su caja
    // propia esta en 0..50, centro 25.
    expect(wide.style.transform).toContain('translate3d(40.0px, 0.0px, 0)');

    // Al sacarla, el hueco vuelve a su ancho.
    dragTo(wide, { x: 65, y: 130 }, 300, 300);
    expect(slot1.style.width).toBe('');
  });

  it('al volver su letra, la ajena sale despedida y el hueco recupera su ancho', () => {
    // Hacia donde sale despedida es aleatorio: se fija para que el test lo sea.
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    letterWidths = { 0: 50 };
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    const [wide, narrow] = letterNodes(container);

    dragTo(narrow, slotCenter(1), 600, 300);
    flushFrames(3);
    // La letra estrecha vuelve a casa ocupada por la ancha: la ancha sale
    // despedida y el hueco recupera su ancho.
    dragTo(wide, slotCenter(0), slotCenter(1).x, slotCenter(1).y);
    flushFrames(3);
    const at = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(narrow.style.transform);
    click(narrow, { x: slotCenter(1).x + Number(at?.[1]), y: 130 + Number(at?.[2]) });
    flushFrames(4);

    expect(narrow.style.transform).toBe('');
    expect(container.querySelector<HTMLElement>('[data-slot="1"]')?.style.width).toBe('');
    // La despedida sale hacia arriba: no pasa por su hueco, que sigue vacio.
    expect(ghostSlots(container)).toEqual([0]);
    expect(wide.style.transform).not.toBe('');
  });

  it('un clic en una letra colocada no la saca de su sitio', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    const letter = letterNodes(container)[0];

    click(letter, slotCenter(0));
    flushFrames(2);

    expect(ghostSlots(container)).toEqual([]);
    expect(letter.style.transform).toBe('');
  });

  it('no muestra ninguna pista: es un easter egg', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);

    expect(container.querySelectorAll('button')).toHaveLength(0);
    expect(container.textContent).not.toMatch(/arrastra/i);

    dragTo(letterNodes(container)[0], slotCenter(0), 300, 300);
    expect(container.querySelectorAll('button')).toHaveLength(0);
    expect(container.textContent).not.toMatch(/arrastra/i);
  });

  it('entra con pausa antes de cada trozo y casi de seguido dentro del mismo', () => {
    const { container } = render(
      <DraggableHeadline
        segments={[{ text: 'Hola, ' }, { text: 'soy ' }, { text: 'Felipe Alcázar' }]}
        label="Hola, soy Felipe Alcázar"
      />
    );

    const delays = letterNodes(container).map((letter) =>
      parseFloat((letter.parentElement as HTMLElement).style.animationDelay)
    );
    const text = letterNodes(container).map((letter) => letter.textContent).join('');
    const gapBefore = (position: number): number => delays[position] - delays[position - 1];

    const letterGap = gapBefore(1); // H -> o
    const beforeSoy = gapBefore(text.indexOf('s'));
    const beforeFelipe = gapBefore(text.indexOf('F'));
    const beforeAlcazar = gapBefore(text.indexOf('A'));

    // Siempre en orden.
    delays.slice(1).forEach((delay, i) => expect(delay).toBeGreaterThan(delays[i]));
    // "Hola," pausa "soy" pausa "Felipe Alcázar".
    expect(beforeSoy).toBeCloseTo(beforeFelipe, 5);
    expect(beforeAlcazar).toBeLessThan(beforeSoy);
    expect(beforeAlcazar).toBeGreaterThan(letterGap);
  });

  it('un trozo de impacto cae palabra a palabra y cada golpe hace saltar lo que ya estaba', () => {
    const { container } = render(
      <DraggableHeadline
        segments={[
          { text: 'Hola, ' },
          { text: 'soy ' },
          { text: 'Felipe Alcázar', entrance: 'impact' },
        ]}
        label="Hola, soy Felipe Alcázar"
      />
    );

    const words = Array.from(container.querySelectorAll<HTMLElement>('p[aria-hidden] > span.whitespace-nowrap'));
    const [hola, soy, felipe, alcazar] = words;

    // Las dos palabras del nombre se animan enteras: primero Felipe y, un
    // instante despues, Alcazar.
    expect(felipe).toHaveClass('animate-headline-impact');
    expect(alcazar).toHaveClass('animate-headline-impact');
    const felipeAt = parseFloat(felipe.style.animationDelay);
    const alcazarAt = parseFloat(alcazar.style.animationDelay);
    expect(alcazarAt).toBeGreaterThan(felipeAt);
    expect(alcazarAt - felipeAt).toBeLessThan(0.25);
    // ...y sus letras no hacen la entrada letra a letra.
    felipe.querySelectorAll('[data-letter]').forEach((letter) => {
      expect(entranceOf(letter)).not.toHaveClass('animate-letter-in');
    });

    // Las primeras siguen letra a letra, sin impacto.
    expect(hola).not.toHaveClass('animate-headline-impact');
    expect(entranceOf(soy.querySelector('[data-letter]') as Element)).toHaveClass('animate-letter-in');

    // El nombre sale despues de "soy", con su pausa, y la sacudida al tocar.
    const lastSoy = soy.querySelectorAll('[data-letter]');
    const soyEnd = parseFloat(entranceOf(lastSoy[lastSoy.length - 1]).style.animationDelay);
    const impactAt = parseFloat(felipe.style.animationDelay);
    expect(impactAt).toBeGreaterThan(soyEnd + 0.2);

    // Cada golpe hace saltar a las letras que ya estaban, en onda.
    const hopsOf = (letter: Element) =>
      Array.from(letter.closest('[data-slot]')?.querySelectorAll<HTMLElement>('[data-hop]') ?? []).map(
        (hop) => ({
          at: parseFloat(hop.style.animationDelay),
          height: parseFloat(hop.style.getPropertyValue('--hop')),
        })
      );
    const letters = letterNodes(container);
    const text = letters.map((letter) => letter.textContent).join('');
    const y = letters[text.indexOf('y')];
    const h = letters[0];
    const lastFelipe = letters[text.indexOf('A') - 1];

    // "soy" salta dos veces: con Felipe y con Alcazar.
    expect(hopsOf(y)).toHaveLength(2);
    expect(hopsOf(y)[0].at).toBeGreaterThan(felipeAt);
    expect(hopsOf(y)[1].at).toBeGreaterThan(alcazarAt);
    // Felipe salta solo con Alcazar; Alcazar no salta: es el ultimo en caer.
    expect(hopsOf(lastFelipe)).toHaveLength(1);
    expect(hopsOf(letters[letters.length - 1])).toHaveLength(0);
    // La onda sale del golpe: llega antes y mas alta a lo que esta cerca.
    expect(hopsOf(y)[0].at).toBeLessThan(hopsOf(h)[0].at);
    expect(hopsOf(y)[0].height).toBeGreaterThan(hopsOf(h)[0].height);
    // Y nunca va en la letra que mueve la fisica.
    letters.forEach((letter) => expect(letter).not.toHaveClass('animate-letter-hop'));
  });

  it('sin trozo de impacto no salta nada', () => {
    const { container } = render(<DraggableHeadline segments={segments} label="Abcd" />);
    expect(container.querySelectorAll('[data-hop]')).toHaveLength(0);
  });

  it('parte en palabras para que el titular pueda cambiar de linea', () => {
    const { container } = render(
      <DraggableHeadline segments={[{ text: 'Hola, soy Felipe' }]} label="Hola, soy Felipe" />
    );

    const words = container.querySelectorAll('p[aria-hidden] > span.whitespace-nowrap');
    expect(Array.from(words).map((el) => el.textContent)).toEqual(['Hola,', 'soy', 'Felipe']);
  });
});
