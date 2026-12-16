// Dibujo de los 21 patrones. Cada patrón lee sus parámetros propios (PATTERN_EXTRAS).
// Todo el azar usa semilla, así la vista previa, el PNG y el SVG coinciden siempre.
import type { PatternId } from './patterns';
import { CustomGrid, gridGeometry } from './customGrid';

export interface ParamDef {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  def: number;
  unit?: string; // '%', 'º', 'px'
  labels?: string[]; // etiquetas para valores discretos (0, 1, 2…)
}

const D = (key: string, label: string, min: number, max: number, step: number, def: number, unit = '', labels?: string[]): ParamDef =>
  ({ key, label, min, max, step, def, unit, labels });
const CX = D('cx', 'Centro X', -50, 50, 1, 0, '%');
const CY = D('cy', 'Centro Y', -50, 50, 1, 0, '%');
const YN = ['No', 'Sí'];

export const PATTERN_EXTRAS: Record<PatternId, ParamDef[]> = {
  customGrid: [D('gap', 'Espacio entre casillas', 0, 40, 1, 0, '%')],
  customMotif: [D('size', 'Tamaño del motivo', 20, 300, 1, 90, 'px'), D('gap', 'Espacio', 0, 150, 1, 20, '%'), D('layout', 'Disposición', 0, 3, 1, 1, '', ['Cuadrícula', 'Ladrillo', 'Caída', 'Espejo']), D('turn', 'Giro', 0, 360, 5, 0, 'º'), D('alt', 'Giro alterno', 0, 180, 5, 0, 'º'), D('tint', 'Recolorear', 0, 1, 1, 0, '', YN)],
  concentricCircles: [D('rings', 'Anillos', 5, 120, 1, 42), D('curve', 'Compresión', -40, 100, 1, 0, '%'), CX, CY],
  concentricNoiseRings: [D('rings', 'Anillos', 5, 80, 1, 30), D('noise', 'Ruido', 0, 100, 1, 30, '%'), D('seg', 'Suavidad', 12, 180, 1, 60), CX, CY],
  quarterArcTruchet: [D('tile', 'Tamaño de baldosa', 20, 160, 1, 55, 'px'), D('mix', 'Mezcla de arcos', 0, 100, 1, 50, '%')],
  diagonalLines: [D('spacing', 'Separación', 6, 80, 1, 35, 'px'), D('angle', 'Ángulo', 0, 180, 1, 135, 'º'), D('alt', 'Grosor alterno', 0, 100, 1, 0, '%')],
  verticalStripes: [D('sw', 'Ancho de raya', 2, 60, 1, 18, 'px'), D('gap', 'Ancho de hueco', 2, 50, 1, 13, 'px'), D('angle', 'Ángulo', 0, 180, 1, 0, 'º')],
  chevronPattern: [D('size', 'Tamaño', 15, 120, 1, 40, 'px'), D('height', 'Altura del vértice', 20, 120, 1, 60, '%')],
  artDeco: [D('rays', 'Rayos', 4, 60, 1, 20), D('arcs', 'Arcos', 2, 30, 1, 8), D('fanY', 'Posición del abanico', 20, 100, 1, 80, '%')],
  wavyLines: [D('lines', 'Líneas', 3, 40, 1, 8), D('amp', 'Amplitud', 5, 120, 1, 30, 'px'), D('freq', 'Frecuencia', 5, 80, 1, 25), D('phase', 'Desfase', 0, 300, 5, 80, '%')],
  flowLines: [D('lines', 'Líneas', 10, 120, 1, 28), D('amp', 'Amplitud', 5, 150, 1, 40, 'px'), D('freq', 'Frecuencia', 5, 60, 1, 20), D('shift', 'Desfase', 0, 100, 1, 100, '%')],
  waveField: [D('grid', 'Tamaño de cuadrícula', 12, 100, 1, 40, 'px'), D('len', 'Longitud del trazo', 10, 120, 1, 40, '%'), D('var', 'Variación de ángulo', 0, 100, 1, 100, '%')],
  joyDivision: [D('lines', 'Líneas', 10, 80, 1, 30), D('peak', 'Altura de picos', 5, 60, 1, 18, '%'), D('jitter', 'Irregularidad', 0, 100, 1, 100, '%'), D('soft', 'Suavidad', 0, 100, 1, 50, '%')],
  dotGrid: [D('spacing', 'Separación', 8, 100, 1, 30, 'px'), D('radius', 'Radio', 1, 30, 1, 5, 'px'), D('shape', 'Forma', 0, 2, 1, 0, '', ['Círculo', 'Cuadrado', 'Rombo'])],
  halftoneDots: [D('grid', 'Tamaño de cuadrícula', 8, 80, 1, 28, 'px'), D('dot', 'Tamaño máx. de punto', 10, 80, 1, 40, '%'), D('falloff', 'Contraste', 0, 150, 1, 100, '%'), D('noise', 'Ruido', 0, 100, 1, 30, '%'), D('pinReach', 'Alcance de pines', 10, 150, 1, 45, '%'), CX, CY],
  nodeGarden: [D('nodes', 'Nodos', 10, 200, 1, 40), D('reach', 'Distancia de conexión', 50, 400, 5, 150, '%'), D('size', 'Tamaño de nodo', 1, 12, 1, 3, 'px')],
  triangleGrid: [D('size', 'Tamaño', 10, 120, 1, 38, 'px'), D('fill', 'Relleno', 0, 100, 1, 0, '%')],
  squareSpiral: [D('steps', 'Segmentos', 20, 400, 1, 110), D('step', 'Paso', 4, 40, 1, 12, 'px')],
  scandinavianCross: [D('spacing', 'Separación', 20, 140, 1, 52, 'px'), D('arm', 'Largo del brazo', 10, 80, 1, 35, '%'), D('tilt', 'Inclinación', 0, 45, 1, 0, 'º')],
  triangularMosaic: [D('cell', 'Tamaño de celda', 12, 100, 1, 50, 'px'), D('chaos', 'Caos', 0, 100, 1, 50, '%'), D('outline', 'Solo contorno', 0, 1, 1, 0, '', YN)],
  tessellation: [D('size', 'Tamaño', 12, 100, 1, 40, 'px'), D('inner', 'Hexágono interior', 0, 1, 1, 1, '', YN), D('cross', 'Cruz interior', 0, 1, 1, 1, '', YN)],
  voronoi: [D('points', 'Puntos', 5, 150, 1, 36), D('reach', 'Alcance de conexión', 50, 300, 5, 180, '%'), D('len', 'Largo de segmento', 20, 120, 1, 60, '%'), D('dot', 'Tamaño de punto', 1, 12, 1, 3, 'px')],
  fractalTree: [D('depth', 'Profundidad', 3, 12, 1, 7), D('angle', 'Ángulo de ramas', 10, 60, 1, 45, 'º'), D('shrink', 'Acortamiento', 50, 90, 1, 72, '%'), D('length', 'Largo del tronco', 40, 300, 1, 150, 'px'), D('mid', 'Rama central', 0, 1, 1, 0, '', YN)],
};

