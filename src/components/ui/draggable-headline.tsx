"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';
import {
  Body,
  World,
  createBody,
  dockBody,
  nearestFreeSlot,
  stepWorld,
  PHYSICS,
} from '../../lib/letter-physics';

/** Movimiento, en px, por debajo del cual un arrastre cuenta como clic. */
const CLICK_THRESHOLD = 4;
/** Distancia a un hueco libre, en tamanos de letra, a la que una letra encaja. */
const SNAP_RADIUS = 0.55;
/** Velocidad maxima de lanzamiento, en px/s. */
const MAX_THROW = 3200;
/**
 * Distancia a su propio hueco, en tamanos de letra, a la que una letra lanzada
 * se recoloca sola al pasar.
 */
const AUTO_DOCK_RADIUS = 0.7;
/** Hueco vacio: la letra en gris, como un hueco por rellenar. */
const GHOST_COLOR = 'rgba(148, 163, 184, 0.26)';
/** Hueco en el que encajaria la letra que se lleva, si se soltara ahora. */
const GHOST_TARGET_COLOR = 'rgba(2, 132, 199, 0.34)';
/** Pulso que sale del hueco de la letra que se lleva. */
const PULSE_COLOR = 'rgba(2, 132, 199, 0.41)';
/*
 * Sitio para lo que la cursiva saca fuera de la caja. Safari recorta a la caja
 * todo lo que pinta en una capa aparte: una letra que se mueve, se desvanece
 * o emite pulsos.
 */

/** Entrada: tiempo entre letra y letra, en segundos. */
const LETTER_STAGGER = 0.045;
/** Entrada: hueco extra entre palabras del mismo trozo, que salen casi juntas. */
const WORD_GAP = 0.06;
/** Entrada: pausa antes de cada trozo nuevo. */
const SEGMENT_PAUSE = 0.3;
/**
 * Entrada de golpe: momento, desde que empieza, en que la palabra toca su
 * sitio. Va a juego con el 55% de `headline-impact` (0.6 s) en
 * tailwind.config.js.
 */
const IMPACT_HIT = 0.33;
/** Onda del golpe: lo que tarda en llegar de una letra a la siguiente, en s. */
const RIPPLE_STEP = 0.02;
/** Onda del golpe: salto de la letra pegada al golpe y de la mas lejana, en em. */
const RIPPLE_MAX_HOP = 0.14;
const RIPPLE_MIN_HOP = 0.035;
/** Entrada de golpe: cada palabra del trozo cae un instante despues de la anterior. */
const IMPACT_WORD_STAGGER = 0.18;

export interface HeadlineSegment {
  text: string;
  /** Clases del texto: color, cursiva, peso. */
  className?: string;
  /**
   * Como entra el trozo: letra a letra (por defecto) o de golpe, todo a la vez
   * y con un pequeno impacto que sacude el titular.
   */
  entrance?: 'letters' | 'impact';
}

interface Letter {
  char: string;
  className?: string;
  /** Indice global: ordena la entrada y numera el hueco. */
  index: number;
  /** Retraso de su animacion de entrada, en segundos. */
  delay: number;
  /** Si entra de golpe con su palabra en vez de por su cuenta. */
  impact: boolean;
}

interface WordGroup {
  letters: Letter[];
  /** Si detras va un espacio que puede partir la linea. */
  space: boolean;
}

interface Impact {
  at: number;
  start: number;
}

interface Layout {
  groups: WordGroup[];
  /** Cada golpe: cuando toca y en que letra empieza la palabra que cae. */
  impacts: Impact[];
}

/**
 * Parte los trozos en palabras y cada palabra en letras numeradas.
 *
 * Tambien marca el ritmo de la entrada: las letras salen una tras otra, con
 * un pequeno hueco entre palabras del mismo trozo y una pausa antes de cada
 * trozo nuevo. Un trozo de entrada `impact` cae palabra a palabra, cada una
 * entera y casi a la vez que la anterior. Cada una, al caer, hace saltar en
 * onda a las letras que ya estaban.
 */
