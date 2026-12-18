"use client";




import React, { useState, useEffect } from "react";
import { cn, usesTechnology } from "../../lib/utils";
import BlurFade from "./blur-fade";
import { ChevronIcon, CloseIcon } from "./icons";
import { useOnScreen } from "../../lib/use-on-screen";
import type { TechnologyFilterProps } from "../../types";
import { projects } from "../../data/projects";

/**
 * Purpurina de la IA: salen del borde de arriba, saltan hasta `up` y caen a los
 * lados hasta `fall` (px desde ese borde), sin tapar el centro.
 */
const SPARKLES = [
  { x: -36, up: -18, fall: 44, delay: 0, size: 11, color: '#f59e0b' },
  { x: 34, up: -22, fall: 40, delay: 0, size: 12, color: '#a855f7' },
  { x: -22, up: -27, fall: 32, delay: 0.05, size: 9, color: '#0ea5e9' },
  { x: 44, up: -11, fall: 48, delay: 0.05, size: 9, color: '#ec4899' },
  { x: 20, up: -30, fall: 30, delay: 0.1, size: 8, color: '#f59e0b' },
  { x: -46, up: -9, fall: 50, delay: 0.1, size: 8, color: '#6366f1' },
];

/** Lo que tardan en apagarse todas; despues se retiran. */
const SPARKLE_MS = 1300;

/** `scale` agranda el vuelo y las chispas para una tarjeta, mas ancha que el boton. */
const Sparkles: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <>
    {SPARKLES.map((spark, i) => {
      const size = spark.size * (scale > 1 ? 1.3 : 1);
      return (
        <span
          key={i}
          data-sparkle=""
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 z-20 opacity-0 animate-sparkle-x motion-reduce:hidden"
          style={
            {
              '--x': `${spark.x * scale}px`,
              marginLeft: -size / 2,
              marginTop: -size / 2,
              animationDelay: `${spark.delay}s`,
            } as React.CSSProperties
          }
        >
          <svg
            viewBox="0 0 24 24"
            fill={spark.color}
            width={size}
            height={size}
            className="block animate-sparkle-y"
            style={
              {
                '--up': `${spark.up * scale}px`,
                '--fall': `${spark.fall * scale}px`,
                animationDelay: `${spark.delay}s`,
              } as React.CSSProperties
            }
          >
            <path d="M12 0c1.2 6.6 5.4 10.8 12 12-6.6 1.2-10.8 5.4-12 12-1.2-6.6-5.4-10.8-12-12C6.6 10.8 10.8 6.6 12 0Z" />
          </svg>
        </span>
      );
    })}
  </>
);