export function resolveParams(type: PatternId, params?: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const d of PATTERN_EXTRAS[type] ?? []) out[d.key] = params?.[d.key] ?? d.def;
  return out;
}

export interface DrawOpts {
  color: string;
  scale: number;
  strokeWidth: number;
  quantity: number; // 0-100
  randomFill: boolean;
  seed: number;
  cap: CanvasLineCap;
  opacity: number; // 0-1
  bg: string; // color de fondo ('transparent' si no hay)
  pins: { x: number; y: number; w: number }[]; // pines de densidad (% del lienzo visible)
  rotation: number; // rotación del patrón en grados
  tile: boolean; // true cuando se dibuja una baldosa repetida
  p: Record<string, number>;
  time?: number; // segundos de animación (ya multiplicados por la velocidad); 0 o ausente = imagen fija
  grid?: CustomGrid; // diseño de la rejilla propia (solo customGrid)
  motif?: { img: any; w: number; h: number } | null; // imagen del motivo propio ya decodificada (solo customMotif)
  motifPending?: boolean; // hay imagen pero aún no está lista: no se dibuja nada hasta entonces
  pal?: number; // cantidad de colores de la paleta (0 = sin paleta); sirve para que los colores no salten al animar
}

// ─── Azar con semilla ─────────────────────────────────────
export function seededRandom(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) * 48271 + 12345) % 2147483646 + 1;
  const next = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  next(); next(); next();
  return next;
}

// ─── Animación ────────────────────────────────────────────
// Con time = 0 cada patrón se dibuja exactamente igual que antes, así la imagen fija, el PNG y el SVG no cambian.
// Con time > 0 los elementos se mueven de forma continua, partiendo del dibujo fijo.
const TAU = Math.PI * 2;
/** Oscilación suave (-1…1) que vale 0 cuando t = 0, para que al dar Play no haya saltos. */
const wv = (phi: number, t: number) => (Math.sin(phi + t) - Math.sin(phi)) / 2;
const smooth = (x: number) => x * x * (3 - 2 * x);
const fract = (x: number) => x - Math.floor(x);
// Todas las animaciones son periódicas: pasados LOOP_SECONDS (a velocidad 1) todo vuelve exactamente al inicio,
// así la vista y el video se repiten sin cortes.
export const LOOP_SECONDS = 6;
// La paleta reparte los colores por orden de dibujo. Si al animar entra o sale un elemento, hay que saltar colores
// para que cada uno conserve el suyo (la paleta ofrece skipPalette, ver withPalette en patterns.ts).
const skipPal = (ctx: Ctx, n: number) => { (ctx as any).skipPalette?.(n); };
/** Ángulo del ciclo (0…2π por vuelta). Cada movimiento usa múltiplos enteros de este ángulo para cerrar el ciclo. */
const cycle = (o: DrawOpts) => ((o.time || 0) / LOOP_SECONDS) * TAU;

type Ctx = CanvasRenderingContext2D;
type Fn = (ctx: Ctx, w: number, h: number, o: DrawOpts, r: Rng) => void;

// Tres flujos independientes: diseño, cantidad (qué elementos se omiten) y color aleatorio.
// Así mover "Cantidad" no reordena el patrón.
// `alt` es un flujo aparte solo para animar: no altera el azar del dibujo fijo.
interface Rng { rand: () => number; skip: () => boolean; color: () => string; alt: () => number }
function makeRng(o: DrawOpts): Rng {
  const rand = seededRandom(o.seed);
  const q = seededRandom(o.seed + 101);
  const c = seededRandom(o.seed + 202);
  const alt = seededRandom(o.seed + 303);
  return {
    rand,
    alt,
    skip: () => q() * 100 > o.quantity,
    color: () => `#${Math.floor(c() * 16777215).toString(16).padStart(6, '0')}`,
  };
}