const toWordGroups = (segments: HeadlineSegment[]): Layout => {
  const groups: WordGroup[] = [];
  let current: Letter[] = [];
  let index = 0;
  let time = 0;
  let gap = 0;
  const impacts: Impact[] = [];

  const flush = (space: boolean): void => {
    if (current.length > 0) {
      groups.push({ letters: current, space });
      current = [];
    } else if (space && groups.length > 0) {
      groups[groups.length - 1].space = true;
    }
  };

  segments.forEach(({ text, className, entrance }) => {
    if (index > 0) gap = SEGMENT_PAUSE;
    const impact = entrance === 'impact';
    let impactStart: number | null = null;
    let impactWord = -1;
    // split('') y no for...of: el objetivo de compilacion es ES5. Vale para
    // letras acentuadas, que son todas de un solo code unit.
    text.split('').forEach((char) => {
      if (char === ' ') {
        flush(true);
        gap = Math.max(gap, WORD_GAP);
        return;
      }
      time += gap;
      gap = 0;
      if (impact) {
        // Todo el trozo a la vez: no avanza el reloj letra a letra.
        if (impactStart === null) impactStart = time;
        const delay = impactStart + (impactWord + (current.length === 0 ? 1 : 0)) * IMPACT_WORD_STAGGER;
        if (current.length === 0) {
          impactWord += 1;
          impacts.push({ at: delay + IMPACT_HIT, start: index });
        }
        current.push({ char, className, index, delay, impact: true });
      } else {
        current.push({ char, className, index, delay: time, impact: false });
        time += LETTER_STAGGER;
      }
      index += 1;
    });

    if (impactStart !== null) {
      time = impactStart + Math.max(0, impactWord) * IMPACT_WORD_STAGGER + IMPACT_HIT;
    }
  });

  flush(false);
  return { groups, impacts };
};

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Drag {
  index: number;
  pointerId: number;
  startX: number;
  startY: number;
  /** Donde se agarro la letra, respecto a su centro. */
  grabX: number;
  grabY: number;
  moved: number;
  /** Si ya paso el umbral y su hueco quedo libre. */
  lifted: boolean;
}

interface Arena {
  left: number;
  top: number;
  scrollX: number;
  scrollY: number;
}

interface DraggableHeadlineProps {
  segments: HeadlineSegment[];
  className?: string;
  /** Texto corrido para lectores de pantalla. */
  label: string;
  /**
   * Zona por la que se pueden mover las letras: sus bordes son las paredes y
   * el suelo. Sin ella, se usa el propio titular.
   */
  arenaRef?: React.RefObject<HTMLElement>;
}

/**
 * Titular cuyas letras se pueden coger, lanzar y volver a colocar.
 *
 * Como esta montado:
 *
 *  - Cada letra tiene varias capas. La de fuera es el hueco, que es la que se
 *    mide. Dentro van las animaciones de entrada y, en el centro, la letra que
 *    mueve la fisica, que nunca lleva animaciones CSS: le pisarian el transform.
 *  - Un hueco ocupado por otra letra toma el ancho de esa letra, para que no
 *    se monte sobre las vecinas. Las que se desplazan por ello se deslizan a
 *    su nuevo sitio en vez de saltar.
 *  - La fisica vive en `letter-physics`, que no sabe nada del DOM. Aqui solo
 *    se mide, se le pasan los punteros y se pinta su resultado.
 *  - Mientras una letra esta fuera, su hueco queda en gris. Mientras se la
 *    lleva, ese hueco emite pulsos. Cualquier letra puede encajar en cualquier
 *    hueco libre, y una letra lanzada que pasa cerca del suyo encaja sola.
 *  - Un clic devuelve la letra a su sitio; si alguien lo ocupa, sale volando.
 *
 * Rendimiento: un solo bucle de `requestAnimationFrame`, que solo corre
 * mientras algo se mueve. Cada frame escribe `transform` directamente en los
 * nodos, sin estado de React; el estado solo cambia cuando un hueco se vacia o
 * se llena. No se mide el DOM por frame: solo al empezar y al cambiar el
 * tamano.
 */
