import { useState, useCallback, useRef } from 'react';
import { Play, Pause, RotateCcw, Video } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { PatternConfig, defaultConfig, PatternId, PATTERN_DEFINITIONS, generateSVG } from '../lib/patterns';
import {
  LOCKING_ENABLED, MAX_PALETTE_COLORS, MAX_PINS, getUserTier, canDownload,
  getRemainingDownloads, recordDownload,
} from '../lib/userTier';
import { CanvasRatio, ExportFormat, ExportResolution, RATIOS, exportPattern, triggerDownload, ratioDims, svgToCss, copyText } from '../lib/export';
import { getPatternParams, randomizeExtras, supportsPins } from '../lib/patternParams';
import { SavedPattern, savePattern } from '../lib/savedPatterns';
import { randomGrid, resolveGrid } from '../lib/customGrid';
import Header from '../components/Header';
import EditorCanvas from '../components/EditorCanvas';
import ViewModeMenu from '../components/ViewModeMenu';
import Footer from '../components/Footer';
import FeedbackModal from '../components/FeedbackModal';
import { PBRViewMode } from '../lib/pbrMaps';
import EditorPanel from '../components/EditorPanel';
import EditorActions from '../components/EditorActions';
import UpsellModal from '../components/UpsellModal';
import PricingModal from '../components/PricingModal';
import { useUserContext } from '../context/UserContext';
import { useI18n } from '../i18n';
import { prefersReducedMotion } from '../hooks/useAnimationLoop';
import { pickVideoFormat, recordAnimation } from '../lib/recordVideo';
import { LOOP_SECONDS } from '../lib/patternDraw';

interface GeneratorProps {
  initialPattern?: PatternId;
  initialSaved?: SavedPattern | null;
  onHome?: () => void;
  onNavigateDashboard: () => void;
  onNavigateSaved?: () => void;
}

const baseConfig = (type: PatternId): PatternConfig => ({ ...defaultConfig, type });
const rand = (min: number, max: number, step = 1) => Math.round((min + Math.random() * (max - min)) / step) * step;