const stroke = (ctx: Ctx, o: DrawOpts, lw = o.strokeWidth) => {
  ctx.strokeStyle = o.color; ctx.lineWidth = lw; ctx.lineCap = o.cap; ctx.lineJoin = 'round';
};
const fillc = (ctx: Ctx, o: DrawOpts) => { ctx.fillStyle = o.color; };
// Desvanece cada elemento según una onda que viaja por el lienzo (solo al animar)
const shimmer = (ctx: Ctx, o: DrawOpts, phi: number) => {
  if (o.time) ctx.globalAlpha = Math.min(1, Math.max(0.08, o.opacity * (1 + 0.7 * wv(phi, cycle(o) * 2))));
};
// Los puntos de nodeGarden y voronoi derivan en pequeños círculos alrededor de su posición
const driftPts = (pts: [number, number][], v: { x0: number; y0: number; x1: number; y1: number }, r: Rng, th: number) => {
  if (!th) return;
  const A = Math.min(v.x1 - v.x0, v.y1 - v.y0) * 0.07;
  for (const q of pts) {
    const ph = r.alt() * TAU;
    q[0] += A * 2 * wv(ph, th);
    q[1] += A * 2 * wv(ph + 1.7, th * 2);
  }
};
const ctr = (w: number, h: number, p: Record<string, number>): [number, number] =>
  [w / 2 + ((p.cx ?? 0) / 100) * (w / 2), h / 2 + ((p.cy ?? 0) / 100) * (h / 2)];

// Zona visible: en modo normal el patrón se dibuja al doble de tamaño y se ve la mitad central
const vis = (w: number, h: number, o: DrawOpts, margin = 0.12) =>
  o.tile ? { x0: 0, y0: 0, x1: w, y1: h } : { x0: w * (0.25 - margin), y0: h * (0.25 - margin), x1: w * (0.75 + margin), y1: h * (0.75 + margin) };

// ─── Patrones ─────────────────────────────────────────────
// Con pines, el centro se desplaza; sin pines, usa cx/cy del patrón
const concentricCircles: Fn = (ctx, w, h, o, r) => {
  const { p } = o;
  let [cx, cy] = ctr(w, h, p);
  if (o.pins.length) {
    const t = -(o.rotation * Math.PI) / 180, cs = Math.cos(t), sn = Math.sin(t);
    let inflX = 0, inflY = 0;
    for (const pin of o.pins) {
      const sx = o.tile ? (pin.x / 100) * w : w / 4 + (pin.x / 100) * (w / 2);
      const sy = o.tile ? (pin.y / 100) * h : h / 4 + (pin.y / 100) * (h / 2);
      const dx = sx - w / 2, dy = sy - h / 2;
      const px = dx * cs - dy * sn;
      const py = dx * sn + dy * cs;
      inflX += px * pin.w;
      inflY += py * pin.w;
    }
    cx += inflX;
    cy += inflY;
  }
  const maxR = Math.max(w, h) * 0.8 * o.scale; const n = Math.round(p.rings); const e = 1 + p.curve / 50;
  const rpl = o.pal ? o.pal * Math.ceil(3 / o.pal) : 3; // anillos por vuelta (con paleta, múltiplo de sus colores para que el color también cierre el ciclo)
  const prog = ((o.time || 0) / LOOP_SECONDS) * rpl; // avanzan hacia afuera y empiezan de nuevo sin salto
  const ph = fract(prog);
  if (o.pal && o.time) skipPal(ctx, (((ph > 0 ? 0 : 1) - Math.floor(prog) - 1) % o.pal + o.pal) % o.pal); // cada anillo conserva su color
  stroke(ctx, o);
  for (let i = 0; i <= n; i++) {
    // el anillo que nace en el centro entra con fundido y el que sale por el borde se desvanece
    const fade = i === 0 ? ph : i === n ? 1 - ph : 1; if (fade <= 0.001) continue;
    if (o.time) ctx.globalAlpha = o.opacity * fade;
    ctx.beginPath(); ctx.arc(cx, cy, maxR * Math.pow((i + ph) / n, e), 0, Math.PI * 2); ctx.stroke();
  }
};

// Con pines, el centro se desplaza; sin pines, usa cx/cy del patrón
const concentricNoiseRings: Fn = (ctx, w, h, o, r) => {
  const { p } = o;
  let [cx, cy] = ctr(w, h, p);
  if (o.pins.length) {
    const t = -(o.rotation * Math.PI) / 180, cs = Math.cos(t), sn = Math.sin(t);
    let inflX = 0, inflY = 0;
    for (const pin of o.pins) {
      const sx = o.tile ? (pin.x / 100) * w : w / 4 + (pin.x / 100) * (w / 2);
      const sy = o.tile ? (pin.y / 100) * h : h / 4 + (pin.y / 100) * (h / 2);
      const dx = sx - w / 2, dy = sy - h / 2;
      const px = dx * cs - dy * sn;
      const py = dx * sn + dy * cs;
      inflX += px * pin.w;
      inflY += py * pin.w;
    }
    cx += inflX;
    cy += inflY;
  }
  const n = Math.round(p.rings); const maxR = Math.max(w, h) * 0.8 * o.scale; const spacing = maxR / n; const seg = Math.round(p.seg);
  const T = o.time || 0; const cT = Math.cos(cycle(o)), sT = Math.sin(cycle(o)); // el ruido "respira" mezclando dos juegos de valores
  stroke(ctx, o);
  for (let i = 1; i <= n; i++) {
    const base = i * spacing; const amount = spacing * (p.noise / 100) * (1 + r.rand() * 0.5);
    ctx.beginPath();
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2; const v0 = r.rand() - 0.5;
      const rr = base + (T ? v0 * cT + (r.alt() - 0.5) * sT : v0) * amount;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.stroke();
  }
};

