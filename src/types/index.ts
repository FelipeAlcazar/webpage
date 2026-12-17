export interface Technology {
  name: string;
  logo: string;
  displayName?: string;
  usageCount?: number; // For 'Más usado' sorting
};

export interface Project {
  id: string;
  title: string;
  text: string;
  image: string;
  link: string;
  technologies: string[];
  buttonText?: string;
  buttonColor?: string;
  note?: string;
}

export interface TimelineItem {
  title: string;
  content: React.ReactNode;
}

export interface TechnologyFilterProps {
  technologies: Technology[];
  selectedTechnologies: string[];
  onFilterChange: (selectedTechnologies: string[]) => void;
  className?: string;
}

export interface Experience {
  id: string;
  company: string;
  logo: string;
  logoAlt: string;
  role: string;
  /** Fecha de inicio en formato YYYY-MM-DD. Solo cuentan el año y el mes. */
  startDate: string;
  /** Fecha de fin en formato YYYY-MM-DD. Si se omite, el puesto es el actual. */
  endDate?: string;
  /** Una frase que situa el puesto. */
  context: string;
  /** Lo concreto que se hizo. Se muestra como lista. */
  highlights: string[];
  url: string;
}
