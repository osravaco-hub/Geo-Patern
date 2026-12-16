import { useEffect, useState } from 'react';
import { loadMotif } from '../lib/motif';

/** Decodifica la imagen del motivo y avisa (con un número que cambia) para volver a dibujar cuando está lista. */
export function useMotifLoaded(src: string | undefined): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!src) return;
    let alive = true;
    loadMotif(src).then(ok => { if (alive && ok) setTick(n => n + 1); });
    return () => { alive = false; };
  }, [src]);
  return tick;
}
