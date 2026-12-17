import { Experience } from '../types';

/** Unica fuente de verdad del inicio en Accenture. Solo cuentan el mes y el anio. */
export const ACCENTURE_START_DATE = '2026-01-01';

/**
 * Experiencia profesional, en el mismo orden que el CV: lo mas reciente primero.
 *
 * La duracion en meses NO se escribe a mano, se calcula con `countMonths`.
 * Si un puesto no tiene `endDate`, se considera el actual y los meses crecen
 * solos con el paso del tiempo.
 */
export const experiences: Experience[] = [
  {
    id: 'accenture',
    company: 'Accenture España',
    logo: `${process.env.PUBLIC_URL}/Accenture.svg.webp`,
    logoAlt: 'Logotipo de Accenture',
    role: 'Custom Software Engineering Analyst',
    startDate: ACCENTURE_START_DATE,
    context:
      'Ingeniería de software sobre una plataforma bancaria legacy de crédito sindicado.',
    highlights: [
      'Diseño y construcción en Python de pipelines de agentes LLM que analizan el código y generan documentación técnica, historias de usuario, escenarios BDD y código Angular 13.',
      'Evaluación técnica y funcional de 14 áreas de la plataforma, con estrategia de modernización 7Rs.',
      'Mantenimiento correctivo en Java, JSP y Struts sobre el sistema en producción.',
      'Claude Code, GitHub Copilot y Gemini a diario, trabajando en inglés con equipo internacional.',
    ],
    url: 'https://www.accenture.com/es-es',
  },
  {
    id: 'nttdata',
    company: 'NTT DATA Spain',
    logo: `${process.env.PUBLIC_URL}/NTTData-logo.png`,
    logoAlt: 'Logotipo de NTT DATA',
    role: 'Frontend Web Developer',
    startDate: '2025-02-11',
    endDate: '2025-07-31',
    context:
      'Prácticas de Grado. Desarrollo web frontend con Angular para una empresa cervecera reconocida.',
    highlights: ['AWS, Redux con NgRx, Scrum y SCSS.'],
    url: 'https://es.nttdata.com/',
  },
  {
    id: 'dimax',
    company: 'DIMAX Soluciones Integrales',
    logo: `${process.env.PUBLIC_URL}/DIMAX-logo.png`,
    logoAlt: 'Logotipo de DIMAX Soluciones Integrales',
    role: 'Software Developer',
    startDate: '2021-04-07',
    endDate: '2021-06-18',
    context:
      'Prácticas de CFGS. Desarrollo web con WordPress e investigación de software ERP.',
    highlights: ['Programación IoT en C++ con placas Arduino.'],
    url: 'http://www.dimax.es',
  },
];