const DraggableHeadline: React.FC<DraggableHeadlineProps> = ({
  segments,
  className,
  label,
  arenaRef,
}) => {
  const { groups, impacts } = toWordGroups(segments);
  const letters = groups.reduce<Letter[]>((all, group) => all.concat(group.letters), []);
  const count = letters.length;

  /** Huecos sin letra: los que ensenan la silueta. */
  const [vacant, setVacant] = useState<boolean[]>(() => new Array(count).fill(false));
  /** Letra que se lleva fuera de su sitio: su hueco parpadea mientras tanto. */
  const [dragging, setDragging] = useState<number | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const ghostRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const worldRef = useRef<World | null>(null);
  /** Donde se pinta cada letra sin desplazar: el centro de su caja. */
  const homesRef = useRef<{ x: number; y: number }[]>([]);
  /** Ancho propio de cada letra: el que toma un hueco cuando la acoge. */
  const widthsRef = useRef<number[]>([]);
  /** Algun hueco ha cambiado de ocupante y hay que ajustar anchos. */
  const layoutDirtyRef = useRef(false);
  /** Que letra ocupa (o tiene reservado) cada hueco. -1 si esta libre. */
  const occupantsRef = useRef<number[]>([]);
  const fontSizeRef = useRef(48);
  const arenaBoxRef = useRef<Arena>({ left: 0, top: 0, scrollX: 0, scrollY: 0 });
  const dragRef = useRef<Drag | null>(null);
  const frameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const paintedRef = useRef<string[]>([]);
  const targetSlotRef = useRef(-1);
  const reducedRef = useRef(false);

  const setSlotVacant = useCallback((slot: number, value: boolean): void => {
    setVacant((current) => {
      if (current[slot] === value) return current;
      const next = current.slice();
      next[slot] = value;
      return next;
    });
  }, []);

  /** Mide la arena y los huecos. Es lo unico que lee el layout. */
  const measure = useCallback((): void => {
    const arenaNode = arenaRef?.current ?? rootRef.current;
    if (!arenaNode) return;

    const arena = arenaNode.getBoundingClientRect();
    arenaBoxRef.current = {
      left: arena.left,
      top: arena.top,
      scrollX: window.scrollX,
      scrollY: window.scrollY,
    };

    const fontSize = parseFloat(window.getComputedStyle(rootRef.current ?? arenaNode).fontSize) || 48;
    fontSizeRef.current = fontSize;

    const slotRects = slotRefs.current.map((node) => node?.getBoundingClientRect() ?? null);
    // Donde encaja una letra: el centro del hueco.
    const slots = slotRects.map((rect) =>
      rect
        ? { x: rect.left - arena.left + rect.width / 2, y: rect.top - arena.top + rect.height / 2 }
        : { x: 0, y: 0 }
    );
    // Donde esta cada letra sin desplazar. Coincide con su hueco salvo cuando
    // otra letra lo ocupa y le ha cambiado el ancho. offset* no ven los
    // transform, asi que vale aunque la letra este volando.
    const homes = letterRefs.current.map((node, i) => {
      const rect = slotRects[i];
      if (!node || !rect) return slots[i];
      return {
        x: rect.left - arena.left + node.offsetLeft + node.offsetWidth / 2,
        y: rect.top - arena.top + node.offsetTop + node.offsetHeight / 2,
      };
    });
    widthsRef.current = letterRefs.current.map((node) => node?.offsetWidth ?? 0);
    const radii = widthsRef.current.map((width) =>
      Math.max(fontSize * 0.2, Math.min(fontSize * 0.36, (width || fontSize * 0.5) * 0.5))
    );
    homesRef.current = homes;

    const world = worldRef.current;
    if (!world) {
      worldRef.current = {
        bodies: slots.map((slot, i) => createBody(slot.x, slot.y, radii[i], i)),
        slots,
        width: arena.width,
        height: arena.height,
        holdTarget: null,
        gravity: reducedRef.current ? 0 : PHYSICS.GRAVITY,
      };
      occupantsRef.current = slots.map((_, i) => i);
      return;
    }

    world.slots = slots;
    world.width = arena.width;
    world.height = arena.height;
    world.bodies.forEach((body, i) => {
      body.r = radii[i];
      if (body.mode === 'docked' && slots[body.slot]) {
        body.x = slots[body.slot].x;
        body.y = slots[body.slot].y;
      } else {
        // Puede que la arena haya encogido: que vuelvan a caer dentro.
        body.asleep = false;
      }
    });
  }, [arenaRef]);

  /** Escribe la posicion de cada letra. Solo toca los nodos que cambian. */
  const paint = useCallback((): void => {
    const world = worldRef.current;
    if (!world) return;

    world.bodies.forEach((body, i) => {
      const node = letterRefs.current[i];
      const home = homesRef.current[i];
      if (!node || !home) return;

      const dx = body.x - home.x;
      const dy = body.y - home.y;
      const squash = reducedRef.current ? 0 : Math.max(-0.35, Math.min(0.35, body.squash));
      // Un poco de estiron en caida libre, segun la velocidad vertical.
      const stretch =
        body.mode === 'free' && !body.onFloor && !reducedRef.current
          ? Math.min(Math.abs(body.vy) / 4000, 0.12)
          : 0;
      const sx = (1 + squash * 0.6) / (1 + stretch);
      const sy = (1 - squash) * (1 + stretch);

      const atRest =
        Math.abs(dx) < 0.05 &&
        Math.abs(dy) < 0.05 &&
        Math.abs(body.angle) < 0.05 &&
        Math.abs(sx - 1) < 0.002 &&
        Math.abs(sy - 1) < 0.002;

      const transform = atRest
        ? ''
        : `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotate(${body.angle.toFixed(
            1
          )}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

      if (paintedRef.current[i] === transform) return;
      paintedRef.current[i] = transform;

      node.style.transform = transform;
      node.style.willChange = atRest ? '' : 'transform';
      // La que se lleva va por encima de todo; las sueltas, por encima del titular.
      node.style.zIndex = body.mode === 'held' ? '30' : atRest ? '' : '10';
    });
  }, []);

  /** Resalta la silueta en la que encajaria la letra si se soltara ahora. */
  const highlightTarget = useCallback((slot: number): void => {
    if (targetSlotRef.current === slot) return;

    const previous = ghostRefs.current[targetSlotRef.current];
    if (previous) {
      previous.style.transform = '';
      previous.style.color = GHOST_COLOR;
    }

    targetSlotRef.current = slot;
    const ghost = ghostRefs.current[slot];
    if (ghost) {
      ghost.style.transform = 'scale(1.12)';
      ghost.style.color = GHOST_TARGET_COLOR;
    }
  }, []);

  const snapCandidate = useCallback((body: Body): number => {
    const world = worldRef.current;
    if (!world) return -1;
    return nearestFreeSlot(
      world,
      { x: body.x, y: body.y },
      occupantsRef.current,
      fontSizeRef.current * SNAP_RADIUS
    );
  }, []);

  /**
   * Da a cada hueco el ancho de la letra que lo ocupa, para que no se monte
   * sobre las vecinas. Las letras encajadas que se desplazan por ello no
   * saltan: vuelven a su sitio nuevo con el muelle, desde donde estaban.
   */
  const relayout = useCallback((): void => {
    layoutDirtyRef.current = false;
    const world = worldRef.current;
    if (!world) return;

    let changed = false;
    slotRefs.current.forEach((node, slot) => {
      if (!node) return;
      const occupant = occupantsRef.current[slot];
      const width =
        occupant >= 0 && occupant !== slot && widthsRef.current[occupant]
          ? `${widthsRef.current[occupant]}px`
          : '';
      if (node.style.width !== width) {
        node.style.width = width;
        changed = true;
      }
    });
    if (!changed) return;

    const before = world.bodies.map((body) => ({ x: body.x, y: body.y }));
    measure();
    paintedRef.current = [];
    if (reducedRef.current) return;

    world.bodies.forEach((body, i) => {
      if (body.mode !== 'docked') return;
      if (Math.hypot(body.x - before[i].x, body.y - before[i].y) < 0.5) return;
      body.x = before[i].x;
      body.y = before[i].y;
      body.mode = 'homing';
      body.quietDock = true;
    });
  }, [measure]);

  /** Saca a la letra del hueco que ocupa o tiene reservado. */
  const leaveSlot = useCallback(
    (index: number): void => {
      const world = worldRef.current;
      const body = world?.bodies[index];
      if (!world || !body || body.slot < 0) return;
      // Las que dormian encima de esta letra tienen que poder caer.
      world.bodies.forEach((other) => {
        other.asleep = false;
      });
      if (occupantsRef.current[body.slot] === index) {
        occupantsRef.current[body.slot] = -1;
        setSlotVacant(body.slot, true);
        layoutDirtyRef.current = true;
      }
      body.slot = -1;
    },
    [setSlotVacant]
  );

  /** Manda una letra a un hueco. En modo sin movimiento, encaja al instante. */
  const sendTo = useCallback(
    (index: number, slot: number): void => {
      const world = worldRef.current;
      if (!world) return;
      const body = world.bodies[index];

      // Si el hueco estaba ocupado por otra, esa sale despedida.
      const occupant = occupantsRef.current[slot];
      if (occupant >= 0 && occupant !== index) {
        const evicted = world.bodies[occupant];
        evicted.slot = -1;
        evicted.mode = 'free';
        evicted.asleep = false;
        if (!reducedRef.current) {
          evicted.vy = -700 - Math.random() * 300;
          evicted.vx = (Math.random() - 0.5) * 700;
          evicted.spin = (Math.random() - 0.5) * 720;
        }
        setSlotVacant(slot, true);
      }

      occupantsRef.current[slot] = index;
      body.slot = slot;
      body.asleep = false;
      layoutDirtyRef.current = true;

      if (reducedRef.current) {
        dockBody(body, world.slots[slot]);
        setSlotVacant(slot, false);
      } else {
        body.mode = 'homing';
      }
    },
    [setSlotVacant]
  );

  const tick = useCallback(
    (time: number): void => {
      frameRef.current = null;
      const world = worldRef.current;
      if (!world) return;

      const last = lastTimeRef.current ?? time - 16;
      lastTimeRef.current = time;
      const dt = Math.max(0, (time - last) / 1000);

      if (layoutDirtyRef.current) relayout();

      const { awake, docked } = stepWorld(world, dt);

      docked.forEach((i) => {
        const slot = world.bodies[i].slot;
        if (slot >= 0) setSlotVacant(slot, false);
      });

      // Una letra lanzada que pasa cerca de su propio sitio, si esta libre,
      // encaja sola. Solo en el suyo: en los demas hay que dejarla a mano.
      const catchRadius = fontSizeRef.current * AUTO_DOCK_RADIUS;
      world.bodies.forEach((body, i) => {
        if (body.mode !== 'free' || occupantsRef.current[i] !== -1) return;
        const home = world.slots[i];
        if (home && Math.hypot(body.x - home.x, body.y - home.y) < catchRadius) sendTo(i, i);
      });

      const drag = dragRef.current;
      if (drag && drag.lifted) highlightTarget(snapCandidate(world.bodies[drag.index]));

      paint();

      if (awake || drag || world.bodies.some((body) => body.mode === 'homing')) {
        frameRef.current = window.requestAnimationFrame(tick);
      } else {
        lastTimeRef.current = null;
      }
    },
    [highlightTarget, paint, relayout, sendTo, setSlotVacant, snapCandidate]
  );

  const wake = useCallback((): void => {
    if (frameRef.current === null) {
      lastTimeRef.current = null;
      frameRef.current = window.requestAnimationFrame(tick);
    }
  }, [tick]);

  /** Punto del puntero en coordenadas de la arena. */
  const toArena = (clientX: number, clientY: number): { x: number; y: number } => {
    const box = arenaBoxRef.current;
    return {
      x: clientX - box.left + (window.scrollX - box.scrollX),
      y: clientY - box.top + (window.scrollY - box.scrollY),
    };
  };

  const onPointerDown = (event: React.PointerEvent<HTMLSpanElement>, index: number): void => {
    if (dragRef.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    reducedRef.current = prefersReducedMotion();
    measure();
    const world = worldRef.current;
    if (!world) return;
    world.gravity = reducedRef.current ? 0 : PHYSICS.GRAVITY;

    event.currentTarget.setPointerCapture?.(event.pointerId);

    const body = world.bodies[index];
    const point = toArena(event.clientX, event.clientY);

    // Si iba volando hacia un hueco, deja de tenerlo reservado.
    if (body.mode === 'homing') leaveSlot(index);

    body.mode = 'held';
    body.asleep = false;
    world.holdTarget = { x: body.x, y: body.y };

    dragRef.current = {
      index,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      grabX: point.x - body.x,
      grabY: point.y - body.y,
      moved: 0,
      lifted: body.slot < 0,
    };
    if (body.slot < 0) setDragging(index);

    wake();
  };

  const onPointerMove = (event: React.PointerEvent<HTMLSpanElement>): void => {
    const drag = dragRef.current;
    const world = worldRef.current;
    if (!drag || !world || event.pointerId !== drag.pointerId) return;

    drag.moved = Math.max(
      drag.moved,
      Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY)
    );

    if (!drag.lifted && drag.moved >= CLICK_THRESHOLD) {
      drag.lifted = true;
      leaveSlot(drag.index);
      setDragging(drag.index);
    }

    const point = toArena(event.clientX, event.clientY);
    world.holdTarget = { x: point.x - drag.grabX, y: point.y - drag.grabY };

    if (reducedRef.current) {
      // Sin muelles: la letra va pegada al puntero.
      const body = world.bodies[drag.index];
      body.x = world.holdTarget.x;
      body.y = world.holdTarget.y;
      body.vx = 0;
      body.vy = 0;
    }

    wake();
  };

  const onPointerUp = (event: React.PointerEvent<HTMLSpanElement>): void => {
    const drag = dragRef.current;
    const world = worldRef.current;
    if (!drag || !world || event.pointerId !== drag.pointerId) return;

    dragRef.current = null;
    world.holdTarget = null;
    highlightTarget(-1);
    setDragging(null);

    const body = world.bodies[drag.index];
    const isClick = drag.moved < CLICK_THRESHOLD;

    if (isClick && body.slot >= 0) {
      // Clic en una letra que esta en su sitio: un pequeno salto y nada mas.
      dockBody(body, world.slots[body.slot]);
      if (!reducedRef.current) body.squashVelocity -= 5;
    } else if (isClick) {
      // Clic en una letra suelta: vuelve a casa.
      sendTo(drag.index, drag.index);
    } else {
      const slot = snapCandidate(body);
      if (slot >= 0) {
        sendTo(drag.index, slot);
      } else {
        body.mode = 'free';
        if (reducedRef.current) {
          body.vx = 0;
          body.vy = 0;
          body.spin = 0;
        } else {
          const speed = Math.hypot(body.vx, body.vy);
          if (speed > MAX_THROW) {
            body.vx *= MAX_THROW / speed;
            body.vy *= MAX_THROW / speed;
          }
          body.spin += body.vx * 0.2;
        }
      }
    }

    wake();
  };

  // Si cambia el tamano (giro del movil, ventana, fuentes que cargan), los
  // huecos se mueven: se vuelven a medir, solo si alguien ya jugo.
  useEffect(() => {
    const onResize = (): void => {
      if (!worldRef.current) return;
      measure();
      paintedRef.current = [];
      wake();
    };

    window.addEventListener('resize', onResize);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && rootRef.current) {
      observer = new ResizeObserver(onResize);
      observer.observe(rootRef.current);
    }

    return () => {
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [measure, wake]);

  useEffect(
    () => () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    },
    []
  );

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <span className="sr-only">{label}</span>

      <p aria-hidden="true" className="select-none">
        {groups.map((group, groupIndex) => (
          <React.Fragment key={groupIndex}>
            {/* Una palabra que entra de golpe se anima entera, no letra a letra. */}
            <span
              className={cn(
                'inline-block whitespace-nowrap',
                group.letters[0].impact && 'animate-headline-impact motion-reduce:animate-none'
              )}
              style={
                group.letters[0].impact
                  ? { animationDelay: `${group.letters[0].delay.toFixed(3)}s` }
                  : undefined
              }
            >
              {group.letters.map((letter) => {
                // Cada golpe posterior a la letra la hace saltar: antes la que
                // esta mas cerca de la palabra que cae, y mas alto.
                const hops = impacts
                  .filter((impact) => letter.index < impact.start)
                  .map((impact) => {
                    const distance = impact.start - letter.index - 1;
                    return {
                      delay: impact.at + distance * RIPPLE_STEP,
                      height: Math.max(RIPPLE_MIN_HOP, RIPPLE_MAX_HOP - distance * 0.008),
                    };
                  });

                return (
                <span
                  key={letter.index}
                  ref={(node) => {
                    slotRefs.current[letter.index] = node;
                  }}
                  data-slot={letter.index}
                  className="relative inline-block"
                >
                  {/* Hueco vacio, en gris. Mientras se lleva su letra, emite pulsos:
                      un eco de la letra que crece y se desvanece, como un
                      marcador de "dejalo aqui" de videojuego. */}
                  {vacant[letter.index] && (
                    <span
                      ref={(node) => {
                        ghostRefs.current[letter.index] = node;
                      }}
                      data-ghost=""
                      className={cn(
                        letter.className,
                        'pointer-events-none absolute inset-y-0 -inset-x-[0.3em] px-[0.3em] transition-[transform,color] duration-150'
                      )}
                      style={{ color: GHOST_COLOR }}
                    >
                      {letter.char}
                      {dragging === letter.index && (
                        <span
                          data-pulse=""
                          className="absolute inset-0 px-[0.3em] animate-slot-pulse motion-reduce:hidden"
                          style={{ color: PULSE_COLOR }}
                        >
                          {letter.char}
                        </span>
                      )}
                    </span>
                  )}

                  {/* La entrada va en su propia capa para no pisar el transform
                      de la fisica: una animacion CSS manda sobre el estilo en linea. */}
                  <span
                    className={cn(
                      'inline-block',
                      !letter.impact && 'animate-letter-in motion-reduce:animate-none'
                    )}
                    style={letter.impact ? undefined : { animationDelay: `${letter.delay.toFixed(3)}s` }}
                  >
                    {hops.reduceRight<React.ReactNode>(
                      (child, hop) => (
                        <span
                          data-hop=""
                          className="inline-block animate-letter-hop motion-reduce:animate-none"
                          style={
                            {
                              animationDelay: `${hop.delay.toFixed(3)}s`,
                              '--hop': `${hop.height.toFixed(3)}em`,
                            } as React.CSSProperties
                          }
                        >
                          {child}
                        </span>
                      ),
                    <span
                      ref={(node) => {
                        letterRefs.current[letter.index] = node;
                      }}
                      data-letter=""
                      onPointerDown={(event) => onPointerDown(event, letter.index)}
                      onPointerMove={onPointerMove}
                      onPointerUp={onPointerUp}
                      onPointerCancel={onPointerUp}
                      onDragStart={(event) => event.preventDefault()}
                      style={{ touchAction: 'none' }}
                      className={cn(
                        'relative inline-block cursor-grab active:cursor-grabbing',
                        letter.className
                      )}
                    >
                      {/* El margen va en una capa de dentro para que la letra ni se
                          ensanche ni cambie lo que se puede tocar de ella. */}
                      <span className="pointer-events-none -mx-[0.3em] inline-block px-[0.3em]">
                        {letter.char}
                      </span>
                    </span>
                    )}
                  </span>
                </span>
                );
              })}
            </span>
            {group.space && ' '}
          </React.Fragment>
        ))}
      </p>
    </div>
  );
};

export default DraggableHeadline;