const quarterArcTruchet: Fn = (ctx, w, h, o, r) => {
  const t = o.p.tile * o.scale; stroke(ctx, o);
  for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) {
    let rot = r.rand() < o.p.mix / 100 ? Math.PI / 2 : 0;
    // cada baldosa gira 180º (que se ve igual) con su propio ritmo
    if (o.time) { const off = r.alt(); rot += Math.PI * (smooth(fract(off + o.time / LOOP_SECONDS)) - smooth(fract(off))); }
    ctx.save(); ctx.translate(x + t / 2, y + t / 2); ctx.rotate(rot); ctx.translate(-t / 2, -t / 2);
    ctx.beginPath(); ctx.arc(0, 0, t / 2, 0, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(t, t, t / 2, Math.PI, Math.PI * 1.5); ctx.stroke();
    ctx.restore();
  }
};

const diagonalLines: Fn = (ctx, w, h, o) => {
  const sp = Math.max(4, o.p.spacing / o.scale); const D = Math.hypot(w, h);
  const a = (o.p.angle * Math.PI) / 180; const dx = Math.cos(a), dy = Math.sin(a); const nx = -dy, ny = dx;
  stroke(ctx, o);
  // Sin paleta las rayas se desplazan (de a dos, para conservar el grosor alterno). Con paleta cambiaría el orden de colores,
  // así que cada raya se mece en su sitio.
  const T = o.time || 0; const scroll = !!T && !o.pal; const shift = scroll ? fract(T / LOOP_SECONDS) * 2 * sp : 0;
  for (let k = scroll ? -D - 2 * sp + shift : -D, i = 0; k <= D; k += sp, i++) {
    if (scroll && k < -D) continue; // el rango de rayas es el mismo que en la imagen fija
    const kk = T && o.pal ? k + sp * 0.9 * wv(i * 0.7, cycle(o)) : k;
    ctx.lineWidth = i % 2 ? o.strokeWidth * (1 + o.p.alt / 50) : o.strokeWidth;
    ctx.beginPath();
    ctx.moveTo(w / 2 + nx * kk - dx * D, h / 2 + ny * kk - dy * D);
    ctx.lineTo(w / 2 + nx * kk + dx * D, h / 2 + ny * kk + dy * D);
    ctx.stroke();
  }
};

const verticalStripes: Fn = (ctx, w, h, o, r) => {
  const sw = o.p.sw * o.scale, gap = o.p.gap * o.scale; const D = Math.hypot(w, h);
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate((o.p.angle * Math.PI) / 180);
  for (let x = -D, j = 0; x < D; x += sw + gap, j++) {
    if (r.skip()) continue;
    ctx.fillStyle = o.randomFill ? r.color() : o.color;
    const dx = o.time ? wv(j * 0.9, cycle(o)) * (sw + gap) * 0.8 : 0; // cada raya se mece
    ctx.fillRect(x + dx, -D, sw, D * 2);
  }
  ctx.restore();
};

const chevronPattern: Fn = (ctx, w, h, o) => {
  const size = o.p.size * o.scale; const ch = size * (o.p.height / 100); stroke(ctx, o);
  // Sin paleta las filas suben (todas son iguales: el ciclo no tiene salto). Con paleta cambiaría el orden de colores,
  // así que cada fila se desliza de lado.
  const T = o.time || 0; const scroll = !!T && !o.pal; const shift = scroll ? fract((T / LOOP_SECONDS) * 2) * ch : 0;
  for (let y = (scroll ? -2 * ch + shift : -ch), row = 0; y < h + ch; y += ch, row++) for (let x = 0; x < w + size; x += size) {
    if (scroll && y < -ch) continue; // mismas filas que en la imagen fija
    const sx = T && o.pal ? size * 0.5 * wv(row * 0.9, cycle(o)) : 0;
    ctx.beginPath(); ctx.moveTo(x + sx, y); ctx.lineTo(x + sx + size / 2, y + ch); ctx.lineTo(x + sx + size, y); ctx.stroke();
  }
};

const artDeco: Fn = (ctx, w, h, o) => {
  const rays = Math.round(o.p.rays), arcs = Math.round(o.p.arcs);
  const cx = w / 2, oy = h * (o.p.fanY / 100); const maxR = Math.max(w, h) * 0.7; stroke(ctx, o);
  for (let i = 0; i <= rays; i++) {
    const a = Math.PI + (i / rays) * Math.PI;
    ctx.beginPath(); ctx.moveTo(cx, oy); ctx.lineTo(cx + Math.cos(a) * maxR, oy + Math.sin(a) * maxR); ctx.stroke();
  }
  const rpl = o.pal ? o.pal * Math.ceil(2 / o.pal) : 2; // arcos por vuelta (con paleta, múltiplo de sus colores)
  const prog = ((o.time || 0) / LOOP_SECONDS) * rpl; // los arcos salen del abanico hacia afuera
  const ph = fract(prog);
  if (o.pal && o.time) skipPal(ctx, (((ph > 0 ? 0 : 1) - Math.floor(prog) - 1) % o.pal + o.pal) % o.pal); // cada arco conserva su color
  for (let i = 0; i <= arcs; i++) {
    const fade = i === 0 ? ph : i === arcs ? 1 - ph : 1; if (fade <= 0.001) continue; // entra y sale con fundido
    if (o.time) ctx.globalAlpha = o.opacity * fade;
    ctx.beginPath(); ctx.arc(cx, oy, ((i + ph) / arcs) * maxR * 0.8 * o.scale, Math.PI, Math.PI * 2); ctx.stroke();
  }
  const ds = 30 * o.scale; ctx.beginPath(); ctx.moveTo(cx, h / 2 - h * 0.3 - ds); ctx.lineTo(cx + ds, h / 2 - h * 0.3); ctx.lineTo(cx, h / 2 - h * 0.3 + ds); ctx.lineTo(cx - ds, h / 2 - h * 0.3); ctx.closePath(); ctx.stroke();
};

