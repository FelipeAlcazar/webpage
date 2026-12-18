import { Body, World, createBody, nearestFreeSlot, stepWorld, PHYSICS } from './letter-physics';

const makeWorld = (bodies: Body[], slots = bodies.map((b) => ({ x: b.x, y: b.y }))): World => ({
  bodies,
  slots,
  width: 800,
  height: 600,
  holdTarget: null,
  gravity: PHYSICS.GRAVITY,
});

/** Avanza `seconds` a 60 fps y devuelve el ultimo resultado. */
const run = (world: World, seconds: number) => {
  let result = stepWorld(world, 1 / 60);
  for (let t = 1 / 60; t < seconds; t += 1 / 60) result = stepWorld(world, 1 / 60);
  return result;
};

describe('letter-physics', () => {
  it('deja quietas las letras encajadas', () => {
    const body = createBody(100, 100, 20, 0);
    const world = makeWorld([body]);

    const result = run(world, 1);

    expect(body.x).toBe(100);
    expect(body.y).toBe(100);
    expect(result.awake).toBe(false);
  });

  it('una letra suelta cae, se queda en el suelo y se duerme', () => {
    const body = createBody(400, 100, 20, -1);
    body.mode = 'free';
    body.vx = 300;
    const world = makeWorld([body], []);

    const result = run(world, 4);

    expect(body.y).toBeCloseTo(world.height - body.r, 5);
    expect(body.x).toBeLessThanOrEqual(world.width - body.r);
    expect(body.asleep).toBe(true);
    expect(result.awake).toBe(false);
  });

  it('no se escapa por las paredes aunque se lance fuerte', () => {
    const body = createBody(400, 300, 20, -1);
    body.mode = 'free';
    body.vx = -5000;
    body.vy = -5000;
    const world = makeWorld([body], []);

    for (let i = 0; i < 120; i += 1) {
      stepWorld(world, 1 / 60);
      expect(body.x).toBeGreaterThanOrEqual(body.r);
      expect(body.y).toBeGreaterThanOrEqual(body.r);
      expect(body.x).toBeLessThanOrEqual(world.width - body.r);
      expect(body.y).toBeLessThanOrEqual(world.height - body.r);
    }
  });

  it('una letra que vuelve encaja justo en su hueco y lo avisa', () => {
    const body = createBody(300, 400, 20, 0);
    body.mode = 'homing';
    const world = makeWorld([body], [{ x: 120, y: 80 }]);

    const docked: number[] = [];
    for (let t = 0; t < 3; t += 1 / 60) docked.push(...stepWorld(world, 1 / 60).docked);

    expect(body.mode).toBe('docked');
    expect(body.x).toBe(120);
    expect(body.y).toBe(80);
    expect(body.angle).toBe(0);
    expect(docked).toEqual([0]);
  });

  it('encaja sin estiron si solo se esta apartando para hacer sitio', () => {
    const body = createBody(150, 80, 20, 0);
    body.mode = 'homing';
    body.quietDock = true;
    const world = makeWorld([body], [{ x: 120, y: 80 }]);

    const result = run(world, 2);

    expect(body.mode).toBe('docked');
    expect(body.squash).toBe(0);
    expect(body.quietDock).toBe(false);
    expect(result.awake).toBe(false);
  });

  it('la letra agarrada sigue al puntero', () => {
    const body = createBody(100, 100, 20, -1);
    body.mode = 'held';
    const world = makeWorld([body], []);
    world.holdTarget = { x: 500, y: 250 };

    run(world, 1.5);

    expect(body.x).toBeCloseTo(500, 0);
    expect(body.y).toBeCloseTo(250, 0);
  });

  it('dos letras sueltas no se quedan una dentro de otra', () => {
    const a = createBody(400, 580, 20, -1);
    const b = createBody(405, 575, 20, -1);
    a.mode = 'free';
    b.mode = 'free';
    const world = makeWorld([a, b], []);

    run(world, 3);

    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(a.r + b.r - 0.5);
  });

  it('la letra agarrada atraviesa el titular sin empujarlo', () => {
    const docked = createBody(200, 200, 20, 0);
    const held = createBody(200, 200, 20, -1);
    held.mode = 'held';
    const world = makeWorld([docked, held], [{ x: 200, y: 200 }]);
    world.holdTarget = { x: 210, y: 200 };

    run(world, 0.5);

    expect(docked.x).toBe(200);
    expect(docked.y).toBe(200);
    expect(held.x).toBeCloseTo(210, 0);
  });

  it('una letra que cae encima del titular se pone de pie y se duerme', () => {
    // Si no se durmiera, el bucle de animacion no pararia nunca.
    const docked = createBody(200, 300, 20, 0);
    const falling = createBody(201, 150, 20, -1);
    falling.mode = 'free';
    falling.angle = 30;
    const world = makeWorld([docked, falling], [{ x: 200, y: 300 }]);

    const result = run(world, 6);

    expect(falling.asleep).toBe(true);
    expect(Math.abs(falling.angle)).toBeLessThan(5);
    expect(result.awake).toBe(false);
  });

  it('un frame muy largo no teletransporta las letras', () => {
    const body = createBody(400, 100, 20, -1);
    body.mode = 'free';
    const world = makeWorld([body], []);

    stepWorld(world, 5);

    // Como mucho avanza 1/20 s de caida.
    expect(body.y).toBeLessThan(110);
  });

  describe('nearestFreeSlot', () => {
    const world = makeWorld([], [
      { x: 0, y: 0 },
      { x: 50, y: 0 },
      { x: 100, y: 0 },
    ]);

    it('elige el hueco libre mas cercano', () => {
      expect(nearestFreeSlot(world, { x: 60, y: 5 }, [-1, -1, -1], 40)).toBe(1);
    });

    it('se salta los ocupados', () => {
      expect(nearestFreeSlot(world, { x: 60, y: 5 }, [-1, 4, -1], 60)).toBe(2);
    });

    it('no encaja si no hay ninguno a mano', () => {
      expect(nearestFreeSlot(world, { x: 60, y: 200 }, [-1, -1, -1], 40)).toBe(-1);
    });
  });
});
