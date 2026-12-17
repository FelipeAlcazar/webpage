import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import ExperienceCards from './experience-cards';
import { experiences } from '../../data/experience';

// BlurFade usa framer-motion, que se publica como ESM y el Jest de CRA no lo
// transforma. Aqui solo interesa lo que renderiza ExperienceCards, asi que se
// sustituye por un contenedor transparente.
jest.mock('./blur-fade', () => ({
  __esModule: true,
  default: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}));

// Collapse tambien usa framer-motion. Se sustituye conservando lo que importa
// para el test: el contenido solo existe cuando esta abierto.
jest.mock('./collapse', () => ({
  __esModule: true,
  default: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div>{children}</div> : null,
}));

// jsdom no implementa matchMedia, que es lo que usa el 3D para decidir si se
// activa. Se simula un dispositivo tactil: asi el componente se renderiza por
// la rama sin inclinacion.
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
});

const accentureCard = () =>
  screen.getByRole('button', { name: /Custom Software Engineering Analyst/ });

describe('ExperienceCards', () => {
  it('muestra la cabecera de los tres puestos', () => {
    render(<ExperienceCards experiences={experiences} />);

    expect(screen.getByText('Custom Software Engineering Analyst')).toBeInTheDocument();
    expect(screen.getByText('Frontend Web Developer')).toBeInTheDocument();
    expect(screen.getByText('Software Developer')).toBeInTheDocument();
    expect(screen.getByText('Accenture España')).toBeInTheDocument();
  });

  it('marca como actual solo el puesto sin fecha de fin', () => {
    render(<ExperienceCards experiences={experiences} />);

    expect(screen.getAllByText('Ahora')).toHaveLength(1);
    expect(screen.getByText(/Feb 2025/)).toBeInTheDocument();
    expect(screen.getByText(/Abr 2021/)).toBeInTheDocument();
  });

  it('mantiene el detalle del CV plegado hasta que se hace clic', () => {
    render(<ExperienceCards experiences={experiences} />);

    const detail = /plataforma bancaria legacy de crédito sindicado/;
    expect(screen.queryByText(detail)).not.toBeInTheDocument();

    fireEvent.click(accentureCard());
    expect(screen.getByText(detail)).toBeInTheDocument();
    expect(screen.getByText(/estrategia de modernización 7Rs/)).toBeInTheDocument();
  });

  it('vuelve a plegar el detalle con un segundo clic', () => {
    render(<ExperienceCards experiences={experiences} />);

    const detail = /plataforma bancaria legacy de crédito sindicado/;

    fireEvent.click(accentureCard());
    expect(screen.getByText(detail)).toBeInTheDocument();

    fireEvent.click(accentureCard());
    expect(screen.queryByText(detail)).not.toBeInTheDocument();
  });

  it('despliega cada tarjeta por separado', () => {
    render(<ExperienceCards experiences={experiences} />);

    fireEvent.click(screen.getByRole('button', { name: /Frontend Web Developer/ }));

    expect(screen.getByText(/empresa cervecera reconocida/)).toBeInTheDocument();
    // La de Accenture sigue cerrada.
    expect(
      screen.queryByText(/plataforma bancaria legacy de crédito sindicado/)
    ).not.toBeInTheDocument();
  });

  it('enlaza a la web de la empresa dentro del detalle', () => {
    render(<ExperienceCards experiences={experiences} />);

    expect(screen.queryByRole('link', { name: /Accenture España/ })).not.toBeInTheDocument();

    fireEvent.click(accentureCard());

    const link = screen.getByRole('link', { name: /Accenture España/ });
    expect(link).toHaveAttribute('href', 'https://www.accenture.com/es-es');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('no renderiza nada si no hay experiencia', () => {
    const { container } = render(<ExperienceCards experiences={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