const wavyLines: Fn = (ctx, w, h, o) => {
  const n = Math.round(o.p.lines); const v = vis(w, h, o, 0.2); const sp = (v.y1 - v.y0) / n; const amp = o.p.amp * o.scale; const f = o.p.freq / 1000 / o.scale; stroke(ctx, o);
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 2) { const y = v.y0 + sp * (i + 0.5) + Math.sin(x * f + (i * o.p.phase) / 100 + cycle(o)) * amp; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
  }
};

const flowLines: Fn = (ctx, w, h, o, r) => {
  const tt = cycle(o);
  const n = Math.round(o.p.lines); const v = vis(w, h, o, 0.2); const sp = (v.y1 - v.y0) / n; const amp = o.p.amp * o.scale; const f = o.p.freq / 1000; stroke(ctx, o);
  for (let i = 0; i < n; i++) {
    const phase = r.rand() * Math.PI * 2 * (o.p.shift / 100); const y0 = v.y0 + sp * (i + 0.5);
    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const y = y0 + Math.sin(x * f + phase + tt) * amp + Math.cos(x * f * 1.5 + phase * 2 + tt * 2) * amp * 0.5;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
};

const waveField: Fn = (ctx, w, h, o, r) => {
  const g = o.p.grid; const len = g * (o.p.len / 100) * o.scale; stroke(ctx, o);
  for (let y = g / 2; y < h; y += g) for (let x = g / 2; x < w; x += g) {
    const a = r.rand() * Math.PI * 2 * (o.p.var / 100) + (o.time ? 1.2 * wv((x + y) * 0.015, cycle(o)) : 0);
    if (r.skip()) continue;
    if (o.randomFill) ctx.strokeStyle = r.color();
    ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * len / 2, y - Math.sin(a) * len / 2); ctx.lineTo(x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2); ctx.stroke();
  }
};

