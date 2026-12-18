export interface Technology {
  name: string;
  logo: string;
  displayName?: string;
  /**
   * Logo para el boton marcado (fondo azul). Sin el, el logo se pinta entero de
   * blanco, que borra los detalles de los que son un bloque con algo dentro.
   */
  selectedLogo?: string;
  /** Version para fondos oscuros, si el logo no se ve en ellos. */
  darkLogo?: string;
  /** Es un asistente de IA: el boton "IA" filtra por todas ellas. */
  ai?: boolean;
  usageCount?: number; // For 'Más usado' sorting
};

export interface GalleryClip {
  /** Nombre corto, para la pestana. */
  label: string;
  caption: string;
  src: string;
  /** Primer fotograma, mientras el video no ha cargado. */
  poster: string;
}

export interface Project {
  id: string;
  title: string;
  text: string;
  image: string;
  /** Sin enlace si no hay nada publico que ensenar (repositorio privado). */
  link?: string;
  technologies: string[];
  /** Cuentan al filtrar, pero no se ensenan en la tarjeta. */
  hiddenTechnologies?: string[];
  /** Clips del proyecto, en lugar de la imagen. */
  gallery?: GalleryClip[];
  /** Tarjeta ancha y destacada; sin esto los clips van en una tarjeta pequena. */
  featured?: boolean;
  /** Proporcion de los clips, p. ej. '800 / 506', si no son 16:9. */
  galleryRatio?: string;
  /** Color oscuro del juego: fondo de la tarjeta pequena y de lo que el video no llena. */
  galleryBackdrop?: string;
  buttonText?: string;
  buttonColor?: string;
  note?: string;
  /** Como se ha desarrollado; solo en la tarjeta ancha. */
  process?: string;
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
