/** Un trozo de la biografia. `accent` lo pinta como palabra destacada. */
export interface BioSegment {
  text: string;
  accent?: boolean;
}

/**
 * La biografia, en trozos.
 *
 * Esta como datos y no como JSX porque el componente que la pinta necesita
 * partirla en letras sueltas para que cada una responda al puntero, y eso no se
 * puede hacer recorriendo elementos de React sin romperlos.
 *
 * Un `\n\n` separa parrafos.
 */
export const buildBio = (age: number): BioSegment[] => [
  { text: 'Mi nombre es ' },
  { text: 'Felipe Alcázar Gómez', accent: true },
  { text: '.\n\n' },

  { text: 'Tengo ' },
  { text: `${age} años`, accent: true },
  { text: ', vivo en Ciudad Real y soy ' },
  { text: 'Ingeniero Informático', accent: true },
  { text: '.\n\n' },

  { text: 'Destaco por mi ' },
  { text: 'proactividad', accent: true },
  { text: ', por estar siempre listo para trabajar en ' },
  { text: 'equipo', accent: true },
  { text: ' como se debe, con incansables ganas de ' },
  { text: 'aprender', accent: true },
  { text: '.\n\n' },

  { text: 'Aquí podrás encontrar toda la información sobre mi ' },
  { text: 'formación', accent: true },
  { text: ' académica, ' },
  { text: 'experiencia', accent: true },
  { text: ' profesional y ' },
  { text: 'proyectos', accent: true },
  { text: ' personales.\n\n' },

  { text: '¡Espero que te guste!' },
];
