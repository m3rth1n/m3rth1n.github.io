import React, { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { LANGS, useI18n } from '../i18n';

export default function LanguagePicker() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = LANGS.find(l => l.code === lang)!;

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={t.language}
        aria-expanded={open}
        className="h-11 min-w-11 px-2.5 flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 active:bg-slate-200 text-slate-800 font-bold text-sm cursor-pointer transition-colors"
      >
        <span className="text-lg leading-none">{current.flag}</span>
        <span className="uppercase text-xs font-black">{current.code}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-52 max-h-[75vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-2xl p-1.5">
          <p className="px-3 pt-1.5 pb-2 text-[11px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5" /> {t.language}
          </p>
          {LANGS.map(l => (
            <button
              key={l.code}
              type="button"
              onClick={() => { setLang(l.code); setOpen(false); }}
              className={`w-full h-12 px-3 flex items-center gap-3 rounded-xl text-left text-base cursor-pointer transition-colors ${
                l.code === lang ? 'bg-emerald-50 text-emerald-800 font-bold' : 'hover:bg-slate-100 text-slate-800'
              }`}
            >
              <span className="text-xl leading-none">{l.flag}</span>
              <span className="flex-1">{l.name}</span>
              {l.code === lang && <Check className="w-4 h-4 text-emerald-600" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
