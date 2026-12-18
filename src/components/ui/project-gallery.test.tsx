import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import ProjectGallery from './project-gallery';

const clips = [
  { label: 'Talar', caption: 'Cortar un arbol', src: 'a.mp4', poster: 'a.jpg' },
  { label: 'Navegar', caption: 'Zarpar', src: 'b.mp4', poster: 'b.jpg' },
  { label: 'Pescar', caption: 'Desde la cubierta', src: 'c.mp4', poster: 'c.jpg' },
];

let play: jest.SpyInstance;

beforeEach(() => {
  play = jest.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
  jest.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

const videos = (container: HTMLElement): HTMLVideoElement[] => Array.from(container.querySelectorAll('video'));
const selected = (): string | null => screen.getByRole('tab', { selected: true }).textContent;

const pointer = (type: string, clientX: number): MouseEvent =>
  new MouseEvent(type, { bubbles: true, clientX });

describe('ProjectGallery', () => {
  it('muestra el primer clip y solo reproduce ese', () => {
    const { container } = render(<ProjectGallery clips={clips} title="Juego" />);

    expect(selected()).toBe('Talar');
    expect(screen.getByText('Cortar un arbol')).toBeInTheDocument();
    expect(play.mock.instances).toEqual([videos(container)[0]]);
  });

  it('no descarga los clips que no se estan viendo', () => {
    const { container } = render(<ProjectGallery clips={clips} title="Juego" />);
    expect(videos(container).map((v) => v.getAttribute('preload'))).toEqual(['auto', 'none', 'none']);
  });

  it('cambia de clip con las pestanas', () => {
    const { container } = render(<ProjectGallery clips={clips} title="Juego" />);

    fireEvent.click(screen.getByRole('tab', { name: 'Pescar' }));

    expect(selected()).toBe('Pescar');
    expect(screen.getByText('Desde la cubierta')).toBeInTheDocument();
    expect(play.mock.instances[play.mock.instances.length - 1]).toBe(videos(container)[2]);
  });

  it('las flechas dan la vuelta por los extremos', () => {
    render(<ProjectGallery clips={clips} title="Juego" />);

    fireEvent.click(screen.getByRole('button', { name: 'Clip anterior' }));
    expect(selected()).toBe('Pescar');
    fireEvent.click(screen.getByRole('button', { name: 'Clip siguiente' }));
    expect(selected()).toBe('Talar');
  });

  it('todo el lateral es pulsable, de arriba abajo', () => {
    render(<ProjectGallery clips={clips} title="Juego" />);

    ['Clip anterior', 'Clip siguiente'].forEach((name) => {
      expect(screen.getByRole('button', { name })).toHaveClass('top-0', 'bottom-0', 'w-1/5');
    });
  });

  it('deslizar empezando en un lateral pasa un solo clip', () => {
    render(<ProjectGallery clips={clips} title="Juego" />);
    const next = screen.getByRole('button', { name: 'Clip siguiente' });

    // Con raton, el navegador lanza tambien un clic al soltar.
    fireEvent(next, pointer('pointerdown', 300));
    fireEvent(next, pointer('pointerup', 200));
    fireEvent.click(next);
    expect(selected()).toBe('Navegar');

    // El siguiente clic normal vuelve a contar.
    fireEvent(next, pointer('pointerdown', 300));
    fireEvent(next, pointer('pointerup', 300));
    fireEvent.click(next);
    expect(selected()).toBe('Pescar');
  });

  it('una sola barra sobre el video muestra el avance del clip en curso', () => {
    const { container } = render(<ProjectGallery clips={clips} title="Juego" />);
    const bars = () => container.querySelectorAll<HTMLElement>('[data-stage] [data-progress]');
    const fill = () => (bars()[0].firstElementChild as HTMLElement).style.transform;
    const playTo = (index: number, seconds: number) => {
      const video = videos(container)[index];
      Object.defineProperty(video, 'duration', { configurable: true, value: 10 });
      Object.defineProperty(video, 'currentTime', { configurable: true, writable: true, value: seconds });
      fireEvent.timeUpdate(video);
    };

    expect(bars()).toHaveLength(1);
    expect(container.querySelectorAll('[data-progress]')).toHaveLength(1);
    playTo(0, 4);
    expect(fill()).toBe('scaleX(0.4)');

    // Al cambiar de clip empieza de cero, y el anterior ya no la mueve.
    fireEvent.click(screen.getByRole('tab', { name: 'Navegar' }));
    expect(fill()).toBe('scaleX(0)');
    playTo(0, 9);
    expect(fill()).toBe('scaleX(0)');
  });

  it('al terminar un clip pasa al siguiente', () => {
    const { container } = render(<ProjectGallery clips={clips} title="Juego" />);
    fireEvent.ended(videos(container)[0]);
    expect(selected()).toBe('Navegar');
  });

  it('se puede pasar deslizando el dedo', () => {
    const { container } = render(<ProjectGallery clips={clips} title="Juego" />);
    const stage = container.querySelector('[data-stage]') as HTMLElement;

    fireEvent(stage, pointer('pointerdown', 200));
    fireEvent(stage, pointer('pointerup', 120));
    expect(selected()).toBe('Navegar');

    fireEvent(stage, pointer('pointerdown', 120));
    fireEvent(stage, pointer('pointerup', 200));
    expect(selected()).toBe('Talar');

    // Un toque sin desplazamiento no cambia nada.
    fireEvent(stage, pointer('pointerdown', 100));
    fireEvent(stage, pointer('pointerup', 110));
    expect(selected()).toBe('Talar');
  });
});
