import { useCallback, useEffect, useRef } from 'react';
import { generatePattern, defaultConfig, PatternConfig, PatternId } from '../lib/patterns';
import { Theme } from '../hooks/useTheme';
import { useAnimationLoop } from '../hooks/useAnimationLoop';
import { useMotifLoaded } from '../hooks/useMotifLoaded';

interface Props {
  type: PatternId;
  theme: Theme;
  config?: PatternConfig; // si se pasa, se dibuja tal cual (patrones guardados)
  seed?: number;
  animate?: boolean; // true: el patrón se mueve (por ejemplo, mientras el mouse está encima)
}

// Dibuja la previsual solo cuando la tarjeta entra en pantalla. Con `animate` se mueve; al soltar, vuelve al diseño base.
export default function PatternPreview({ type, theme, config, seed = 42, animate = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0);
  const motifTick = useMotifLoaded(config?.motif?.src);

  const draw = useCallback((time: number) => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dark = theme === 'dark';
    const cfg: PatternConfig = config ?? {
      ...defaultConfig, type,
      color: dark ? '#FFFFFF' : '#282828',
      backgroundColor: dark ? '#282828' : '#FFFFFF',
    };
    generatePattern(ctx, canvas.width, canvas.height, cfg, seed, time);
  }, [type, theme, config, seed, motifTick]);

  // Dibujo fijo (cuando entra en pantalla o cambia algo)
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const io = new IntersectionObserver((entries) => {
      // Cualquier notificación "visible" basta (la primera puede ser un "no visible" anterior)
      if (entries.some(e => e.isIntersecting)) { draw(clock.current); io.disconnect(); }
    }, { rootMargin: '200px' });
    io.observe(canvas);
    return () => io.disconnect();
  }, [draw]);

  // Al dejar de animar, vuelve al diseño base (no se dibuja de más al montar: eso lo hace el observador)
  const wasAnimating = useRef(false);
  useEffect(() => {
    if (animate) { wasAnimating.current = true; return; }
    if (wasAnimating.current) { wasAnimating.current = false; clock.current = 0; draw(0); }
  }, [animate, draw]);

  useAnimationLoop(animate, 1, clock, draw);

  return <canvas ref={ref} width={400} height={300} className="w-full h-full block object-cover" />;
}
