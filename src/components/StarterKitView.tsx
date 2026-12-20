import { useEffect, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderArchive, Terminal } from 'lucide-react';
import type { Locale, StarterFileMeta } from '../types';

interface Props {
  locale: Locale;
}

export function StarterKitView({ locale }: Props) {
  const [files, setFiles] = useState<StarterFileMeta[]>([]);
  const [phaseFilter, setPhaseFilter] = useState<'all' | 'A' | 'B' | 'C' | 'docs'>('all');
  const [selectedPath, setSelectedPath] = useState<string>('README.md');
  const [selectedContent, setSelectedContent] = useState<string>('');
  const [selectedDesc, setSelectedDesc] = useState<string>('');
  const [loadingList, setLoadingList] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/starter-files')
      .then((r) => r.json())
      .then((data) => {
        setFiles(data.files ?? []);
        setLoadingList(false);
      })
      .catch(() => setLoadingList(false));
  }, []);

  useEffect(() => {
    if (!selectedPath) return;
    fetch(`/api/starter-file?path=${encodeURIComponent(selectedPath)}`)
      .then((r) => r.json())
      .then((data) => {
        setSelectedContent(data.content ?? '');
        setSelectedDesc(data.description ?? '');
      })
      .catch(() => setSelectedContent(''));
  }, [selectedPath]);

  const filteredFiles =
    phaseFilter === 'all' ? files : files.filter((f) => f.phase === phaseFilter);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(selectedContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-8">
      {/* Header + Primary ZIP Download CTA */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
            {locale === 'ar' ? 'المرحلة A · جاهز للتشغيل الفوري' : 'Phase A · Ready-to-Run Starter'}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {locale === 'ar' ? 'حزمة البدء الكاملة (raqeeb-starter.zip)' : 'Complete Starter Kit (raqeeb-starter.zip)'}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {locale === 'ar'
              ? 'ملف مضغوط يحتوي على مشروع Vite + Tailwind جاهز بدون TODO، مع setup.sh وsetup.ps1، وملفات P2P، وترحيلات SQL وسياسات RLS، والبيانات التجريبية.'
              : 'Full archive with zero-TODO Vite + Tailwind setup, setup.sh/setup.ps1 scripts, P2P mode, Supabase SQL migrations, RLS policies, and seed data.'}
          </p>
        </div>

        <a
          href="/api/download-starter"
          download="raqeeb-starter.zip"
          className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>{locale === 'ar' ? 'تحميل raqeeb-starter.zip' : 'Download raqeeb-starter.zip'}</span>
        </a>
      </div>

      {/* 5-Step Quick Start */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Terminal className="w-4 h-4 text-sky-500" />
          <span>{locale === 'ar' ? 'خطوات التشغيل الخمس (بعد فك الضغط)' : '5-Step Quick Start (after unzip)'}</span>
        </div>
        <ol className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-4 text-xs leading-relaxed">
          {[
            locale === 'ar' ? 'انسخ .env.example إلى .env واملأ مفاتيح Supabase' : 'Copy .env.example to .env and add Supabase keys',
            locale === 'ar' ? 'شغّل ./scripts/setup.sh أو setup.ps1' : 'Run ./scripts/setup.sh or setup.ps1',
            locale === 'ar' ? 'افتح http://localhost:5173 في المتصفح' : 'Open http://localhost:5173 in browser',
            locale === 'ar' ? 'سجّل الدخول: admin@raqeeb.local / demo1234' : 'Sign in: admin@raqeeb.local / demo1234',
            locale === 'ar' ? 'اضغط تشغيل لرؤية 3 كاميرات تعمل فوراً' : 'Press Start — 3 live demo cameras appear',
          ].map((step, idx) => (
            <li
              key={idx}
              className="rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3 text-slate-700 dark:text-slate-300"
            >
              <span className="font-mono text-sky-600 dark:text-sky-400 font-semibold block mb-1 tabular-nums">
                0{idx + 1}.
              </span>
              {step}
            </li>
          ))}
        </ol>
      </section>

      {/* Live File Explorer + Previewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <FolderArchive className="w-3.5 h-3.5 text-sky-500" />
              {locale === 'ar' ? `الملفات (${filteredFiles.length})` : `Files (${filteredFiles.length})`}
            </span>
            <div className="inline-flex items-center gap-0.5 rounded-md bg-slate-100 dark:bg-slate-900 p-0.5 text-[11px]">
              {(['all', 'A', 'B', 'C', 'docs'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPhaseFilter(p)}
                  className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                    phaseFilter === p
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {p === 'all' ? (locale === 'ar' ? 'الكل' : 'All') : p}
                </button>
              ))}
            </div>
          </div>

          <ul className="max-h-[480px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
            {loadingList ? (
              <li className="p-4 text-xs text-slate-400">
                {locale === 'ar' ? 'جاري تحميل قائمة الملفات...' : 'Loading files...'}
              </li>
            ) : (
              filteredFiles.map((f) => {
                const active = selectedPath === f.path;
                return (
                  <li key={f.path}>
                    <button
                      type="button"
                      onClick={() => setSelectedPath(f.path)}
                      className={`w-full text-start px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" />
                        <span className="font-mono text-[11px] truncate" dir="ltr">
                          {f.path}
                        </span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0 tabular-nums">
                        {f.phase}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>

        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 truncate" dir="ltr">
                raqeeb/{selectedPath}
              </p>
              {selectedDesc && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {selectedDesc}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? (locale === 'ar' ? 'تم النسخ' : 'Copied') : (locale === 'ar' ? 'نسخ' : 'Copy')}</span>
            </button>
          </div>
          <pre
            dir="ltr"
            className="max-h-[480px] overflow-auto bg-[#0B0F17] text-slate-200 p-4 text-xs leading-relaxed font-mono"
          >
            <code>{selectedContent}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