// Líneas apiladas con picos en el centro, como la portada de Unknown Pleasures
const joyDivision: Fn = (ctx, w, h, o, r) => {
  const n = Math.round(o.p.lines); const v = vis(w, h, o, 0.18); const sp = (v.y1 - v.y0) / n;
  const amp = (v.y1 - v.y0) * (o.p.peak / 100) * o.scale; const j = o.p.jitter / 100;
  const cell = 5 + o.p.soft * 0.25; const m = Math.ceil(w / cell) + 2; const sigma = (w / 2) * 0.2;
  const hasBg = o.bg && o.bg !== 'transparent';
  const T = o.time || 0; const cT = Math.cos(cycle(o)), sT = Math.sin(cycle(o));
  stroke(ctx, o);
  for (let i = 0; i < n; i++) {
    const base = v.y0 + sp * (i + 1);
    const vals: number[] = [];
    for (let k = 0; k < m; k++) {
      const v0 = r.rand() * j + (1 - j) * 0.5;
      // al animar, cada pico mezcla su valor con otro y la silueta ondula
      vals.push(T ? 0.5 + (v0 - 0.5) * cT + (r.alt() * j + (1 - j) * 0.5 - 0.5) * sT : v0);
    }
    const pts: [number, number][] = [];
    for (let x = 0; x <= w; x += 3) {
      const kf = x / cell; const k0 = Math.floor(kf); const t = (1 - Math.cos((kf - k0) * Math.PI)) / 2;
      const nn = vals[k0] * (1 - t) + vals[k0 + 1] * t; const env = Math.exp(-Math.pow((x - w / 2) / sigma, 2));
      pts.push([x, base - amp * env * nn]);
    }
    if (hasBg) { // tapa las líneas de atrás
      ctx.beginPath(); ctx.moveTo(0, base + sp * 3);
      for (const [x, y] of pts) ctx.lineTo(x, y);
      ctx.lineTo(w, base + sp * 3); ctx.closePath(); ctx.fillStyle = o.bg; ctx.fill();
    }
    ctx.beginPath(); pts.forEach(([x, y], k) => (k === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
  }
  fillc(ctx, o);
};

const dotGrid: Fn = (ctx, w, h, o, r) => {
  const sp = o.p.spacing / o.scale; const rad = Math.max(1, o.p.radius * o.scale); const shape = Math.round(o.p.shape);
  for (let y = sp / 2; y < h; y += sp) for (let x = sp / 2; x < w; x += sp) {
    if (r.skip()) continue;
    const rr = o.time ? Math.max(0.5, rad * (1 + 0.5 * wv((x + y) * 0.02, cycle(o) * 2))) : rad; // onda diagonal de latidos
    ctx.fillStyle = o.randomFill ? r.color() : o.color; ctx.beginPath();
    if (shape === 0) { ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill(); }
    else if (shape === 1) { ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    else { ctx.moveTo(x, y - rr); ctx.lineTo(x + rr, y); ctx.lineTo(x, y + rr); ctx.lineTo(x - rr, y); ctx.closePath(); ctx.fill(); }
  }
};

// Con pines, los puntos son más grandes cerca de cada pin; sin pines, cerca del centro elegido
const halftoneDots: Fn = (ctx, w, h, o, r) => {
  const g = o.p.grid * o.scale; const [cx, cy] = ctr(w, h, o.p);
  const maxD = Math.hypot(w / 2 + Math.abs(cx - w / 2), h / 2 + Math.abs(cy - h / 2));

  // Los pines se guardan como posición en pantalla; se deshace la rotación para ubicarlos en el patrón
  const t = -(o.rotation * Math.PI) / 180, cs = Math.cos(t), sn = Math.sin(t);
  const pins = o.pins.map(p => {
    const sx = o.tile ? (p.x / 100) * w : w / 4 + (p.x / 100) * (w / 2);
    const sy = o.tile ? (p.y / 100) * h : h / 4 + (p.y / 100) * (h / 2);
    if (o.tile || !o.rotation) return { x: sx, y: sy, w: p.w };
    const dx = sx - w / 2, dy = sy - h / 2;
    return { x: w / 2 + dx * cs - dy * sn, y: h / 2 + dx * sn + dy * cs, w: p.w };
  });
  const diag = o.tile ? Math.hypot(w, h) : Math.hypot(w, h) / 2;
  const sigma = Math.max(1, (o.p.pinReach / 100) * diag * 0.5);

  for (let y = g / 2; y < h; y += g) for (let x = g / 2; x < w; x += g) {
    let nd: number;
    if (pins.length) {
      let infl = 0;
      for (const p of pins) { const d2 = (x - p.x) ** 2 + (y - p.y) ** 2; infl += p.w * Math.exp(-d2 / (2 * sigma * sigma)); }
      nd = 1 - Math.min(1, infl);
    } else nd = Math.hypot(x - cx, y - cy) / maxD;
    const noise = r.rand() * (o.p.noise / 100);
    if (r.skip()) continue;
    let rad = Math.max(0.8, g * (o.p.dot / 100) * (1 - nd * (o.p.falloff / 100) + noise));
    if (o.time) rad = Math.max(0.5, rad * (1 + 0.4 * wv(Math.hypot(x - cx, y - cy) * 0.03, cycle(o) * 2))); // ondas que salen del centro
    ctx.fillStyle = o.randomFill ? r.color() : o.color; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
  }
};

const nodeGarden: Fn = (ctx, w, h, o, r) => {
  const n = Math.round(o.p.nodes); const pts: [number, number][] = [];
  const v = vis(w, h, o, 0.1);
  for (let i = 0; i < n; i++) pts.push([v.x0 + r.rand() * (v.x1 - v.x0), v.y0 + r.rand() * (v.y1 - v.y0)]);
  driftPts(pts, v, r, o.time ? cycle(o) : 0);
  const maxD = (Math.max(v.x1 - v.x0, v.y1 - v.y0) / Math.sqrt(n)) * (o.p.reach / 100); stroke(ctx, o); fillc(ctx, o);
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
    const d = Math.hypot(pts[i][0] - pts[k][0], pts[i][1] - pts[k][1]);
    if (d < maxD) { ctx.globalAlpha = o.opacity * (1 - d / maxD); ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke(); }
  }
  ctx.globalAlpha = o.opacity;
  const rad = o.p.size * o.scale;
  for (const [x, y] of pts) { ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill(); }
};

const triangleGrid: Fn = (ctx, w, h, o, r) => {
  const s = o.p.size / o.scale; const th = (s * Math.sqrt(3)) / 2; stroke(ctx, o); fillc(ctx, o);
  for (let y = 0, row = 0; y < h + th; y += th, row++) for (let x = (row % 2) * (s / 2) - s; x < w + s; x += s) {
    shimmer(ctx, o, (x + y) * 0.03);
    ctx.beginPath(); ctx.moveTo(x, y + th); ctx.lineTo(x + s / 2, y); ctx.lineTo(x + s, y + th); ctx.closePath();
    if (r.rand() * 100 < o.p.fill) ctx.fill();
    ctx.stroke();
  }
};

// Con pines, el centro se desplaza; sin pines, usa el centro del lienzo
const squareSpiral: Fn = (ctx, w, h, o, r) => {
  const steps = Math.round(o.p.steps); const step = Math.max(4, o.p.step * o.scale); stroke(ctx, o);
  let cx = w / 2, cy = h / 2;
  if (o.pins.length) {
    const t = -(o.rotation * Math.PI) / 180, cs = Math.cos(t), sn = Math.sin(t);
    let inflX = 0, inflY = 0;
    for (const pin of o.pins) {
      const sx = o.tile ? (pin.x / 100) * w : w / 4 + (pin.x / 100) * (w / 2);
      const sy = o.tile ? (pin.y / 100) * h : h / 4 + (pin.y / 100) * (h / 2);
      const dx = sx - w / 2, dy = sy - h / 2;
      const px = dx * cs - dy * sn;
      const py = dx * sn + dy * cs;
      inflX += px * pin.w;
      inflY += py * pin.w;
    }
    cx += inflX;
    cy += inflY;
  }
  if (o.time) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.55 * Math.sin(cycle(o))); ctx.translate(-cx, -cy); } // la espiral se mece de lado a lado y vuelve
  let x = cx, y = cy, len = step, dir = 0; ctx.beginPath(); ctx.moveTo(x, y);
  for (let i = 0; i < steps; i++) {
    if (dir === 0) x += len; else if (dir === 1) y += len; else if (dir === 2) x -= len; else y -= len;
    ctx.lineTo(x, y); dir = (dir + 1) % 4; if (i % 2 === 1) len += step;
  }
  ctx.stroke();
  if (o.time) ctx.restore();
};

const scandinavianCross: Fn = (ctx, w, h, o, r) => {
  const sp = o.p.spacing / o.scale; const arm = sp * (o.p.arm / 100) * o.scale; const aw = o.strokeWidth; const tilt = (o.p.tilt * Math.PI) / 180;
  for (let y = sp / 2; y < h; y += sp) for (let x = sp / 2; x < w; x += sp) {
    if (r.skip()) continue;
    ctx.fillStyle = o.randomFill ? r.color() : o.color;
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt + (o.time ? 0.9 * wv((x + y) * 0.02, cycle(o) * 2) : 0));
    ctx.fillRect(-aw / 2, -arm, aw, arm * 2); ctx.fillRect(-arm, -aw / 2, arm * 2, aw);
    ctx.restore();
  }
};

