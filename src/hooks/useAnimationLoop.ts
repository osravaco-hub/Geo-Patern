import { useEffect, useRef } from 'react';

/** true si la persona pidió menos movimiento en su sistema operativo o navegador. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Llama a `draw(segundos)` en cada fotograma mientras `active` sea true.
 * - `clock.current` acumula el tiempo de animación (ya multiplicado por `speed`), así al pausar
 *   o cambiar la velocidad la animación continúa desde donde estaba, sin saltos.
 * - Se pausa sola con la pestaña oculta y no corre si se pidió reducir el movimiento.
 * - Limita los fotogramas por segundo y los baja si el dibujo tarda mucho (celulares modestos).
 */
export function useAnimationLoop(
  active: boolean,
  speed: number,
  clock: { current: number },
  draw: (seconds: number) => void,
  fps = 30,
) {
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    if (!active || prefersReducedMotion()) return;
    let raf = 0;
    let prev = performance.now();
    let last = 0;
    let cost = 0; // promedio de lo que tarda cada dibujo, en ms
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) { prev = now; return; }
      if (now - last < Math.max(1000 / fps, cost * 1.3)) return;
      last = now;
      const dt = Math.min(0.1, (now - prev) / 1000); // un tirón largo no hace saltar la animación
      prev = now;
      clock.current += dt * speedRef.current;
      const t0 = performance.now();
      drawRef.current(clock.current);
      cost = cost * 0.8 + (performance.now() - t0) * 0.2;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, fps, clock]);
}
