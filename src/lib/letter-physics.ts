/**
 * Fisica 2D de las letras del titular.
 *
 * Es codigo puro: no toca el DOM ni React. El componente le pasa posiciones y
 * medidas, llama a `stepWorld` en cada frame y pinta el resultado. Asi la
 * fisica se puede probar sin navegador.
 *
 * Coordenadas: pixeles dentro de la arena, con el origen arriba a la izquierda
 * e Y hacia abajo. Cada letra es un circulo (centro y radio): basta para que
 * caigan, choquen y se apilen, y cuesta muy poco calcularlo.
 */

export type BodyMode =
  /** Encajada en un hueco, quieta. */
  | 'docked'
  /** Agarrada: sigue al puntero con un muelle y se balancea. */
  | 'held'
  /** Suelta: cae, rebota y choca con las demas. */
  | 'free'
  /** Volviendo a un hueco, atraida por un muelle. */
  | 'homing';

export interface Point {
  x: number;
  y: number;
}

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Giro en grados y velocidad de giro en grados por segundo. */
  angle: number;
  spin: number;
  r: number;
  mode: BodyMode;
  /** Hueco en el que esta encajada o hacia el que va. -1 si ninguno. */
  slot: number;
  /** Aplastamiento: positivo achata, negativo estira. Es un muelle propio. */
  squash: number;
  squashVelocity: number;
  onFloor: boolean;
  /** Si en el ultimo paso se apoyaba sobre otra letra. */
  supported: boolean;
  restTime: number;
  asleep: boolean;
  /**
   * Encajar sin el estiron: para las letras que solo se desplazan para hacer
   * sitio a otra, que no deben llamar la atencion.
   */
  quietDock: boolean;
}

export interface World {
  bodies: Body[];
  /** Centro de cada hueco del titular. */
  slots: Point[];
  width: number;
  height: number;
  /** Punto hacia el que tira la letra agarrada. */
  holdTarget: Point | null;
  /** Gravedad en px/s². Cero con "reducir movimiento". */
  gravity: number;
}

export const PHYSICS = {
  GRAVITY: 2600,
  /** Fraccion de velocidad que conserva al rebotar. */
  RESTITUTION: 0.38,
  /** Por debajo de esta velocidad vertical deja de rebotar contra el suelo. */
  BOUNCE_CUTOFF: 70,
  /** Frenado horizontal mientras toca el suelo, por segundo. */
  FLOOR_FRICTION: 7,
  AIR_DRAG: 0.12,

  HOLD_STIFFNESS: 900,
  HOLD_DAMPING: 0.72,
  /** Inclinacion maxima al llevarla colgando, en grados. */
  MAX_SWING: 32,
  SWING_PER_SPEED: 0.028,
  SWING_STIFFNESS: 240,
  SWING_DAMPING: 0.32,

  HOME_STIFFNESS: 240,
  HOME_DAMPING: 0.78,
  DOCK_DISTANCE: 0.8,
  DOCK_SPEED: 30,

  /** Muelle que pone de pie una letra que ha caido. */
  UPRIGHT_STIFFNESS: 110,
  UPRIGHT_DAMPING: 0.45,

  SQUASH_STIFFNESS: 420,
  SQUASH_DAMPING: 0.34,
  IMPACT_SQUASH: 0.0034,
  MAX_SQUASH_KICK: 7,
  /** Estiron al encajar en un hueco. */
  DOCK_POP: -4,

  SLEEP_SPEED: 25,
  SLEEP_TIME: 0.35,
  /** Un frame largo (pestana en segundo plano) no debe teletransportar nada. */
  MAX_STEP: 1 / 120,
} as const;

export const createBody = (x: number, y: number, r: number, slot: number): Body => ({
  x,
  y,
  vx: 0,
  vy: 0,
  angle: 0,
  spin: 0,
  r,
  mode: 'docked',
  slot,
  squash: 0,
  squashVelocity: 0,
  onFloor: false,
  supported: false,
  restTime: 0,
  asleep: false,
  quietDock: false,
});

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/**
 * Nueva velocidad de un muelle amortiguado, en un eje.
 * `damping` es la fraccion del amortiguamiento critico: 1 llega sin pasarse,
 * por debajo oscila.
 */
const spring = (
  position: number,
  velocity: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): number => {
  const friction = 2 * Math.sqrt(stiffness) * damping;
  return velocity + (stiffness * (target - position) - friction * velocity) * dt;
};

const stepSquash = (body: Body, dt: number): void => {
  body.squashVelocity = spring(
    body.squash,
    body.squashVelocity,
    0,
    PHYSICS.SQUASH_STIFFNESS,
    PHYSICS.SQUASH_DAMPING,
    dt
  );
  body.squash += body.squashVelocity * dt;
};

