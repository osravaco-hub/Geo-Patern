// Rejilla propia: la persona pinta casillas de una baldosa (cuadrados, triángulos, hexágonos o rombos)
// y esa baldosa se repite por toda la imagen. Todo son polígonos simples, así que el SVG exportado es vectorial.

export type GridKind = 'square' | 'triangle' | 'hex' | 'diamond';
export type Symmetry = 'none' | 'h' | 'v' | 'hv' | 'rot';

export interface CustomGrid {
  kind: GridKind;
  n: number; // casillas por lado de la baldosa
  cells: number[]; // por casilla: 0 = vacía, 1…palette.length = color
  palette: string[]; // colores para pintar (#RRGGBB)
}

export const GRID_KINDS: GridKind[] = ['square', 'triangle', 'hex', 'diamond'];
export const MAX_GRID_COLORS = 6;
export const DEFAULT_GRID_PALETTE = ['#61DAD8', '#E5007D', '#FFED00'];
// Hexágonos, rombos y triángulos necesitan un número par de filas para que la baldosa encaje al repetirse
export const GRID_SIZE: Record<GridKind, { min: number; max: number; step: number; def: number }> = {
  square: { min: 2, max: 16, step: 1, def: 6 },
  triangle: { min: 2, max: 10, step: 2, def: 4 },
  hex: { min: 2, max: 12, step: 2, def: 6 },
  diamond: { min: 2, max: 12, step: 2, def: 6 },
};

const SQ3 = Math.sqrt(3);
const HEX = /^#[0-9a-fA-F]{6}$/;

export const cellCount = (kind: GridKind, n: number) => (kind === 'triangle' ? 2 * n * n : n * n);
const colsOf = (kind: GridKind, n: number) => (kind === 'triangle' ? 2 * n : n);

// ─── Geometría ────────────────────────────────────────────
// Medidas en "unidades de casilla" (lado 1). `w` y `h` son el periodo de repetición de la baldosa.
export interface GridGeometry {
  w: number; h: number;
  polys: number[][]; // vértices [x0, y0, x1, y1, …] por casilla
  centers: [number, number][];
}

const geoCache = new Map<string, GridGeometry>();

export function gridGeometry(kind: GridKind, n: number): GridGeometry {
  const key = `${kind}-${n}`;
  const hit = geoCache.get(key);
  if (hit) return hit;
  const polys: number[][] = [];
  const centers: [number, number][] = [];
  const push = (p: number[]) => {
    polys.push(p);
    let sx = 0, sy = 0;
    for (let i = 0; i < p.length; i += 2) { sx += p[i]; sy += p[i + 1]; }
    centers.push([sx / (p.length / 2), sy / (p.length / 2)]);
  };
  let w = n, h = n;
  if (kind === 'square') {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) push([c, r, c + 1, r, c + 1, r + 1, c, r + 1]);
  } else if (kind === 'diamond') {
    h = n * 0.5;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const cx = c + 0.5 + 0.5 * (r % 2), cy = 0.5 * r + 0.5;
      push([cx, cy - 0.5, cx + 0.5, cy, cx, cy + 0.5, cx - 0.5, cy]);
    }
  } else if (kind === 'hex') {
    const R = 1 / SQ3;
    h = 1.5 * R * n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const cx = c + 0.5 + 0.5 * (r % 2), cy = R + 1.5 * R * r;
      push([cx, cy - R, cx + 0.5, cy - R / 2, cx + 0.5, cy + R / 2, cx, cy + R, cx - 0.5, cy + R / 2, cx - 0.5, cy - R / 2]);
    }
  } else {
    const th = SQ3 / 2;
    h = n * th;
    for (let r = 0; r < n; r++) {
      const o = 0.5 * (r % 2), y0 = r * th, y1 = y0 + th;
      for (let j = 0; j < n; j++) {
        push([j + o, y1, j + o + 1, y1, j + o + 0.5, y0]); // hacia arriba
        push([j + o + 0.5, y0, j + o + 1.5, y0, j + o + 1, y1]); // hacia abajo
      }
    }
  }
  const geo = { w, h, polys, centers };
  geoCache.set(key, geo);
  return geo;
}

/** Caja que ocupan las casillas de una baldosa (algunas sobresalen del periodo). */
export function gridBounds(kind: GridKind, n: number) {
  const { polys } = gridGeometry(kind, n);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of polys) for (let i = 0; i < p.length; i += 2) {
    x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]);
  }
  return { x0, y0, x1, y1 };
}

// ─── Simetrías ────────────────────────────────────────────
// Un espejo vale si lleva cada casilla a otra casilla de la rejilla (contando que la baldosa se repite).
type Maps = { h: Int32Array | null; v: Int32Array | null; rot: Int32Array | null };
const symCache = new Map<string, Maps>();

function mirrorMap(kind: GridKind, n: number, axis: 0 | 1): Int32Array | null {
  const { w, h, centers } = gridGeometry(kind, n);
  const P = axis === 0 ? w : h;
  const W = Math.round(w * 1e4), H = Math.round(h * 1e4);
  const norm = (x: number, y: number) => `${((Math.round(x * 1e4) % W) + W) % W}|${((Math.round(y * 1e4) % H) + H) % H}`;
  const index = new Map<string, number>();
  centers.forEach(([x, y], i) => index.set(norm(x, y), i));
  let best: Int32Array | null = null, bestDist = Infinity;
  for (let j = 0; j < centers.length; j++) {
    const a = (axis === 0 ? centers[0][0] + centers[j][0] : centers[0][1] + centers[j][1]);
    const map = new Int32Array(centers.length);
    let ok = true;
    for (let i = 0; i < centers.length && ok; i++) {
      const [x, y] = centers[i];
      const t = index.get(axis === 0 ? norm(a - x, y) : norm(x, a - y));
      if (t === undefined) ok = false; else map[i] = t;
    }
    if (!ok) continue;
    // Entre los espejos válidos, el más cercano al centro de la baldosa
    const half = P / 2; let d = Math.abs(((a / 2 - half) % half + half) % half);
    d = Math.min(d, half - d);
    if (d < bestDist - 1e-9) { bestDist = d; best = map; }
  }
  return best;
}