const triangularMosaic: Fn = (ctx, w, h, o, r) => {
  const c = o.p.cell * o.scale; const chaos = o.p.chaos / 100; const outline = o.p.outline > 0; stroke(ctx, o);
  for (let y = 0; y < h; y += c) for (let x = 0; x < w; x += c) {
    const random = Math.floor(r.rand() * 4);
    const orient = r.rand() < chaos ? random : (x / c + y / c) % 2 === 0 ? 0 : 2;
    if (r.skip()) continue;
    shimmer(ctx, o, (x + y) * 0.02);
    ctx.fillStyle = o.randomFill ? r.color() : o.color; ctx.beginPath();
    if (orient === 0) { ctx.moveTo(x, y); ctx.lineTo(x + c, y); ctx.lineTo(x, y + c); }
    else if (orient === 1) { ctx.moveTo(x + c, y); ctx.lineTo(x + c, y + c); ctx.lineTo(x, y); }
    else if (orient === 2) { ctx.moveTo(x + c, y + c); ctx.lineTo(x, y + c); ctx.lineTo(x + c, y); }
    else { ctx.moveTo(x, y + c); ctx.lineTo(x, y); ctx.lineTo(x + c, y + c); }
    ctx.closePath(); if (outline) { if (o.randomFill) ctx.strokeStyle = ctx.fillStyle as string; ctx.stroke(); } else ctx.fill();
  }
};

const hexPath = (ctx: Ctx, cx: number, cy: number, r: number) => {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i - Math.PI / 6; const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.closePath(); ctx.stroke();
};

const tessellation: Fn = (ctx, w, h, o) => {
  const s = o.p.size / o.scale; const hh = s * Math.sqrt(3); stroke(ctx, o);
  for (let row = -1, y = 0; y < h + hh; row++, y = row * hh * 0.5) for (let x = (row % 2 ? s * 0.75 : 0) - s; x < w + s; x += s * 1.5) {
    hexPath(ctx, x, y, s / 2);
    const q = o.time ? (s / 4) * (1 + 0.6 * wv((x + y) * 0.02, cycle(o) * 2)) : s / 4; // el hexágono interior late en onda
    if (o.p.inner > 0) hexPath(ctx, x, y, q);
    if (o.p.cross > 0) { ctx.beginPath(); ctx.moveTo(x - q, y); ctx.lineTo(x + q, y); ctx.moveTo(x, y - q); ctx.lineTo(x, y + q); ctx.stroke(); }
  }
};

const voronoi: Fn = (ctx, w, h, o, r) => {
  const n = Math.round(o.p.points); const pts: [number, number][] = [];
  const v = vis(w, h, o, 0.1);
  for (let i = 0; i < n; i++) pts.push([v.x0 + r.rand() * (v.x1 - v.x0), v.y0 + r.rand() * (v.y1 - v.y0)]);
  driftPts(pts, v, r, o.time ? cycle(o) : 0);
  const maxD = (Math.max(v.x1 - v.x0, v.y1 - v.y0) / Math.sqrt(n)) * (o.p.reach / 100); stroke(ctx, o); fillc(ctx, o);
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
    const dx = pts[k][0] - pts[i][0], dy = pts[k][1] - pts[i][1]; const d = Math.hypot(dx, dy);
    if (d < maxD && d > 0) {
      const mx = (pts[i][0] + pts[k][0]) / 2, my = (pts[i][1] + pts[k][1]) / 2; const nx = -dy / d, ny = dx / d; const len = d * (o.p.len / 100) / 2;
      ctx.beginPath(); ctx.moveTo(mx - nx * len, my - ny * len); ctx.lineTo(mx + nx * len, my + ny * len); ctx.stroke();
    }
  }
  const rad = o.p.dot * o.scale;
  for (const [x, y] of pts) { ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill(); }
};

const fractalTree: Fn = (ctx, w, h, o) => {
  const maxDepth = Math.round(o.p.depth); const ang = (o.p.angle * Math.PI) / 180; const shrink = o.p.shrink / 100; ctx.strokeStyle = o.color; ctx.lineCap = o.cap; ctx.lineJoin = 'round';
  const branch = (x: number, y: number, len: number, a: number, depth: number) => {
    if (depth > maxDepth || len < 2) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    ctx.lineWidth = Math.max(0.4, o.strokeWidth * (1.6 - (1.4 * depth) / maxDepth));
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
    const sway = o.time ? 0.28 * wv(depth * 0.8, cycle(o)) : 0; // el viento mece las ramas
    branch(x2, y2, len * shrink, a - ang + sway, depth + 1); branch(x2, y2, len * shrink, a + ang + sway, depth + 1);
    if (o.p.mid > 0) branch(x2, y2, len * shrink * 0.85, a + sway, depth + 1);
  };
  branch(w / 2, o.tile ? h * 0.95 : h * 0.72, o.p.length * o.scale * (o.tile ? Math.min(1, h / 600) : 1), -Math.PI / 2, 1);
};

