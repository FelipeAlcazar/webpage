import React from 'react';
import { act, render } from '@testing-library/react';
import ShineBorder from './shine-border';
import { BackgroundBeams } from './background-beams';
import ProjectGallery from './project-gallery';

// framer-motion es ESM y Jest no lo transforma.
jest.mock('framer-motion', () => ({
  motion: {
    path: ({ initial, animate, transition, ...props }: Record<string, unknown>) => <path {...props} />,
  },
}));

/** IntersectionObserver de mentira: el test decide que esta en pantalla. */
let observers: ((visible: boolean) => void)[] = [];

const setVisible = (visible: boolean): void => {
  act(() => observers.forEach((notify) => notify(visible)));
};

beforeEach(() => {
  observers = [];
  (window as any).IntersectionObserver = class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      observers.push((visible) => callback([{ isIntersecting: visible }]));
    }
    observe() {}
    disconnect() {}
  };
  jest.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
  jest.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});

afterEach(() => {
  delete (window as any).IntersectionObserver;
  jest.restoreAllMocks();
});

describe('nada consume fuera de pantalla', () => {
  it('el borde de la portada solo se anima cuando se ve', () => {
    const { container } = render(<ShineBorder>hola</ShineBorder>);
    const animated = () => container.querySelector('[class*="animate-shine"]');

    setVisible(true);
    expect(animated()).not.toBeNull();
    setVisible(false);
    expect(animated()).toBeNull();
  });

  it('los rayos del fondo se desmontan al salir de pantalla', () => {
    const { container } = render(<BackgroundBeams />);
    const beams = () => container.querySelectorAll('path[stroke^="url(#linearGradient"]').length;

    setVisible(true);
    expect(beams()).toBeGreaterThan(0);
    setVisible(false);
    expect(beams()).toBe(0);
  });

  it('las portadas de los clips no se piden hasta que el carrusel esta cerca', () => {
    const clips = [{ label: 'A', caption: 'a', src: 'a.mp4', poster: 'a.jpg' }];
    const { container } = render(<ProjectGallery clips={clips} title="Juego" />);
    const video = container.querySelector('video') as HTMLVideoElement;

    expect(video.getAttribute('poster')).toBeNull();
    setVisible(true);
    expect(video.getAttribute('poster')).toBe('a.jpg');
    // Una vez cargada, no se quita al alejarse.
    setVisible(false);
    expect(video.getAttribute('poster')).toBe('a.jpg');
  });
});
