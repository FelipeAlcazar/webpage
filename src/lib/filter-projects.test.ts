import { filterProjectsByTechnologies } from './utils';
import { projects } from '../data/projects';

describe('filtro de proyectos', () => {
  it('Into The Mando sale al filtrar por VS Code sin ensenarlo en su tarjeta', () => {
    const found = filterProjectsByTechnologies(projects, ['VS Code']).map((project) => project.id);
    expect(found).toContain('into-the-mando');

    const mando = projects.find((project) => project.id === 'into-the-mando')!;
    expect(mando.technologies).not.toContain('VS Code');
  });
});
