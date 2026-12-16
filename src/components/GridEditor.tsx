import { useEffect, useRef, useState } from 'react';
import { Plus, X, Undo2, Redo2, Eraser, PaintBucket, Trash2 } from 'lucide-react';
import {
  CustomGrid, GridKind, GRID_KINDS, GRID_SIZE, MAX_GRID_COLORS, Symmetry,
  gridGeometry, gridBounds, resizeGrid, emptyGrid, removePaletteColor, symmetryAvailable, symmetryOrbit,
} from '../lib/customGrid';
import { useI18n } from '../i18n';

const KIND_ICON: Record<GridKind, string> = { square: '▦', triangle: '△', hex: '⬡', diamond: '◇' };
const SYMS: Symmetry[] = ['none', 'h', 'v', 'hv', 'rot'];
const SYM_ICON: Record<Symmetry, string> = { none: '—', h: '↔', v: '↕', hv: '✛', rot: '⟳' };
const SUGGESTED = ['#61DAD8', '#E5007D', '#FFED00', '#00A0E4', '#FFFFFF', '#7F7D7D', '#282828'];

interface Props {
  grid: CustomGrid;
  bg: string; // color de fondo de la imagen ('transparent' si no tiene)
  onChange: (g: CustomGrid) => void;
}

const btn = 'h-11 rounded-xl border text-lg flex items-center justify-center transition disabled:opacity-40 disabled:cursor-not-allowed';
const idle = 'border-text/70 text-text hover:border-accent';
const on = 'border-accent bg-accent text-accent-text';

