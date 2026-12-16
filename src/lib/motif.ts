// Motivo propio (Pro): una imagen SVG o PNG que se repite por toda la imagen.
// Todo se procesa en el navegador: el archivo no se sube a ningún servidor.
// La imagen se normaliza a un PNG recortado (máx. 1024 px de lado) que es lo que se guarda y se dibuja.

export interface Motif { src: string; w: number; h: number } // src = PNG en data URL; w y h en píxeles

export const MOTIF_MAX_BYTES = 1024 * 1024; // límite del archivo que se carga
const MAX_SIDE = 1024;
const MAX_DATA_URL = 800_000; // para que el diseño quepa en el almacenamiento del navegador
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export type MotifErrorCode = 'too_big' | 'bad_type' | 'bad_svg' | 'read' | 'empty';
export class MotifError extends Error {
  constructor(public code: MotifErrorCode) { super(code); }
}

type Drawable = any; // HTMLImageElement o canvas
let makeCanvas = (w: number, h: number): any => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** Solo para pruebas fuera del navegador. */
export const setCanvasFactory = (f: (w: number, h: number) => any) => { makeCanvas = f; };

const cache = new Map<string, Drawable>();
const tints = new Map<string, Drawable>();
function remember(src: string, img: Drawable) {
  cache.set(src, img);
  if (cache.size > 12) { // no acumular imágenes sin límite
    const oldest = cache.keys().next().value as string;
    cache.delete(oldest);
    for (const k of [...tints.keys()]) if (k.startsWith(`${oldest}|`)) tints.delete(k);
  }
}
/** Solo para pruebas fuera del navegador. */
export const setMotifImage = remember;

/** Comprueba lo que viene guardado: solo se acepta un PNG en data URL de tamaño razonable. */
export function validMotif(m: unknown): Motif | null {
  const x = m as Partial<Motif> | null | undefined;
  if (!x || typeof x.src !== 'string' || !x.src.startsWith('data:image/png;base64,') || x.src.length > 2_000_000) return null;
  if (!Number.isInteger(x.w) || !Number.isInteger(x.h) || x.w! < 1 || x.h! < 1 || x.w! > 4096 || x.h! > 4096) return null;
  if (!/^[A-Za-z0-9+/=]+$/.test(x.src.slice(22))) return null;
  return x as Motif;
}

/** Imagen lista para dibujar (null si aún no se decodificó). Con `tint`, todas las zonas opacas toman ese color. */
export function getMotifImage(src: string, tint?: string | null): Drawable | null {
  const base = cache.get(src);
  if (!base) return null;
  if (!tint) return base;
  const key = `${src}|${tint}`;
  let t = tints.get(key);
  if (!t) {
    const w = base.naturalWidth || base.width, h = base.naturalHeight || base.height;
    t = makeCanvas(w, h);
    const c = t.getContext('2d');
    c.drawImage(base, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = tint;
    c.fillRect(0, 0, w, h);
    tints.set(key, t);
  }
  return t;
}

/** Decodifica una imagen guardada para que el motor pueda dibujarla. */
export function loadMotif(src: string): Promise<boolean> {
  if (cache.has(src)) return Promise.resolve(true);
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => { remember(src, img); resolve(true); };
    img.onerror = () => resolve(false);
    img.src = src;
  });
}

/** PNG (data URL) para incrustar en el SVG exportado; con `tint` ya va recoloreado. */
export function motifDataUrl(src: string, tint?: string | null): string | null {
  if (!tint) return src;
  const c = getMotifImage(src, tint);
  return c?.toDataURL ? c.toDataURL('image/png') : null;
}