// Rejilla propia: repite la baldosa pintada por toda la imagen. Los colores van en el propio diseño (grid.palette),
// por eso la paleta general no se aplica aquí.
const customGrid: Fn = (ctx, w, h, o) => {
  const g = o.grid; if (!g) return;
  const geo = gridGeometry(g.kind, g.n);
  const u = (240 * o.scale) / g.n; // la baldosa mide unos 240 px de ancho a escala 1, sea cual sea la cantidad de casillas
  const tw = geo.w * u, thh = geo.h * u;
  const ox = w / 2 - tw / 2, oy = h / 2 - thh / 2; // una baldosa queda centrada
  const gap = o.p.gap || 0;
  const k = gap > 0 ? 1 - gap / 100 : 1.02; // sin espacio, las casillas se solapan apenas para que no quede una línea fina entre colores
  const T = o.time || 0; const th2 = cycle(o) * 2;
  const byColor: number[][] = g.palette.map(() => []);
  g.cells.forEach((v, i) => { if (v > 0) byColor[v - 1].push(i); });
  const a0 = -Math.ceil(ox / tw) - 1, a1 = Math.ceil((w - ox) / tw) + 1;
  const b0 = -Math.ceil(oy / thh) - 1, b1 = Math.ceil((h - oy) / thh) + 1;
  // Solo se dibujan las baldosas que pueden verse (la imagen visible cabe en un círculo, aunque se gire): menos peso en el lienzo y en el SVG
  const reach = Math.hypot(w, h) / 4 + Math.hypot(tw, thh);
  for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
    const px = ox + a * tw, py = oy + b * thh;
    if (Math.hypot(px + tw / 2 - w / 2, py + thh / 2 - h / 2) > reach) continue;
    for (let ci = 0; ci < byColor.length; ci++) {
      const list = byColor[ci]; if (!list.length) continue;
      ctx.fillStyle = g.palette[ci]; ctx.beginPath();
      for (const i of list) {
        const p = geo.polys[i]; const [cx, cy] = geo.centers[i];
        // al animar, las casillas se encogen y vuelven a su tamaño en una onda que recorre la rejilla
        const s = T ? k * (1 + 0.4 * Math.min(0, wv((a * geo.w + cx + b * geo.h + cy) * 1.1, th2))) : k;
        for (let j = 0; j < p.length; j += 2) {
          const x = px + (cx + (p[j] - cx) * s) * u, y = py + (cy + (p[j + 1] - cy) * s) * u;
          if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
      }
      ctx.fill();
    }
  }
};

// Motivo propio: cada copia del motivo con su posición, giro y espejo. La comparte el lienzo y el SVG exportado.
export interface MotifItem { x: number; y: number; rot: number; fx: number; fy: number; s: number }
export function motifPlacements(w: number, h: number, o: DrawOpts): MotifItem[] {
  const S = o.p.size * o.scale; const pitch = S * (1 + o.p.gap / 100);
  const R = Math.hypot(w, h) / 4 + pitch; // lo visible cabe en este círculo aunque se gire la imagen
  const N = Math.ceil(R / pitch) + 1;
  const layout = Math.round(o.p.layout); const T = o.time || 0; const th2 = cycle(o) * 2;
  const out: MotifItem[] = [];
  for (let row = -N; row <= N; row++) for (let col = -N; col <= N; col++) {
    const x = w / 2 + col * pitch + (layout === 1 && (row & 1) ? pitch / 2 : 0); // ladrillo: filas alternas desplazadas
    const y = h / 2 + row * pitch + (layout === 2 && (col & 1) ? pitch / 2 : 0); // caída: columnas alternas desplazadas
    if (Math.hypot(x - w / 2, y - h / 2) > R) continue;
    const odd = ((row + col) & 1) !== 0;
    out.push({
      x, y,
      rot: ((o.p.turn + (odd ? o.p.alt : 0)) * Math.PI) / 180,
      fx: layout === 3 && (col & 1) ? -1 : 1, // espejo: se voltea de columna en columna y de fila en fila
      fy: layout === 3 && (row & 1) ? -1 : 1,
      s: T ? 1 + 0.4 * Math.min(0, wv((col + row * 0.7) * 1.3, th2)) : 1, // al animar, se encogen en una onda y vuelven
    });
  }
  return out;
}

const customMotif: Fn = (ctx, w, h, o) => {
  if (o.motifPending) return;
  const S = o.p.size * o.scale; const m = o.motif;
  let iw = S, ih = S;
  if (m) { const a = m.w / m.h; if (a >= 1) ih = S / a; else iw = S * a; }
  if (m) { ctx.imageSmoothingEnabled = true; (ctx as any).imageSmoothingQuality = 'high'; }
  const r = S / 2;
  for (const it of motifPlacements(w, h, o)) {
    ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot); ctx.scale(it.fx * it.s, it.fy * it.s);
    if (m) ctx.drawImage(m.img, -iw / 2, -ih / 2, iw, ih);
    else { // sin imagen cargada: una flor de ejemplo
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a);
        const P = (px: number, py: number): [number, number] => [(px * c - py * s) * r, (px * s + py * c) * r];
        const [x0, y0] = P(0, 0), [a1, b1] = P(-0.3, -0.28), [a2, b2] = P(-0.28, -0.85), [x1, y1] = P(0, -1), [a3, b3] = P(0.28, -0.85), [a4, b4] = P(0.3, -0.28);
        ctx.moveTo(x0, y0); ctx.bezierCurveTo(a1, b1, a2, b2, x1, y1); ctx.bezierCurveTo(a3, b3, a4, b4, x0, y0); ctx.closePath();
      }
      ctx.fill();
    }
    ctx.restore();
  }
};

const DRAWERS: Record<PatternId, Fn> = {
  customGrid, customMotif, concentricCircles, diagonalLines, dotGrid, wavyLines, triangleGrid, squareSpiral, scandinavianCross, verticalStripes,
  voronoi, artDeco, tessellation, fractalTree, flowLines, waveField, joyDivision, quarterArcTruchet, nodeGarden,
  halftoneDots, concentricNoiseRings, chevronPattern, triangularMosaic,
};

export function drawPattern(ctx: Ctx, type: PatternId, w: number, h: number, o: DrawOpts) {
  ctx.globalAlpha = o.opacity;
  ctx.strokeStyle = o.color; ctx.fillStyle = o.color;
  DRAWERS[type](ctx, w, h, o, makeRng(o));
  ctx.globalAlpha = 1;
}