// Editor para pintar la baldosa: se toca o se arrastra sobre las casillas y el diseño se repite en toda la imagen.
export default function GridEditor({ grid, bg, onChange }: Props) {
  const { t } = useI18n();
  const [tool, setTool] = useState(1); // 0 = borrar, 1…n = color de la paleta
  const [sym, setSym] = useState<Symmetry>('none');
  const svgRef = useRef<SVGSVGElement>(null);
  const cellsRef = useRef(grid.cells); // copia síncrona para pintar mientras se arrastra
  const past = useRef<number[][]>([]);
  const future = useRef<number[][]>([]);
  const stroke = useRef<{ start: number[]; recorded: boolean } | null>(null);

  useEffect(() => { cellsRef.current = grid.cells; }, [grid.cells]);
  // Si cambia el tipo o el tamaño de la rejilla, el historial ya no sirve
  useEffect(() => { past.current = []; future.current = []; }, [grid.kind, grid.n]);

  const color = Math.min(tool, grid.palette.length);
  const symActive: Symmetry = symmetryAvailable(grid.kind, grid.n, sym) ? sym : 'none';
  const geo = gridGeometry(grid.kind, grid.n);
  const b = gridBounds(grid.kind, grid.n);
  const pad = 0.12;
  const view = `${b.x0 - pad} ${b.y0 - pad} ${b.x1 - b.x0 + pad * 2} ${b.y1 - b.y0 + pad * 2}`;

  const commit = (cells: number[]) => { cellsRef.current = cells; onChange({ ...grid, cells }); };

  const paint = (i: number) => {
    if (i < 0 || !stroke.current) return;
    const cur = cellsRef.current;
    let next: number[] | null = null;
    for (const j of symmetryOrbit(grid.kind, grid.n, i, symActive)) {
      if (cur[j] !== color) { next ??= [...cur]; next[j] = color; }
    }
    if (!next) return;
    if (!stroke.current.recorded) { // un trazo completo se deshace de una sola vez
      past.current.push(stroke.current.start);
      if (past.current.length > 60) past.current.shift();
      future.current = [];
      stroke.current.recorded = true;
    }
    commit(next);
  };

  const cellAt = (e: React.PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-cell]');
    return el && svgRef.current?.contains(el) ? Number(el.getAttribute('data-cell')) : -1;
  };
  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    stroke.current = { start: cellsRef.current, recorded: false };
    paint(cellAt(e));
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => { if (stroke.current) paint(cellAt(e)); };
  const onUp = () => { stroke.current = null; };

  const undo = () => { const prev = past.current.pop(); if (prev) { future.current.push(cellsRef.current); commit(prev); } };
  const redo = () => { const next = future.current.pop(); if (next) { past.current.push(cellsRef.current); commit(next); } };
  const record = (cells: number[]) => { past.current.push(cellsRef.current); future.current = []; commit(cells); };
  const fillAll = () => record(new Array(grid.cells.length).fill(color));
  const clearAll = () => record(new Array(grid.cells.length).fill(0));

  const changeKind = (kind: GridKind) => { if (kind !== grid.kind) onChange(emptyGrid(kind, GRID_SIZE[kind].def, grid.palette)); };
  const range = GRID_SIZE[grid.kind];
  const pct = ((grid.n - range.min) / (range.max - range.min)) * 100;

  const setPaletteColor = (c: string) => onChange({ ...grid, palette: grid.palette.map((p, i) => (i === color - 1 ? c : p)) });
  const addColor = () => {
    if (grid.palette.length >= MAX_GRID_COLORS) return;
    const next = SUGGESTED.find(c => !grid.palette.map(p => p.toUpperCase()).includes(c)) ?? '#FFFFFF';
    onChange({ ...grid, palette: [...grid.palette, next] });
    setTool(grid.palette.length + 1);
  };
  const removeColor = () => { if (grid.palette.length > 1 && color > 0) onChange(removePaletteColor(grid, color - 1)); };

  const canvasBg = bg === 'transparent' ? '#3a3a3a' : bg;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-2" role="group" aria-label={t('grid.kind')}>
        {GRID_KINDS.map(k => (
          <button key={k} onClick={() => changeKind(k)} aria-pressed={grid.kind === k} title={t(`grid.kind.${k}` as const)}
            className={`${btn} flex-col h-[62px] text-sm ${grid.kind === k ? on : idle}`}>
            <span className="text-2xl leading-none">{KIND_ICON[k]}</span>
            <span>{t(`grid.kind.${k}` as const)}</span>
          </button>
        ))}
      </div>

      <svg ref={svgRef} viewBox={view} role="img" aria-label={t('grid.canvas')}
        className="w-full max-w-[460px] mx-auto block rounded-xl border border-text/40 select-none"
        style={{ background: canvasBg, touchAction: 'none', cursor: 'crosshair' }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        {geo.polys.map((p, i) => {
          const v = grid.cells[i];
          let pts = ''; for (let j = 0; j < p.length; j += 2) pts += `${p[j]},${p[j + 1]} `;
          return <polygon key={i} data-cell={i} points={pts} fill={v ? grid.palette[v - 1] : 'transparent'}
            stroke="rgba(127,127,127,0.6)" strokeWidth={1} vectorEffect="non-scaling-stroke" />;
        })}
      </svg>
      <p className="text-sm text-text-secondary text-center">{t('grid.hint')}</p>

      <div className="space-y-2">
        <h4 className="text-sm uppercase tracking-wider text-text-secondary">{t('grid.colors')}</h4>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setTool(0)} aria-pressed={color === 0} aria-label={t('grid.erase')} title={t('grid.erase')}
            className={`${btn} w-11 ${color === 0 ? on : idle}`}><Eraser className="w-5 h-5" /></button>
          {grid.palette.map((c, i) => (
            <button key={i} onClick={() => setTool(i + 1)} aria-pressed={color === i + 1} aria-label={`${t('grid.color')} ${i + 1}`}
              className={`w-11 h-11 rounded-xl border-2 transition ${color === i + 1 ? 'border-accent ring-2 ring-accent/40' : 'border-text/40 hover:border-accent'}`}
              style={{ background: c }} />
          ))}
          {grid.palette.length < MAX_GRID_COLORS && (
            <button onClick={addColor} aria-label={t('grid.addColor')} title={t('grid.addColor')}
              className="w-11 h-11 flex items-center justify-center text-border hover:text-accent-ink transition"><Plus className="w-7 h-7" strokeWidth={1.2} /></button>
          )}
        </div>
        {color > 0 && (
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-base text-text cursor-pointer">
              <span className="block w-[54px] h-[34px] rounded-lg border border-border/40" style={{ background: grid.palette[color - 1] }} />
              <input type="color" className="sr-only" value={grid.palette[color - 1]} onChange={e => setPaletteColor(e.target.value.toUpperCase())} aria-label={t('grid.editColor')} />
              {t('grid.editColor')}
            </label>
            {grid.palette.length > 1 && (
              <button onClick={removeColor} className="ml-auto flex items-center gap-1 text-base text-text-secondary hover:text-accent-ink transition">
                <X className="w-4 h-4" />{t('grid.removeColor')}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <h4 className="text-sm uppercase tracking-wider text-text-secondary">{t('grid.sym')}</h4>
        <div className="grid grid-cols-5 gap-2" role="group" aria-label={t('grid.sym')}>
          {SYMS.map(s => (
            <button key={s} onClick={() => setSym(s)} disabled={!symmetryAvailable(grid.kind, grid.n, s)} aria-pressed={symActive === s}
              title={t(`grid.sym.${s}` as const)} aria-label={t(`grid.sym.${s}` as const)}
              className={`${btn} text-xl ${symActive === s ? on : idle}`}>{SYM_ICON[s]}</button>
          ))}
        </div>
      </div>

      <label className="grid grid-cols-[9.5rem_1fr_3rem] items-center gap-4">
        <span className="text-xl text-text">{t('grid.size')}</span>
        <input type="range" className="gp-range" min={range.min} max={range.max} step={range.step} value={grid.n}
          style={{ ['--pct' as string]: `${pct}%` }} aria-label={t('grid.size')}
          onChange={e => onChange(resizeGrid(grid, parseInt(e.target.value, 10)))} />
        <span className="text-lg text-text text-right">{grid.n}</span>
      </label>

      <div className="grid grid-cols-4 gap-2">
        <button onClick={undo} disabled={!past.current.length} aria-label={t('grid.undo')} title={t('grid.undo')} className={`${btn} ${idle}`}><Undo2 className="w-5 h-5" /></button>
        <button onClick={redo} disabled={!future.current.length} aria-label={t('grid.redo')} title={t('grid.redo')} className={`${btn} ${idle}`}><Redo2 className="w-5 h-5" /></button>
        <button onClick={fillAll} aria-label={t('grid.fill')} title={t('grid.fill')} className={`${btn} ${idle}`}><PaintBucket className="w-5 h-5" /></button>
        <button onClick={clearAll} aria-label={t('grid.clear')} title={t('grid.clear')} className={`${btn} ${idle}`}><Trash2 className="w-5 h-5" /></button>
      </div>
    </div>
  );
}
