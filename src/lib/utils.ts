import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

import { Project } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Lo que se ensena en la tarjeta y lo que solo cuenta para buscar. */
export const usesTechnology = (project: Project, technology: string): boolean =>
  project.technologies.includes(technology) || !!project.hiddenTechnologies?.includes(technology);

export const filterProjectsByTechnologies = (
  projects: Project[], 
  selectedTechnologies: string[]
): Project[] => {
  if (selectedTechnologies.length === 0) {
    return projects;
  }
  return projects.filter(project => 
    selectedTechnologies.some(tech => usesTechnology(project, tech))
  );
};

export const calculateAge = (birthDate: string): number => {
  const today = new Date();
  const birthDateObj = new Date(birthDate);
  let age = today.getFullYear() - birthDateObj.getFullYear();
  const monthDifference = today.getMonth() - birthDateObj.getMonth();
  if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDateObj.getDate())) {
    age--;
  }
  return age;
};

const MONTHS_ES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

/**
 * Convierte "YYYY-MM-DD" en una fecha en hora local.
 * `new Date("2026-01-01")` se interpreta como UTC y puede caer en el mes
 * anterior segun la zona horaria, por eso se construye a mano.
 */
const parseLocalDate = (value: string): Date => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
};

/**
 * Meses naturales que abarca un periodo, contando el primero y el ultimo.
 * Abril a junio son 3 meses, igual que en el CV. El dia del mes no influye.
 */
export const countMonths = (startDate: string, endDate?: string): number => {
  const start = parseLocalDate(startDate);
  const end = endDate ? parseLocalDate(endDate) : new Date();
  const months =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth()) +
    1;
  return Math.max(months, 1);
};

/** 3 -> "3 meses", 12 -> "1 ano", 14 -> "1 ano y 2 meses" */
export const formatDuration = (months: number): string => {
  if (months < 12) {
    return `${months} ${months === 1 ? 'mes' : 'meses'}`;
  }
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  const yearLabel = `${years} ${years === 1 ? 'año' : 'años'}`;
  if (remainingMonths === 0) {
    return yearLabel;
  }
  return `${yearLabel} y ${remainingMonths} ${remainingMonths === 1 ? 'mes' : 'meses'}`;
};

/** "2025-02-11" -> "Feb 2025" */
export const formatMonthYear = (value: string): string => {
  const date = parseLocalDate(value);
  return `${MONTHS_ES[date.getMonth()]} ${date.getFullYear()}`;
};