// ─── Importación ──────────────────────────────────────────
function sanitizeSvg(text: string): { markup: string; w: number; h: number } {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const root = doc.documentElement;
  if (doc.querySelector('parsererror') || root.localName !== 'svg') throw new MotifError('bad_svg');
  // Fuera lo que podría ejecutar código o cargar algo externo (la imagen se dibuja igual, pero así el archivo queda limpio)
  doc.querySelectorAll('script, foreignObject, iframe, object, embed, audio, video, canvas, link, meta, animate, set, animateMotion, animateTransform')
    .forEach(n => n.remove());
  doc.querySelectorAll('style').forEach(s => {
    s.textContent = (s.textContent ?? '').replace(/@import[^;]*;?/gi, '').replace(/url\(\s*(['"]?)(?!#|data:image\/)[^)]*\1\s*\)/gi, 'none');
  });
  doc.querySelectorAll('*').forEach(el => {
    for (const a of Array.from(el.attributes)) {
      const name = a.name.toLowerCase(), v = a.value.trim().toLowerCase();
      if (name.startsWith('on')) el.removeAttribute(a.name);
      else if ((name === 'href' || name === 'xlink:href') && !(v.startsWith('#') || v.startsWith('data:image/'))) el.removeAttribute(a.name);
      else if (name === 'style' && /url\(/.test(v) && !/url\(\s*['"]?#/.test(v)) el.removeAttribute(a.name);
    }
  });
  const vb = root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  const wAttr = root.getAttribute('width') ?? '', hAttr = root.getAttribute('height') ?? '';
  let w = parseFloat(wAttr), h = parseFloat(hAttr);
  if ((!isFinite(w) || !isFinite(h) || /%/.test(wAttr + hAttr)) && vb && vb.length === 4 && vb[2] > 0 && vb[3] > 0) { w = vb[2]; h = vb[3]; }
  if (!isFinite(w) || !isFinite(h) || w <= 0 || h <= 0) throw new MotifError('bad_svg');
  root.setAttribute('width', String(w));
  root.setAttribute('height', String(h));
  if (!vb) root.setAttribute('viewBox', `0 0 ${w} ${h}`);
  if (!root.getAttribute('xmlns')) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  return { markup: new XMLSerializer().serializeToString(doc), w, h };
}

function decode(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new MotifError('read'));
    img.src = url;
  });
}

/** Valida el archivo por su contenido (no por la extensión), lo limpia y lo convierte en un motivo recortado. */
export async function importMotifFile(file: File): Promise<Motif> {
  if (file.size > MOTIF_MAX_BYTES) throw new MotifError('too_big');
  let buf: Uint8Array;
  try { buf = new Uint8Array(await file.arrayBuffer()); } catch { throw new MotifError('read'); }

  let url: string, natW = 0, natH = 0, isSvg = false, objectUrl: string | null = null;
  if (PNG_SIGNATURE.every((b, i) => buf[i] === b)) {
    objectUrl = URL.createObjectURL(new Blob([file], { type: 'image/png' }));
    url = objectUrl;
  } else {
    const text = new TextDecoder('utf-8').decode(buf);
    if (!/^\s*(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?<svg[\s>]/i.test(text)) throw new MotifError('bad_type');
    const clean = sanitizeSvg(text);
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(clean.markup)}`;
    natW = clean.w; natH = clean.h; isSvg = true;
  }

  try {
    const img = await decode(url);
    if (!isSvg) { natW = img.naturalWidth; natH = img.naturalHeight; }
    if (!natW || !natH) throw new MotifError('read');
    // El SVG se dibuja grande (queda nítido al exportar en alta); el PNG se reduce solo si pasa de 1024 px
    let side = isSvg ? MAX_SIDE : Math.min(MAX_SIDE, Math.max(natW, natH));
    for (let attempt = 0; attempt < 4; attempt++) {
      const k = side / Math.max(natW, natH);
      const tw = Math.max(1, Math.round(natW * k)), th = Math.max(1, Math.round(natH * k));
      const c = makeCanvas(tw, th);
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, tw, th);
      // Recorta los márgenes transparentes para que el espacio entre motivos sea el que se elige
      const data = ctx.getImageData(0, 0, tw, th).data;
      let x0 = tw, y0 = th, x1 = -1, y1 = -1;
      for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
        if (data[(y * tw + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 < 0) throw new MotifError('empty');
      const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
      const out = makeCanvas(cw, ch);
      out.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
      const src: string = out.toDataURL('image/png');
      if (src.length <= MAX_DATA_URL || attempt === 3) {
        if (src.length > 2_000_000) throw new MotifError('too_big');
        remember(src, out);
        return { src, w: cw, h: ch };
      }
      side = Math.round(side * 0.7); // pesa demasiado para guardarse: se reduce y se vuelve a intentar
    }
    throw new MotifError('too_big');
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
