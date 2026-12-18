import { GalleryClip, Project } from '../types';

const mandoClip = (file: string, label: string, caption: string): GalleryClip => ({
  label,
  caption,
  src: `${process.env.PUBLIC_URL}/projects/into-the-mando/${file}.mp4`,
  poster: `${process.env.PUBLIC_URL}/projects/into-the-mando/${file}.jpg`,
});

export const projects: Project[] = [
  {
    id: 'into-the-mando',
    title: 'INTO THE MANDO',
    featured: true,
    text: 'Un juego tranquilo de construcción en una isla, inspirado en Animal Crossing, que mezcla pixel art 2D con 3D en Blender. Hecho en Godot y pensado para móviles y PC.',
    process: 'Yo dirijo y los agentes de IA (Claude Code y Antigravity) hacen casi toda la producción: marco la visión y las prioridades, apruebo los planes, elijo entre alternativas y juzgo jugando si se siente bien. Cada cambio se comprueba solo, con pruebas, bots que juegan y capturas.',
    image: `${process.env.PUBLIC_URL}/projects/into-the-mando/house-interior.jpg`,
    technologies: ['Claude', 'Antigravity', 'Godot', 'Blender'],
    hiddenTechnologies: ['VS Code'],
    note: 'Título provisional. En desarrollo y con repositorio privado.',
    gallery: [
      mandoClip('tree-chop', 'Explorar', 'Combina mecánicas en 2D y 3D: exploras la isla y, al acercarte a algo, juegas en 3D.'),
      mandoClip('house-interior', 'Decorar y construir', 'Fabrica muebles y herramientas con lo que recoges.'),
      mandoClip('set-sail', 'Navegar', 'Construye un barco y zarpa. La brújula te devuelve a casa.'),
      mandoClip('deck-fishing', 'Pescar', 'Pesca en primera persona desde la cubierta. Si recoges muy fuerte, el sedal se rompe.'),
    ]
  },
  {
    id: 'posttopia',
    title: 'PostTopia - NTTData',
    text: 'Prototipo de Red Social para la segunda edición de NTT Data Digital Builders, con la colaboración de la Escuela Superior de Informática de Ciudad Real.',
    image: `${process.env.PUBLIC_URL}/posttopia.png`,
    link: 'https://github.com/FelipeAlcazar/NTTDataDB-Prototype',
    technologies: ['VS Code', 'React', 'TypeScript', 'JavaScript'],
    note: 'Este proyecto contribuyó a ser galardonado con el PRIMER PREMIO en la competición, valorado en 1000€.'
  },
  {
    id: 'beattracker',
    title: 'BeatTracker',
    text: 'Bot para Telegram que permite consultar eventos y conciertos de artistas mediante el API REST de TicketMaster.',
    image: `${process.env.PUBLIC_URL}/beatTracker.png`,
    link: 'https://github.com/alon159/isi-beattracker',
    technologies: ['VS Code', 'Python', 'Docker']
  },
  {
    id: 'notetopia',
    title: 'NoteTopia',
    text: 'NoteTopia es una aplicación web basada en la creación y compartición de notas de forma colaborativa inspirada en Notion.',
    image: `${process.env.PUBLIC_URL}/NoteTopia-Logo.jpg`,
    link: `${process.env.PUBLIC_URL}/NoteTopia.pdf`,
    technologies: ['VS Code', 'React', 'Node.js', 'JavaScript', 'Express', 'MongoDB'],
    buttonText: 'Ver Documentación',
    buttonColor: 'bg-red-500',
    note: 'Su repositorio es privado al incluir información sensible. Se incluye la documentación del proyecto.'
  },
  {
    id: 'littleerp',
    title: 'LittleERP',
    text: 'Aplicación ligera de Planificación de Recursos Empresariales (ERP) diseñada para gestionar y optimizar los procesos empresariales.',
    image: `${process.env.PUBLIC_URL}/logoLittleERP.png`,
    link: 'https://github.com/FelipeAlcazar/GSI-LittleERP',
    technologies: ['Visual Studio', 'C#', 'SQLite', 'Windows']
  },
  {
    id: 'pokemon-pokedex',
    title: 'IPO2 Pokémon Pokedex',
    text: 'Proyecto basado en el famoso juego Pokémon con un enfoque en el diseño mediante UWP y XAML. Aquí podrás hacer uso de una pokedex así como de un pequeño sistema de combate.',
    image: `${process.env.PUBLIC_URL}/IPO2Pokedex.png`,
    link: 'https://github.com/Enriquesmo/IPO2_Pokemon_Pokedex',
    technologies: ['Visual Studio', 'C#', 'Windows']
  },
  {
    id: 'mulsurv',
    title: 'MulSurv',
    text: 'Un juego inspirado en Vampire Survivors con modos de juego para un jugador y multijugador. Presenta un estilo pixel-like con personajes inspirados en elementos multimedia.',
    image: `${process.env.PUBLIC_URL}/MultSurv-Logo.png`,
    link: 'https://github.com/FelipeAlcazar/MulSurv',
    technologies: ['GitHub Copilot', 'VS Code', 'Python'],
    // Casi 16:10: recortado a 16:9 perderia las vidas y la puntuacion.
    galleryRatio: '800 / 506',
    galleryBackdrop: '#14301f',
    gallery: [
      {
        label: 'Partida',
        caption: 'Sobrevive a las oleadas y elige una mejora cada vez que subes de nivel.',
        src: `${process.env.PUBLIC_URL}/projects/mulsurv/gameplay.mp4`,
        poster: `${process.env.PUBLIC_URL}/projects/mulsurv/gameplay.jpg`,
      },
    ]
  },
  {
    id: 'tecweb-lists',
    title: 'SplitList',
    text: 'SplitList es una aplicación web para la gestión de listas de la compra. Permite crear listas, agregar productos, colaborar con otros usuarios mediante websockets y realizar pagos usando la API de Stripe.',
    image: `${process.env.PUBLIC_URL}/tecweb-lists.png`,
    link: 'https://github.com/FelipeAlcazar/TecWeb-Lists',
    technologies: ['VS Code', 'Angular', 'TypeScript', 'Spring Boot', 'Java', 'MySQL'],
  },
  {
    id: 'webpage',
    title: 'Página Web Personal',
    text: 'Este proyecto es la propia página que estás visitando. Está construida con React y Tailwind CSS para una experiencia dinámica, responsive y visualmente atractiva.',
    image: `${process.env.PUBLIC_URL}/webpage-logo.png`,
    link: 'https://github.com/FelipeAlcazar/webpage',
    technologies: ['Claude', 'VS Code', 'React', 'Node.js', 'TypeScript', 'JavaScript', 'Tailwind CSS']
  }

];