export function symmetryMaps(kind: GridKind, n: number): Maps {
  const key = `${kind}-${n}`;
  const hit = symCache.get(key);
  if (hit) return hit;
  let rot: Int32Array | null = null;
  if (kind === 'square') { // giro de 90º
    rot = new Int32Array(n * n);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) rot[r * n + c] = c * n + (n - 1 - r);
  }
  const maps = { h: mirrorMap(kind, n, 0), v: mirrorMap(kind, n, 1), rot };
  symCache.set(key, maps);
  return maps;
}

export const symmetryAvailable = (kind: GridKind, n: number, sym: Symmetry): boolean => {
  if (sym === 'none') return true;
  const m = symmetryMaps(kind, n);
  if (sym === 'h') return !!m.h;
  if (sym === 'v') return !!m.v;
  if (sym === 'hv') return !!m.h && !!m.v;
  return !!m.rot;
};

/** Casillas que se pintan a la vez al tocar la casilla `i` con la simetría elegida. */
export function symmetryOrbit(kind: GridKind, n: number, i: number, sym: Symmetry): number[] {
  if (sym === 'none' || !symmetryAvailable(kind, n, sym)) return [i];
  const m = symmetryMaps(kind, n);
  const out = new Set<number>([i]);
  if (sym === 'h') out.add(m.h![i]);
  else if (sym === 'v') out.add(m.v![i]);
  else if (sym === 'hv') { const a = m.h![i], b = m.v![i]; out.add(a); out.add(b); out.add(m.h![b]); }
  else { let k = i; for (let s = 0; s < 3; s++) { k = m.rot![k]; out.add(k); } }
  return [...out];
}

// ─── Creación y edición ───────────────────────────────────
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function emptyGrid(kind: GridKind, n = GRID_SIZE[kind].def, palette = DEFAULT_GRID_PALETTE): CustomGrid {
  return { kind, n, cells: new Array(cellCount(kind, n)).fill(0), palette: [...palette] };
}

/** Diseño al azar, simétrico cuando la rejilla lo permite. */
export function randomGrid(base: CustomGrid, seed = Math.floor(Math.random() * 1e9)): CustomGrid {
  const r = rng(seed);
  const cells = new Array(cellCount(base.kind, base.n)).fill(0);
  const sym: Symmetry = (['hv', 'h', 'v', 'none'] as Symmetry[]).find(s => symmetryAvailable(base.kind, base.n, s)) ?? 'none';
  const k = base.palette.length;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] !== 0) continue;
    const v = r() < 0.62 ? 1 + Math.floor(r() * k) : 0;
    for (const j of symmetryOrbit(base.kind, base.n, i, sym)) cells[j] = v;
  }
  return { ...base, cells };
}

let defaultGrid: CustomGrid | null = null;
/** Diseño de ejemplo (el de la galería y el punto de partida del editor). */
export function defaultCustomGrid(): CustomGrid {
  if (!defaultGrid) defaultGrid = randomGrid(emptyGrid('hex'), 20260605);
  return defaultGrid;
}

/** Cambia el tamaño conservando lo ya pintado donde quepa. */
export function resizeGrid(g: CustomGrid, n: number): CustomGrid {
  const next = emptyGrid(g.kind, n, g.palette);
  const oc = colsOf(g.kind, g.n), nc = colsOf(g.kind, n);
  for (let r = 0; r < Math.min(g.n, n); r++) for (let c = 0; c < Math.min(oc, nc); c++) next.cells[r * nc + c] = g.cells[r * oc + c];
  return next;
}

/** Quita un color de la paleta: sus casillas quedan vacías y los demás índices se reacomodan. */
export function removePaletteColor(g: CustomGrid, index: number): CustomGrid {
  return {
    ...g,
    palette: g.palette.filter((_, i) => i !== index),
    cells: g.cells.map(v => (v === index + 1 ? 0 : v > index + 1 ? v - 1 : v)),
  };
}

/** Valida lo que viene guardado o editado a mano; si algo no cuadra, usa el diseño de ejemplo. */
export function resolveGrid(g?: CustomGrid | null): CustomGrid {
  if (!g || !GRID_KINDS.includes(g.kind)) return defaultCustomGrid();
  const range = GRID_SIZE[g.kind];
  if (!Number.isInteger(g.n) || g.n < range.min || g.n > range.max) return defaultCustomGrid();
  if (!Array.isArray(g.palette) || g.palette.length < 1 || g.palette.length > MAX_GRID_COLORS || !g.palette.every(c => typeof c === 'string' && HEX.test(c))) return defaultCustomGrid();
  if (!Array.isArray(g.cells) || g.cells.length !== cellCount(g.kind, g.n)) return defaultCustomGrid();
  if (!g.cells.every(v => Number.isInteger(v) && v >= 0 && v <= g.palette.length)) return defaultCustomGrid();
  return g;
}
