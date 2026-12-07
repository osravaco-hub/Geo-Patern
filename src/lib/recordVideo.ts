// Descarga de la animación como video: se graba el lienzo en tiempo real con MediaRecorder.
// Formato: MP4 (H.264) si el navegador lo permite, porque es el que aceptan WhatsApp, Instagram, TikTok y los celulares;
// si no, WebM (VP9/VP8), que funciona bien en Chrome, Edge y Firefox.
import { PatternConfig, generatePattern } from './patterns';

export interface VideoFormat { mime: string; ext: 'mp4' | 'webm' }

const CANDIDATES: VideoFormat[] = [
  { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
  { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
  { mime: 'video/mp4', ext: 'mp4' },
  { mime: 'video/webm;codecs=vp9', ext: 'webm' },
  { mime: 'video/webm;codecs=vp8', ext: 'webm' },
  { mime: 'video/webm', ext: 'webm' },
];

/** El mejor formato de video que soporta este navegador (null si no puede grabar). */
export function pickVideoFormat(): VideoFormat | null {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return null;
  if (!HTMLCanvasElement.prototype.captureStream) return null;
  return CANDIDATES.find(c => MediaRecorder.isTypeSupported(c.mime)) ?? null;
}

export interface RecordParams {
  config: PatternConfig;
  seed: number;
  width: number;
  height: number;
  startTime: number; // el video empieza en el fotograma que se ve en pantalla
  speed: number;
  seconds: number;
  fps?: number;
  onProgress?: (fraction: number) => void;
}

export async function recordAnimation(p: RecordParams): Promise<{ blob: Blob; ext: 'mp4' | 'webm' }> {
  const format = pickVideoFormat();
  if (!format) throw new Error('unsupported');
  const fps = p.fps ?? 30;

  const canvas = document.createElement('canvas');
  canvas.width = p.width; canvas.height = p.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no_canvas');

  // El video no tiene transparencia: si el fondo es transparente, se dibuja sobre gris oscuro
  const transparent = !p.config.backgroundColor || p.config.backgroundColor === 'transparent';
  const layer = transparent ? document.createElement('canvas') : null;
  if (layer) { layer.width = p.width; layer.height = p.height; }
  const layerCtx = layer?.getContext('2d', { willReadFrequently: true }) ?? null;

  const frame = (time: number) => {
    if (layer && layerCtx) {
      generatePattern(layerCtx, p.width, p.height, p.config, p.seed, time);
      ctx.fillStyle = '#282828'; ctx.fillRect(0, 0, p.width, p.height);
      ctx.drawImage(layer, 0, 0);
    } else {
      generatePattern(ctx, p.width, p.height, p.config, p.seed, time);
    }
  };

  frame(p.startTime); // primer fotograma listo antes de empezar a grabar
  const stream = canvas.captureStream(fps);
  const bitrate = Math.round(p.width * p.height * fps * 0.15);
  const recorder = new MediaRecorder(stream, { mimeType: format.mime, videoBitsPerSecond: bitrate });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = () => reject(new Error('record_failed'));
  });

  recorder.start(250);
  const t0 = performance.now();
  await new Promise<void>(resolve => {
    const loop = (now: number) => {
      const elapsed = (now - t0) / 1000;
      if (elapsed >= p.seconds) { resolve(); return; }
      frame(p.startTime + elapsed * p.speed); // tiempo real: si el equipo es lento, se pierden cuadros pero no se frena el movimiento
      p.onProgress?.(elapsed / p.seconds);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  frame(p.startTime + p.seconds * p.speed);
  await new Promise(r => setTimeout(r, 120)); // deja entrar el último cuadro
  recorder.stop();
  stream.getTracks().forEach(t => t.stop());
  await stopped;
  p.onProgress?.(1);
  return { blob: new Blob(chunks, { type: format.mime.split(';')[0] }), ext: format.ext };
}
