import { useRef, useState } from 'react';
import { Upload, Lock, Trash2 } from 'lucide-react';
import { Motif, MotifError, importMotifFile } from '../lib/motif';
import { useI18n } from '../i18n';

interface Props {
  motif?: Motif;
  locked: boolean; // importar imágenes es de Pro
  onLocked: () => void;
  onChange: (m?: Motif) => void;
}

// Carga un SVG o PNG para repetirlo como patrón. Todo se procesa en el navegador.
export default function MotifImporter({ motif, locked, onLocked, onChange }: Props) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = () => { if (locked) onLocked(); else input.current?.click(); };

  const onFile = async (file?: File) => {
    if (!file) return;
    setError(''); setBusy(true);
    try {
      onChange(await importMotifFile(file));
    } catch (e) {
      const code = e instanceof MotifError ? e.code : 'read';
      setError(t(`motif.err.${code}` as const));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = ''; // permite volver a elegir el mismo archivo
    }
  };

  return (
    <div className="space-y-3">
      {motif && (
        <div className="flex items-center gap-4">
          <div className="w-24 h-24 shrink-0 rounded-xl border border-text/40 flex items-center justify-center overflow-hidden"
            style={{ backgroundImage: 'repeating-conic-gradient(rgba(127,127,127,.25) 0% 25%, transparent 0% 50%)', backgroundSize: '14px 14px' }}>
            <img src={motif.src} alt={t('motif.preview')} className="max-w-full max-h-full object-contain" />
          </div>
          <p className="text-base text-text-secondary">{t('motif.size', { w: motif.w, h: motif.h })}</p>
        </div>
      )}
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button onClick={pick} disabled={busy}
          className="h-[55px] rounded-xl border border-text/70 text-text text-xl flex items-center justify-center gap-2 hover:border-accent transition disabled:opacity-50">
          {locked ? <Lock className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
          {busy ? t('motif.loading') : locked ? t('motif.uploadPro') : motif ? t('motif.change') : t('motif.upload')}
        </button>
        {motif && (
          <button onClick={() => { setError(''); onChange(undefined); }} aria-label={t('motif.remove')} title={t('motif.remove')}
            className="w-[55px] h-[55px] rounded-xl border border-text/70 text-text hover:border-accent flex items-center justify-center transition">
            <Trash2 className="w-5 h-5" />
          </button>
        )}
      </div>
      <input ref={input} type="file" accept=".svg,.png,image/svg+xml,image/png" className="sr-only" aria-label={t('motif.upload')}
        onChange={e => onFile(e.target.files?.[0])} />
      {error && <p role="alert" className="text-base text-red-500">{error}</p>}
      <p className="text-sm text-text-secondary">{t('motif.hint')}</p>
    </div>
  );
}
