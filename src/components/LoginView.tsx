import { useState } from 'react';
import { Eye, ArrowLeft } from 'lucide-react';
import type { Locale } from '../types';

interface Props {
  locale: Locale;
  onAuthenticated: (email: string) => void;
  onToggleLocale: () => void;
}

export function LoginView({ locale, onAuthenticated, onToggleLocale }: Props) {
  const [email, setEmail] = useState('admin@raqeeb.local');
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || password.length < 4) {
      setError(
        locale === 'ar'
          ? 'يرجى إدخال بريد إلكتروني وكلمة مرور صحيحة (admin@raqeeb.local / demo1234).'
          : 'Enter valid credentials (admin@raqeeb.local / demo1234).'
      );
      return;
    }
    setError(null);
    onAuthenticated(email.trim());
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0B0F17] p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-sky-600/15 text-sky-500 flex items-center justify-center">
              <Eye className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-slate-900 dark:text-white">
              {locale === 'ar' ? 'رقيب' : 'Raqeeb'}
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleLocale}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            {locale === 'ar' ? 'English' : 'العربية'}
          </button>
        </div>

        <h1 className="mt-6 text-xl font-bold text-slate-900 dark:text-white">
          {locale === 'ar' ? 'تسجيل الدخول إلى لوحة المراقبة' : 'Sign in to Surveillance Console'}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          {locale === 'ar'
            ? 'حوّل هواتف العائلة القديمة إلى كاميرات مراقبة ذكية بدون شراء أجهزة إضافية.'
            : 'Turn spare family phones into smart home security cameras with zero extra hardware.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}
            </label>
            <input
              id="login-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
          </div>

          <div>
            <label htmlFor="login-pass" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {locale === 'ar' ? 'كلمة المرور' : 'Password'}
            </label>
            <input
              id="login-pass"
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-500 px-4 py-2.5 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            <span>{locale === 'ar' ? 'دخول وتشغيل الكاميرات' : 'Sign in & Launch Cameras'}</span>
            <ArrowLeft className={`w-4 h-4 ${locale === 'en' ? 'rotate-180' : ''}`} />
          </button>
        </form>

        <p className="mt-5 text-[11px] text-center text-slate-500 dark:text-slate-400 font-mono">
          admin@raqeeb.local / demo1234
        </p>
      </div>
    </div>
  );
}