/** Mantiene la letra dentro de la arena. Devuelve si ha tocado el suelo. */
const keepInside = (body: Body, world: World, bounce: boolean): boolean => {
  const minX = body.r;
  const maxX = Math.max(minX, world.width - body.r);
  const minY = body.r;
  const maxY = Math.max(minY, world.height - body.r);
  const restitution = bounce ? PHYSICS.RESTITUTION : 0;

  if (body.x < minX) {
    body.x = minX;
    if (body.vx < 0) body.vx = -body.vx * restitution;
  } else if (body.x > maxX) {
    body.x = maxX;
    if (body.vx > 0) body.vx = -body.vx * restitution;
  }

  if (body.y < minY) {
    body.y = minY;
    if (body.vy < 0) body.vy = -body.vy * restitution;
  }

  if (body.y >= maxY) {
    body.y = maxY;
    if (body.vy > 0) {
      const impact = body.vy;
      body.vy = impact > PHYSICS.BOUNCE_CUTOFF ? -impact * restitution : 0;
      if (bounce && impact > 120) {
        body.squashVelocity += Math.min(impact * PHYSICS.IMPACT_SQUASH, PHYSICS.MAX_SQUASH_KICK);
        // Un golpe de lado tambien la hace girar un poco.
        body.spin += body.vx * 0.15;
      }
    }
    return true;
  }

  return false;
};

const stepHeld = (body: Body, world: World, dt: number): void => {
  const target = world.holdTarget;
  if (target) {
    body.vx = spring(body.x, body.vx, target.x, PHYSICS.HOLD_STIFFNESS, PHYSICS.HOLD_DAMPING, dt);
    body.vy = spring(body.y, body.vy, target.y, PHYSICS.HOLD_STIFFNESS, PHYSICS.HOLD_DAMPING, dt);
  }
  body.x += body.vx * dt;
  body.y += body.vy * dt;

  // Se inclina hacia donde va, con un muelle poco amortiguado: se balancea.
  const swing = clamp(body.vx * PHYSICS.SWING_PER_SPEED, -PHYSICS.MAX_SWING, PHYSICS.MAX_SWING);
  body.spin = spring(body.angle, body.spin, swing, PHYSICS.SWING_STIFFNESS, PHYSICS.SWING_DAMPING, dt);
  body.angle += body.spin * dt;

  body.onFloor = keepInside(body, world, false);
};

/** Devuelve true si la letra acaba de encajar. */
const stepHoming = (body: Body, world: World, dt: number): boolean => {
  const target = world.slots[body.slot];
  if (!target) {
    body.mode = 'free';
    return false;
  }

  body.vx = spring(body.x, body.vx, target.x, PHYSICS.HOME_STIFFNESS, PHYSICS.HOME_DAMPING, dt);
  body.vy = spring(body.y, body.vy, target.y, PHYSICS.HOME_STIFFNESS, PHYSICS.HOME_DAMPING, dt);
  body.x += body.vx * dt;
  body.y += body.vy * dt;

  body.spin = spring(body.angle, body.spin, 0, PHYSICS.HOME_STIFFNESS, PHYSICS.HOME_DAMPING, dt);
  body.angle += body.spin * dt;

  const distance = Math.hypot(target.x - body.x, target.y - body.y);
  const speed = Math.hypot(body.vx, body.vy);

  if (distance < PHYSICS.DOCK_DISTANCE && speed < PHYSICS.DOCK_SPEED) {
    dockBody(body, target);
    return true;
  }
  return false;
};

export const dockBody = (body: Body, target: Point): void => {
  body.mode = 'docked';
  body.x = target.x;
  body.y = target.y;
  body.vx = 0;
  body.vy = 0;
  body.angle = 0;
  body.spin = 0;
  body.asleep = false;
  body.restTime = 0;
  // El "pop" de encajar: un estiron que rebota y se asienta.
  if (!body.quietDock) body.squashVelocity += PHYSICS.DOCK_POP;
  body.quietDock = false;
};

const stepFree = (body: Body, world: World, dt: number): void => {
  body.vy += world.gravity * dt;

  const drag = Math.exp(-PHYSICS.AIR_DRAG * dt);
  body.vx *= drag;
  body.vy *= drag;

  body.x += body.vx * dt;
  body.y += body.vy * dt;
  body.angle += body.spin * dt;
  body.spin *= Math.exp(-0.8 * dt);

  body.onFloor = keepInside(body, world, true);
  const resting = body.onFloor || body.supported;
  body.supported = false;

  if (resting) {
    body.vx *= Math.exp(-PHYSICS.FLOOR_FRICTION * dt);
    // En el suelo se pone de pie, con un pequeno bamboleo.
    body.spin = spring(body.angle, body.spin, 0, PHYSICS.UPRIGHT_STIFFNESS, PHYSICS.UPRIGHT_DAMPING, dt);
  }
};

const inverseMass = (body: Body): number => {
  // Las encajadas son parte del titular y la agarrada la manda la mano: no ceden.
  if (body.mode === 'docked' || body.mode === 'held') return 0;
  return 1;
};

const collides = (a: Body, b: Body): boolean => {
  if (a.mode === 'homing' || b.mode === 'homing') return false;
  if (a.mode === 'docked' && b.mode === 'docked') return false;
  // La agarrada atraviesa el titular: si no, no se podria sacar ninguna letra.
  if ((a.mode === 'held' && b.mode === 'docked') || (a.mode === 'docked' && b.mode === 'held')) {
    return false;
  }
  if (a.asleep && b.asleep) return false;
  if (a.asleep && b.mode === 'docked') return false;
  if (b.asleep && a.mode === 'docked') return false;
  return true;
};