export default function Generator({ initialPattern, initialSaved, onHome, onNavigateDashboard, onNavigateSaved }: GeneratorProps) {
  const { t, locale } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { user, registerDownload } = useUserContext();
  const startType = initialSaved?.config.type ?? initialPattern ?? defaultConfig.type;
  const [config, setConfig] = useState<PatternConfig>(initialSaved?.config ?? baseConfig(startType));
  const [seed, setSeed] = useState(initialSaved?.seed ?? 42);
  const [ratio, setRatio] = useState<CanvasRatio>(initialSaved?.ratio ?? '1:1');
  const [showUpsell, setShowUpsell] = useState(false);
  const [showPlans, setShowPlans] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [upsellFeature, setUpsellFeature] = useState('');
  const [justSaved, setJustSaved] = useState(false);
  const [pinMode, setPinMode] = useState(false);
  const [viewMode, setViewMode] = useState<PBRViewMode>('color');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [selPin, setSelPin] = useState<number | null>(null);
  // Animación: `clock` guarda el instante en el que está (0 = diseño base); la descarga usa ese mismo fotograma
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const clock = useRef(0);
  const canAnimate = !prefersReducedMotion();
  const [videoLoops, setVideoLoops] = useState(1); // el video dura vueltas completas del loop, así se repite sin cortes
  const [recording, setRecording] = useState<number | null>(null); // progreso 0-1 mientras se graba
  const videoFormat = pickVideoFormat();
  const loopSeconds = LOOP_SECONDS / speed; // lo que dura una vuelta con la velocidad elegida
  const loopOptions = [1, 2, 3].filter(n => n === 1 || n * loopSeconds <= 30);
  const loops = loopOptions.includes(videoLoops) ? videoLoops : 1;
  const [frameTick, setFrameTick] = useState(0); // fuerza un redibujo del lienzo al volver al inicio

  const tier = LOCKING_ENABLED ? getUserTier(user) : 'pro';
  const maxColors = MAX_PALETTE_COLORS[tier];
  const maxPins = MAX_PINS[tier];
  const pinsAvailable = supportsPins(config.type);
  const title = t(`pattern.${config.type}` as const);
  const askPro = useCallback((feature: string) => { setUpsellFeature(feature); setShowUpsell(true); }, []);

  const setPalette = (colors: string[]) => setConfig(p => ({ ...p, colors, color: colors[0] }));

  const handleRandom = () => {
    const keys = getPatternParams(config.type);
    setSeed(Math.floor(Math.random() * 100000));
    setConfig(p => ({
      ...p,
      params: randomizeExtras(config.type),
      ...(keys.includes('scale') && { scale: rand(0.6, 1.8, 0.1) }),
      ...(keys.includes('rotation') && { rotation: rand(0, 355, 5) }),
      ...(keys.includes('quantity') && { quantity: rand(40, 100, 5) }),
      ...(keys.includes('strokeWidth') && { strokeWidth: rand(1, 6, 0.5) }),
      ...(keys.includes('distortion') && { distortion: rand(10, 70) }),
      ...(p.type === 'customGrid' && { custom: randomGrid(resolveGrid(p.custom)) }),
    }));
  };

  const restartAnimation = () => { clock.current = 0; setFrameTick(n => n + 1); };
  const handleReset = () => { setConfig(baseConfig(config.type)); setSeed(42); setRatio('1:1'); setPinMode(false); setSelPin(null); setPlaying(false); clock.current = 0; };

  const handleSave = () => {
    const n = t(`pattern.${config.type}` as const);
    if (savePattern(`${n} · ${new Date().toLocaleDateString(locale)}`, config, seed, ratio)) {
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    } else {
      setNotice(t('gen.saveFail')); setTimeout(() => setNotice(''), 6000); // normalmente: el navegador se quedó sin espacio
    }
  };

  const handleDownload = async (format: ExportFormat, resolution: ExportResolution) => {
    if (LOCKING_ENABLED && !canDownload(tier, user.downloadsToday)) return askPro(t('gen.moreDownloads'));
    setNotice('');
    setBusy(true);
    await new Promise(r => setTimeout(r, 30));
    const res = await exportPattern({ config, format, resolution, ratio, seed, tier, time: clock.current });
    setBusy(false);
    if (!res.success || !res.dataUrl || !res.filename) {
      if (res.errorCode === 'pro_only') askPro(t('gen.res4k'));
      else { setNotice(t('gen.exportFail')); setTimeout(() => setNotice(''), 5000); }
      return;
    }
    triggerDownload(res.dataUrl, res.filename);
    registerDownload();
  };

  const handleVideo = async () => {
    if (recording !== null || !videoFormat) return;
    if (LOCKING_ENABLED && !canDownload(tier, user.downloadsToday)) return askPro(t('gen.moreDownloads'));
    setNotice(''); setRecording(0);
    try {
      const { width, height } = ratioDims(ratio, tier === 'pro' ? 1080 : 720);
      const { blob, ext } = await recordAnimation({
        config, seed, width, height, startTime: clock.current, speed, seconds: loops * loopSeconds, onProgress: setRecording,
      });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `geopattern-${config.type}-${ratio.replace(':', 'x')}-${seed}.${ext}`);
      registerDownload();
    } catch {
      setNotice(t('gen.videoFail')); setTimeout(() => setNotice(''), 5000);
    } finally {
      setRecording(null);
    }
  };

  const handleCopy = async (kind: 'svg' | 'css'): Promise<string> => {
    const { width, height } = ratioDims(ratio, 1000);
    const svg = generateSVG(width, height, config, seed, false, clock.current);
    if (kind === 'css' && svg.length > 250_000) return t('gen.cssTooHeavy');
    const ok = await copyText(kind === 'svg' ? svg : svgToCss(svg));
    return ok ? t('gen.copied', { kind: kind.toUpperCase() }) : t('gen.copyFail');
  };

  return (
    <div className="min-h-screen bg-background text-text transition-colors duration-300">
      <Header theme={theme} onToggleTheme={toggleTheme} user={user}
        onNavigateDashboard={onNavigateDashboard} onNavigateSaved={onNavigateSaved} onHome={onHome} onPlans={() => setShowPlans(true)} />

      <main className="grid grid-cols-1 lg:grid-cols-2 items-start gap-x-4 lg:gap-x-8 px-4 sm:px-6 py-6">
        {/* Columna izquierda: Canvas + controles superiores */}
        <aside className="relative lg:sticky lg:top-[76px] lg:max-h-[calc(100vh-90px)] lg:overflow-y-auto space-y-4">
          {/* Barra de ratio + ViewMode */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-2xl uppercase mr-2">{t('gen.ratio')}</span>
            {(Object.keys(RATIOS) as CanvasRatio[]).map(r => (
              <button key={r} onClick={() => { setRatio(r); setSeed(s => s + 1); }} aria-pressed={ratio === r}
                className={`h-11 px-4 rounded-lg border text-xl transition ${ratio === r ? 'bg-accent text-accent-text border-accent' : 'border-text/70 hover:border-accent'}`}>{r}</button>
            ))}
            <ViewModeMenu value={viewMode} onChange={setViewMode} />
          </div>

          {/* Canvas - sticky en desktop */}
          <div className="sticky top-[76px] z-20 py-2 lg:static lg:z-auto lg:py-0">
            <EditorCanvas config={config} seed={seed} ratio={ratio} viewMode={viewMode}
              pinMode={pinMode && pinsAvailable} selectedPin={selPin}
              playing={playing} speed={speed} clock={clock} redraw={frameTick}
              maxPins={maxPins} onPinLimit={() => { if (tier !== 'pro') askPro(t('gen.morePins')); }}
              onPinsChange={pins => setConfig(p => ({ ...p, pins }))} onSelectPin={setSelPin} />
          </div>

          {/* Pines (solo en los patrones que los soportan, en la vista de color) */}
          {pinsAvailable && viewMode === 'color' && (
            <div className="space-y-1">
              <button onClick={() => { setPinMode(m => !m); setSelPin(null); }} aria-pressed={pinMode}
                className={`w-full h-11 rounded-xl border text-lg transition ${pinMode ? 'bg-accent text-accent-text border-accent' : 'border-text/70 text-text hover:border-accent'}`}>
                {pinMode ? t('gen.pinsActive') : (config.pins?.length ?? 0) > 0 ? t('gen.pinsCount', { n: config.pins!.length }) : t('gen.pins')}
              </button>
              {pinMode && <p className="text-sm text-text-secondary text-center">{t('gen.pinsHint')}</p>}
            </div>
          )}

          {/* Animación: Play/Pausa, volver al inicio y velocidad (solo en la vista de color) */}
          {viewMode === 'color' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <button onClick={() => setPlaying(p => !p)} disabled={!canAnimate} aria-pressed={playing}
                  title={canAnimate ? undefined : t('gen.reducedMotion')}
                  className={`flex-1 h-11 rounded-xl border text-lg flex items-center justify-center gap-2 transition disabled:opacity-50 ${playing ? 'bg-accent text-accent-text border-accent' : 'border-text/70 text-text hover:border-accent'}`}>
                  {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  {playing ? t('gen.pause') : t('gen.play')}
                </button>
                <button onClick={restartAnimation} disabled={!canAnimate} aria-label={t('gen.restartAnim')} title={t('gen.restartAnim')}
                  className="w-11 h-11 rounded-xl border border-text/70 text-text hover:border-accent flex items-center justify-center transition disabled:opacity-50">
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
              {canAnimate ? (
                <>
                  <label className="flex items-center gap-3 text-base text-text-secondary">
                    <span className="shrink-0">{t('gen.speed', { n: speed.toFixed(2).replace(/\.?0+$/, '') })}</span>
                    <input type="range" min={0.25} max={3} step={0.25} value={speed} onChange={e => setSpeed(Number(e.target.value))}
                      className="w-full accent-[var(--color-accent)]" aria-label={t('gen.speedLabel')} />
                  </label>
                  <p className="text-sm text-text-secondary text-center">{t('gen.animNote')}</p>
                  {/* Descargar la animación como video */}
                  <div className="flex items-center gap-2">
                    <select value={loops} onChange={e => setVideoLoops(Number(e.target.value))} disabled={recording !== null}
                      aria-label={t('gen.videoLength')}
                      className="h-11 rounded-xl border border-text/70 bg-background text-text px-3 text-lg">
                      {loopOptions.map(n => <option key={n} value={n}>{t('gen.loopOption', { n, s: (n * loopSeconds).toFixed(1).replace(/\.0$/, '') })}</option>)}
                    </select>
                    <button onClick={handleVideo} disabled={recording !== null || !videoFormat}
                      className="flex-1 h-11 rounded-xl border border-text/70 text-text text-lg flex items-center justify-center gap-2 hover:border-accent transition disabled:opacity-50">
                      <Video className="w-5 h-5" />
                      {recording !== null ? t('gen.videoRecording', { n: Math.round(recording * 100) }) : t('gen.video', { ext: (videoFormat?.ext ?? 'mp4').toUpperCase() })}
                    </button>
                  </div>
                  <p className="text-sm text-text-secondary text-center">{videoFormat ? t('gen.videoHint') : t('gen.videoUnsupported')}</p>
                </>
              ) : (
                <p className="text-sm text-text-secondary text-center">{t('gen.reducedMotion')}</p>
              )}
            </div>
          )}

          {/* Vista previa mapa */}
          {viewMode !== 'color' && (
            <p className="text-sm text-text-secondary text-center">
              {t('gen.mapPreview')}
            </p>
          )}
        </aside>

        {/* Columna derecha: Panel de controles */}
        <section className="px-4 sm:px-10 py-6 lg:border-l lg:border-border lg:py-8">
          <EditorPanel title={title} pinMode={pinMode} selectedPin={selPin} onPinMode={on => { setPinMode(on); if (!on) setSelPin(null); }} config={config} maxColors={maxColors} maxPins={maxPins} saved={justSaved}
            onChange={setConfig} onPalette={setPalette}
            onColorLimit={() => askPro(t('gen.moreColors', { n: maxColors }))}
            motifLocked={tier !== 'pro'} onMotifLocked={() => askPro(t('motif.proFeature'))}
            onRandom={handleRandom} onReset={handleReset} onSave={handleSave} />
        </section>
      </main>

      {/* Acciones de exportación / descarga centradas antes del anuncio */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-6 border-t border-border mt-6">
        <EditorActions tier={tier} remaining={LOCKING_ENABLED ? getRemainingDownloads(tier, user.downloadsToday) : Infinity}
          onDownload={handleDownload} onLocked={askPro} onCopy={handleCopy} notice={notice} busy={busy} />
      </section>

      {/* BEGIN AADS AD UNIT 2462390 */}
      <div id="frame" className="mt-8 flex justify-center">
        <iframe data-aa='2462390' src='//acceptable.a-ads.com/2462390/?size=Adaptive'
          style={{ border: 0, padding: 0, width: '70%', height: 'auto', overflow: 'hidden', display: 'block', margin: 'auto' }}></iframe>
      </div>
      {/* END AADS AD UNIT 2462390 */}

      <Footer onOpenFeedback={() => setFeedbackOpen(true)} />
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />


      <UpsellModal isOpen={showUpsell} onClose={() => setShowUpsell(false)} feature={upsellFeature}
        onUpgrade={() => { setShowUpsell(false); setShowPlans(true); }} currentTier={user.tier} />
      <PricingModal isOpen={showPlans} onClose={() => setShowPlans(false)} currentTier={user.tier} />
    </div>
  );
}