# Sección de experiencia con logos — diseño

**Fecha:** 2026-12-17
**Tamaño:** cambio pequeño

## Intención

Tras actualizar el CV (nueva etapa en Accenture), la web se queda atrás: la
sección "sobre mí" no menciona dónde se ha trabajado y la timeline del final
no tiene Accenture. Se añade, justo debajo del párrafo de la bio, una fila de
tarjetas con los logos de las tres empresas, sus fechas y su duración en meses.

El objetivo real: **que un reclutador vea de un vistazo que ahora mismo trabaja
en Accenture**, sin leer nada.

## Objetivos

- Accenture visualmente dominante, con distintivo "Actualmente".
- Duración en meses calculada en vivo, nunca escrita a mano.
- Coherencia con el resto de la web (BlurFade, sky-600, tarjetas 3D).
- Añadir Accenture a la timeline.

## No objetivos / anti objetivos

- No duplicar la timeline que ya existe al final de la página.
- No esconder información detrás de hover (en móvil no hay hover).
- No añadir dependencias nuevas.
- **Anti objetivo:** que el móvil vaya a tirones. Si el 3D cuesta fluidez en
  móvil, el 3D sobra.

## Restricciones

- CRA + React 18 + TypeScript + Tailwind + framer-motion (lo que ya hay).
- Logos ya en `public/`: `Accenture.svg.webp`, `NTTData-logo.png`, `DIMAX-logo.png`.
- Despliegue por `gh-pages`, rutas vía `process.env.PUBLIC_URL`.

## Enfoques considerados

1. **Tarjetas en rejilla, una destacada** (elegido). Orden del CV
   (Accenture, NTT Data, DIMAX). Escritorio: tarjeta grande a la izquierda
   (3/5) y dos pequeñas apiladas a la derecha. Móvil: la grande a ancho
   completo y las dos pequeñas en dos columnas debajo. El mismo orden en
   ambos tamaños, así que Accenture siempre va primero.
2. **Timeline horizontal con barra de progreso.** Descartado: duplica la
   timeline vertical que ya existe al final de la página.
3. **Carrusel de logos.** Descartado: escondería justo lo que hay que destacar.

## Decisiones

- **Duración:** meses naturales inclusive, `(y2-y1)*12 + (m2-m1) + 1`. Es la
  convención que usa el propio CV (Abr–Jun 2021 = 3 meses, Feb–Jul 2025 = 6)
  y la de LinkedIn. Efecto secundario útil: el día del mes es irrelevante, así
  que no hace falta saber el día exacto de inicio en Accenture.
- **Fechas** se parsean a hora local, no UTC, para que no se desplacen de mes.
- **3D y rendimiento:**
  - La inclinación solo se activa si `(hover: hover) and (pointer: fine)` y
    no está activo `prefers-reduced-motion`. En móvil no se registra ningún
    listener de movimiento.
  - El `transform` se escribe directo en el nodo dentro de `requestAnimationFrame`,
    sin estado de React: cero re-renders por frame.
  - El `DOMRect` se cachea al entrar el ratón, no se lee en cada frame.
  - `will-change: transform` solo mientras el ratón está encima.
- **Sin contenido oculto tras hover:** el puesto se ve siempre, en todas las
  tarjetas. El hover solo añade adorno (inclinación, brillo, logo que flota).

## Queda al criterio de quien implementa

Clases exactas de Tailwind, tamaños de tipografía y el ángulo máximo de
inclinación.