/** Velocidad de acercamiento, en px/s, a partir de la cual un contacto es un golpe. */
const IMPACT_SPEED = 60;

const resolveCollisions = (world: World): void => {
  const { bodies } = world;

  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      const a = bodies[i];
      const b = bodies[j];
      if (!collides(a, b)) continue;

      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let distance = Math.hypot(dx, dy);
      const overlap = a.r + b.r - distance;
      if (overlap <= 0) continue;

      const wa = inverseMass(a);
      const wb = inverseMass(b);
      const total = wa + wb;
      if (total === 0) continue;

      if (distance < 0.0001) {
        dx = 0;
        dy = -1;
        distance = 1;
      }
      const nx = dx / distance;
      const ny = dy / distance;

      // Separar lo justo para que dejen de solaparse.
      // Quien queda encima de otra esta apoyada: se frena y se pone de pie
      // igual que en el suelo, y asi puede dormirse sobre el titular.
      if (ny > 0.5) a.supported = true;
      else if (ny < -0.5) b.supported = true;

      a.x -= nx * overlap * (wa / total);
      a.y -= ny * overlap * (wa / total);
      b.x += nx * overlap * (wb / total);
      b.y += ny * overlap * (wb / total);

      // Si se acercan, rebotan.
      const approach = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (approach < 0) {
        const impulse = (-(1 + 0.2) * approach) / total;
        a.vx -= impulse * wa * nx;
        a.vy -= impulse * wa * ny;
        b.vx += impulse * wb * nx;
        b.vy += impulse * wb * ny;

        // Solo en un golpe de verdad: el roce lateral las hace girar y
        // despierta a la que dormia. En un simple apoyo no, o la letra no
        // dejaria nunca de bailar y no se dormiria.
        if (approach < -IMPACT_SPEED) {
          const tangent = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;
          a.spin -= tangent * 0.25 * wa;
          b.spin += tangent * 0.25 * wb;
          if (a.asleep) a.asleep = false;
          if (b.asleep) b.asleep = false;
        }
      }
    }
  }
};

const updateSleep = (body: Body, dt: number): void => {
  if (body.mode !== 'free' || body.asleep) return;

  const calm =
    Math.abs(body.vx) < PHYSICS.SLEEP_SPEED &&
    Math.abs(body.vy) < PHYSICS.SLEEP_SPEED &&
    // Puede dormirse algo inclinada: apoyada en una cuesta queda natural.
    Math.abs(body.spin) < 12;

  body.restTime = calm ? body.restTime + dt : 0;

  if (body.restTime >= PHYSICS.SLEEP_TIME) {
    body.asleep = true;
    body.vx = 0;
    body.vy = 0;
    body.spin = 0;
  }
};

const isSettled = (body: Body): boolean =>
  Math.abs(body.squash) < 0.002 && Math.abs(body.squashVelocity) < 0.02;

export interface StepResult {
  /** Si algo se sigue moviendo. Si es false, se puede parar el bucle. */
  awake: boolean;
  /** Letras que han encajado en este paso. */
  docked: number[];
}

/** Avanza la simulacion `dt` segundos, en subpasos estables. */
export const stepWorld = (world: World, dt: number): StepResult => {
  const docked: number[] = [];
  const total = Math.min(dt, 1 / 20);
  const steps = Math.max(1, Math.ceil(total / PHYSICS.MAX_STEP));
  const h = total / steps;

  for (let step = 0; step < steps; step += 1) {
    for (let i = 0; i < world.bodies.length; i += 1) {
      const body = world.bodies[i];

      if (body.mode === 'held') stepHeld(body, world, h);
      else if (body.mode === 'homing') {
        if (stepHoming(body, world, h)) docked.push(i);
      } else if (body.mode === 'free' && !body.asleep) stepFree(body, world, h);

      stepSquash(body, h);
    }

    resolveCollisions(world);

    for (let i = 0; i < world.bodies.length; i += 1) updateSleep(world.bodies[i], h);
  }

  const awake = world.bodies.some(
    (body) =>
      body.mode === 'held' ||
      body.mode === 'homing' ||
      (body.mode === 'free' && !body.asleep) ||
      !isSettled(body)
  );

  return { awake, docked };
};

/** Hueco libre mas cercano a un punto, o -1 si no hay ninguno a mano. */
export const nearestFreeSlot = (
  world: World,
  point: Point,
  occupants: number[],
  radius: number
): number => {
  let best = -1;
  let bestDistance = radius;

  for (let slot = 0; slot < world.slots.length; slot += 1) {
    if (occupants[slot] !== -1) continue;
    const distance = Math.hypot(world.slots[slot].x - point.x, world.slots[slot].y - point.y);
    if (distance < bestDistance) {
      best = slot;
      bestDistance = distance;
    }
  }

  return best;
};