/** El boton se encoge y rebota al pulsarlo, para que se note el golpe. */
const bounce = (element: HTMLElement): void => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  element.animate?.(
    [{ transform: 'scale(1)' }, { transform: 'scale(0.8)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }],
    { duration: 420, easing: 'ease-out' }
  );
};

// El degradado de la IA, compartido por su boton y sus tecnologias. Tailwind
// necesita las clases escritas enteras. Muchos tonos seguidos entre el azul y el
// rosa para que el cambio sea suave, con dos vueltas de esquina a esquina para
// que, al moverse, la imagen repita sin costura.
const aiGradient = "[background:linear-gradient(315deg,#0ea5e9,#2a96ee_2.27%,#3f86f1_4.55%,#5176f2_6.82%,#6366f1_9.09%,#7a60f3_11.36%,#915af5_13.64%,#a855f7_15.91%,#ba51e7_18.18%,#cc4ed0_20.45%,#dc4bb6_22.73%,#ec4899_25%,#dc4bb6_27.27%,#cc4ed0_29.55%,#ba51e7_31.82%,#a855f7_34.09%,#915af5_36.36%,#7a60f3_38.64%,#6366f1_40.91%,#5176f2_43.18%,#3f86f1_45.45%,#2a96ee_47.73%,#0ea5e9_50%,#2a96ee_52.27%,#3f86f1_54.55%,#5176f2_56.82%,#6366f1_59.09%,#7a60f3_61.36%,#915af5_63.64%,#a855f7_65.91%,#ba51e7_68.18%,#cc4ed0_70.45%,#dc4bb6_72.73%,#ec4899_75%,#dc4bb6_77.27%,#cc4ed0_79.55%,#ba51e7_81.82%,#a855f7_84.09%,#915af5_86.36%,#7a60f3_88.64%,#6366f1_90.91%,#5176f2_93.18%,#3f86f1_95.45%,#2a96ee_97.73%,#0ea5e9)]";
const aiTileFilled = "border-transparent [background:linear-gradient(315deg,#0ea5e9,#2a96ee_2.27%,#3f86f1_4.55%,#5176f2_6.82%,#6366f1_9.09%,#7a60f3_11.36%,#915af5_13.64%,#a855f7_15.91%,#ba51e7_18.18%,#cc4ed0_20.45%,#dc4bb6_22.73%,#ec4899_25%,#dc4bb6_27.27%,#cc4ed0_29.55%,#ba51e7_31.82%,#a855f7_34.09%,#915af5_36.36%,#7a60f3_38.64%,#6366f1_40.91%,#5176f2_43.18%,#3f86f1_45.45%,#2a96ee_47.73%,#0ea5e9_50%,#2a96ee_52.27%,#3f86f1_54.55%,#5176f2_56.82%,#6366f1_59.09%,#7a60f3_61.36%,#915af5_63.64%,#a855f7_65.91%,#ba51e7_68.18%,#cc4ed0_70.45%,#dc4bb6_72.73%,#ec4899_75%,#dc4bb6_77.27%,#cc4ed0_79.55%,#ba51e7_81.82%,#a855f7_84.09%,#915af5_86.36%,#7a60f3_88.64%,#6366f1_90.91%,#5176f2_93.18%,#3f86f1_95.45%,#2a96ee_97.73%,#0ea5e9)_border-box]";
const aiTileOutlined =
  "border-transparent [background:linear-gradient(#fff,#fff)_padding-box,linear-gradient(315deg,#0ea5e9,#2a96ee_2.27%,#3f86f1_4.55%,#5176f2_6.82%,#6366f1_9.09%,#7a60f3_11.36%,#915af5_13.64%,#a855f7_15.91%,#ba51e7_18.18%,#cc4ed0_20.45%,#dc4bb6_22.73%,#ec4899_25%,#dc4bb6_27.27%,#cc4ed0_29.55%,#ba51e7_31.82%,#a855f7_34.09%,#915af5_36.36%,#7a60f3_38.64%,#6366f1_40.91%,#5176f2_43.18%,#3f86f1_45.45%,#2a96ee_47.73%,#0ea5e9_50%,#2a96ee_52.27%,#3f86f1_54.55%,#5176f2_56.82%,#6366f1_59.09%,#7a60f3_61.36%,#915af5_63.64%,#a855f7_65.91%,#ba51e7_68.18%,#cc4ed0_70.45%,#dc4bb6_72.73%,#ec4899_75%,#dc4bb6_77.27%,#cc4ed0_79.55%,#ba51e7_81.82%,#a855f7_84.09%,#915af5_86.36%,#7a60f3_88.64%,#6366f1_90.91%,#5176f2_93.18%,#3f86f1_95.45%,#2a96ee_97.73%,#0ea5e9)_border-box]";

const pillClass =
  "flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold shadow-sm transition-colors duration-200 hover:border-sky-400 hover:text-sky-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400";

export const TechnologyFilter: React.FC<TechnologyFilterProps> = ({
  technologies,
  selectedTechnologies,
  onFilterChange,
  className,
}) => {
  const [showAll, setShowAll] = useState(false);
  /** De donde salen las chispas; `n` cuenta las pulsaciones y sirve de clave. */
  const [burst, setBurst] = useState({ from: '', n: 0 });

  useEffect(() => {
    if (!burst.from) return;
    const timer = setTimeout(() => setBurst((last) => ({ ...last, from: '' })), SPARKLE_MS);
    return () => clearTimeout(timer);
  }, [burst]);

  // El rebote acompana a cada pulsacion; las chispas, solo al marcar.
  const press = (from: string, element: HTMLElement, selecting: boolean) => {
    bounce(element);
    setBurst((last) => ({ from: selecting ? from : '', n: last.n + 1 }));
  };
  // Los colores solo se mueven mientras el filtro esta a la vista.
  const rootRef = React.useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(rootRef);
  const aiFlow = onScreen && "animate-ai-flow motion-reduce:[animation-play-state:paused]";
  const [isMobile, setIsMobile] = useState(false);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | 'most-used'>('most-used');

  const sortedTechnologies = React.useMemo(() => {
    if (sortOrder === 'most-used') {
      const techProjectCount: Record<string, number> = {};
      technologies.forEach(tech => {
        techProjectCount[tech.name] = projects.filter(project => usesTechnology(project, tech.name)).length;
      });
      return [...technologies].sort((a, b) => {
        const countDiff = (techProjectCount[b.name] || 0) - (techProjectCount[a.name] || 0);
        if (countDiff !== 0) return countDiff;
        const aName = a.displayName || a.name;
        const bName = b.displayName || b.name;
        return aName.localeCompare(bName, 'es', { sensitivity: 'base' });
      });
    }
    const sorted = [...technologies].sort((a, b) => {
      const aName = a.displayName || a.name;
      const bName = b.displayName || b.name;
      return aName.localeCompare(bName, 'es', { sensitivity: 'base' });
    });
    return sortOrder === 'asc' ? sorted : sorted.reverse();
  }, [technologies, sortOrder]);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Las marcadas van delante, cada grupo en el orden elegido. Plegada queda una
  // fila (dos en movil), que crece solo si hay mas marcadas de las que caben:
  // esconder una filtraria sin que se viera por que.
  const limit = isMobile ? 6 : 8;
  const marked = sortedTechnologies.filter((tech) => selectedTechnologies.includes(tech.name));
  const ordered = [...marked, ...sortedTechnologies.filter((tech) => !selectedTechnologies.includes(tech.name))];
  const technologiesToShow = showAll ? ordered : ordered.slice(0, Math.max(limit, marked.length));
  const hidden = sortedTechnologies.length - technologiesToShow.length;

  const toggleTechnology = (techName: string) => {
    const isSelected = selectedTechnologies.includes(techName);
    let newSelected: string[];
    
    if (isSelected) {
      newSelected = selectedTechnologies.filter(tech => tech !== techName);
    } else {
      newSelected = [...selectedTechnologies, techName];
    }
    
    onFilterChange(newSelected);
  };

  const aiNames = technologies.filter((tech) => tech.ai).map((tech) => tech.name);
  const aiActive =
    selectedTechnologies.length === aiNames.length && aiNames.every((name) => selectedTechnologies.includes(name));

  const clearAllFilters = () => {
    onFilterChange([]);
  };

  const toggleShowAll = () => {
    setShowAll(!showAll);
  };

  return (
    <div ref={rootRef} className={cn("w-full max-w-6xl mx-auto px-4 md:px-6", className)}>
      <div className="text-center mb-4">
        <div className="inline-flex py-4 items-center gap-2 text-sm justify-center w-full">
          {/* No es un orden sino un filtro: boton aparte, que se rellena con
              un degradado al activarlo. */}
          <BlurFade inView={true} className="relative z-20">
            <span className="relative flex">
              <button
                type="button"
                aria-pressed={aiActive}
                onClick={(event) => {
                  press('ia', event.currentTarget, !aiActive);
                  onFilterChange(aiActive ? [] : aiNames);
                }}
                className={cn("relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full p-0.5 shadow-md transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400", aiGradient, aiFlow)}
              >
                <span
                  className={cn(
                    "flex h-full w-full items-center justify-center rounded-full text-xs font-bold transition-colors duration-300",
                    aiActive ? "text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.7)]" : "bg-white text-gray-800"
                  )}
                >
                  IA
                </span>
              </button>
              {burst.from === 'ia' && <Sparkles key={burst.n} />}
            </span>
          </BlurFade>
          <BlurFade inView={true}>
          <div className="flex bg-gray-100 rounded-xl shadow-inner p-1">
            {[
              { value: 'most-used', label: 'Más usado' },
              { value: 'asc', label: 'A-Z' },
              { value: 'desc', label: 'Z-A' },
            ].map((option, idx, arr) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setSortOrder(option.value as 'asc' | 'desc' | 'most-used')}
                aria-pressed={sortOrder === option.value}
                className={cn(
                  "px-4 py-1 text-xs font-semibold rounded-lg transition-all duration-200 focus:outline-none",
                  sortOrder === option.value
                    ? "bg-sky-600 text-white shadow-md scale-105"
                    : "bg-transparent text-gray-700 hover:bg-sky-100"
                )}
                style={{ marginRight: idx !== arr.length - 1 ? 4 : 0 }}
              >
                {option.label}
              </button>
            ))}
          </div>
          </BlurFade>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-4 mb-6">
        {technologiesToShow.map((tech, idx) => {
          const isSelected = selectedTechnologies.includes(tech.name);
          return (
            <BlurFade key={tech.name} className={burst.from === tech.name ? "relative z-30" : undefined} inView={true} delay={0.05 * (idx < limit ? idx : idx - limit)}>
              <span className="relative flex">
                <button
                  onClick={(event) => {
                    if (tech.ai) press(tech.name, event.currentTarget, !isSelected);
                    toggleTechnology(tech.name);
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center p-4 rounded-2xl border-2 transform hover:scale-105 shadow-lg hover:shadow-xl",
                    "w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28",
                    isSelected && "scale-105",
                    tech.ai
                      ? ["transition-transform", isSelected ? aiTileFilled : aiTileOutlined, aiFlow]
                      : ["transition-all duration-300 ease-in-out", isSelected ? "bg-sky-600 border-sky-600" : "bg-white border-gray-300 hover:border-sky-400"]
                  )}
                  title={tech.displayName || tech.name}
                >
                  <img
                    src={(isSelected && tech.selectedLogo) || tech.logo}
                    alt={`${tech.displayName || tech.name} logo`}
                    className={cn(
                      "w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 object-contain transition-all duration-300",
                      { "filter brightness-0 invert": isSelected && !tech.selectedLogo }
                    )}
                  />
                  <span
                    className={cn(
                      "text-xs font-medium mt-1 transition-colors duration-300",
                      {
                        "text-white": isSelected,
                        "text-gray-700": !isSelected,
                      }
                    )}
                  >
                    {tech.displayName || tech.name}
                  </span>
                </button>
                {burst.from === tech.name && <Sparkles key={burst.n} scale={1.6} />}
              </span>
            </BlurFade>
          );
        })}
      </div>
      {(technologies.length > limit || selectedTechnologies.length > 0) && (
        <BlurFade inView={true} className="flex justify-center gap-2 mb-2">
          {technologies.length > limit && (
            <button type="button" aria-expanded={showAll} onClick={toggleShowAll} className={cn(pillClass, "text-sky-700")}>
              {showAll ? 'Ver menos' : `Ver ${hidden} más`}
              <ChevronIcon className={cn("h-3.5 w-3.5", showAll ? "-rotate-90" : "rotate-90")} />
            </button>
          )}
          {selectedTechnologies.length > 0 && (
            <button type="button" onClick={clearAllFilters} className={cn(pillClass, "text-gray-600 hover:border-red-400 hover:bg-red-50 hover:text-red-600 focus-visible:ring-red-400")}>
              <CloseIcon className="h-3.5 w-3.5" />
              Quitar filtros
            </button>
          )}
        </BlurFade>
      )}
    </div>
  );
};

export default TechnologyFilter;
