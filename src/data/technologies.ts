import { Technology } from '../types';

//Obtained from https://svgl.app/directory/library

export const technologies: Technology[] = [
  { name: 'React', logo: `${process.env.PUBLIC_URL}/react.svg`, displayName: 'React' },
  { name: 'TypeScript', logo: `${process.env.PUBLIC_URL}/typescript.svg`, selectedLogo: `${process.env.PUBLIC_URL}/typescript-white.svg`, displayName: 'TypeScript' },
  { name: 'JavaScript', logo: `${process.env.PUBLIC_URL}/javascript.svg`, selectedLogo: `${process.env.PUBLIC_URL}/javascript-white.svg`, displayName: 'JavaScript' },
  { name: 'Python', logo: `${process.env.PUBLIC_URL}/python.svg`, displayName: 'Python' },
  { name: 'Node.js', logo: `${process.env.PUBLIC_URL}/nodejs.svg`, selectedLogo: `${process.env.PUBLIC_URL}/nodejs-white.svg`, displayName: 'Node.js' },
  { name: 'Express', logo: `${process.env.PUBLIC_URL}/express.svg`, displayName: 'Express' },
  { name: 'MongoDB', logo: `${process.env.PUBLIC_URL}/mongodb.svg`, displayName: 'MongoDB' },
  { name: 'C#', logo: `${process.env.PUBLIC_URL}/csharp.svg`, selectedLogo: `${process.env.PUBLIC_URL}/csharp-white.svg`, displayName: 'C#' },
  { name: 'Visual Studio', logo: `${process.env.PUBLIC_URL}/visual-studio.svg`, displayName: 'Visual Studio' },
  { name: 'VS Code', logo: `${process.env.PUBLIC_URL}/vscode.svg`, displayName: 'VS Code' },
  { name: 'SQLite', logo: `${process.env.PUBLIC_URL}/sqlite.svg`, displayName: 'SQLite' },
  { name: 'Docker', logo: `${process.env.PUBLIC_URL}/docker.svg`, displayName: 'Docker' },
  { name: 'Tailwind CSS', logo: `${process.env.PUBLIC_URL}/tailwindcss.svg`, displayName: 'Tailwind CSS' },
  { name: 'Windows', logo: `${process.env.PUBLIC_URL}/windows.svg`, displayName: 'Windows' },
  { name: 'Angular', logo: `${process.env.PUBLIC_URL}/angular.svg`, selectedLogo: `${process.env.PUBLIC_URL}/angular-white.svg`, displayName: 'Angular' },
  { name: 'Spring Boot', logo: `${process.env.PUBLIC_URL}/springboot.svg`, selectedLogo: `${process.env.PUBLIC_URL}/springboot-white.svg`, displayName: 'Spring Boot' },
  { name: 'MySQL', logo: `${process.env.PUBLIC_URL}/mysql.svg`, displayName: 'MySQL' },
  { name: 'Java', logo: `${process.env.PUBLIC_URL}/java.svg`, displayName: 'Java' },
  { name: 'Godot', logo: `${process.env.PUBLIC_URL}/godot.svg`, selectedLogo: `${process.env.PUBLIC_URL}/godot-white.svg`, displayName: 'Godot' },
  { name: 'Blender', logo: `${process.env.PUBLIC_URL}/blender.svg`, selectedLogo: `${process.env.PUBLIC_URL}/blender-white.svg`, displayName: 'Blender' },
  { name: 'Claude', ai: true, logo: `${process.env.PUBLIC_URL}/claude.svg`, displayName: 'Claude' },
  { name: 'Antigravity', ai: true, logo: `${process.env.PUBLIC_URL}/antigravity.svg`, displayName: 'Antigravity' },
  { name: 'GitHub Copilot', ai: true, logo: `${process.env.PUBLIC_URL}/github-copilot.svg`, darkLogo: `${process.env.PUBLIC_URL}/github-copilot-white.svg`, displayName: 'GitHub Copilot' },
];
