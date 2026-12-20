import { useState } from 'react';
import { Eye, ArrowLeft, Database, UserPlus } from 'lucide-react';
import { isSupabaseReady } from '../supabase/client';
import { signIn, signUp } from '../supabase/auth';
import type { Locale } from '../types';

interface Props {
  locale: Locale;
  onAuthenticated: (email: string, mode: 'supabase' | 'demo') => void;
  onToggleLocale: () => void;
}

export function LoginView({ locale, onAuthenticated, onToggleLocale }: Props) {
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('admin@raqeeb.local');
  const [password, setPassword] = useState('demo1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!email.includes('@') || password.length < 6) {
      setError(
        locale === 'ar'
          ? 'يرجى إدخال بريد إلكتروني صحيح وكلمة مرور من 6 أحرف على الأقل.'
          : 'Please enter a valid email and a password of at least 6 characters.'
      );
      return;
    }

    if (!isSupabaseReady) {
      onAuthenticated(email.trim(), 'demo');
      return;
    }

    setLoading(true);
    try {
      if (authTab === 'signup') {
        if (!displayName.trim()) {
          setError(locale === 'ar' ? 'يرجى إدخال الاسم الكامل.' : 'Please enter your display name.');
          setLoading(false);
          return;
        }
        await signUp(email.trim(), password, displayName.trim());
        setSuccessMsg(
          locale === 'ar'
            ? 'تم إنشاء الحساب بنجاح. تحقق من بريدك الإلكتروني للتأكيد إن لزم.'
            : 'Account created. Check your email for confirmation if required.'
        );
        setAuthTab('signin');
      } else {
        const user = await signIn(email.trim(), password);
        onAuthenticated(user.email ?? email.trim(), 'supabase');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(
        locale === 'ar'
          ? `فشلت المصادقة عبر Supabase: ${msg}`
          : `Supabase authentication failed: ${msg}`
      );
    } finally {
      setLoading(false);
    }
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
          {authTab === 'signin'
            ? locale === 'ar' ? 'تسجيل الدخول إلى لوحة المراقبة' : 'Sign in to Surveillance Console'
            : locale === 'ar' ? 'إنشاء حساب عائلة جديد' : 'Create Family Account'}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          {isSupabaseReady
            ? locale === 'ar'
              ? 'متصل بمشروع Supabase السحابي للمصادقة ومزامنة الكاميرات.'
              : 'Connected to your Supabase project for auth and cloud sync.'
            : locale === 'ar'
              ? 'الوضع التجريبي المحلي مفعّل.'
              : 'Running in local demo mode.'}
        </p>

        {/* Auth Mode Tabs */}
        {isSupabaseReady && (
          <div className="mt-5 grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setAuthTab('signin');
                setError(null);
              }}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                authTab === 'signin'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {locale === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                setError(null);
              }}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                authTab === 'signup'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{locale === 'ar' ? 'حساب جديد' : 'Sign Up'}</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {authTab === 'signup' && isSupabaseReady && (
            <div>
              <label htmlFor="login-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {locale === 'ar' ? 'الاسم' : 'Display Name'}
              </label>
              <input
                id="login-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={locale === 'ar' ? 'مثال: أحمد علي' : 'e.g. Ahmed Ali'}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>
          )}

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

          {error && (
            <p className="text-xs text-red-500 leading-relaxed">{error}</p>
          )}
          {successMsg && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400 leading-relaxed">{successMsg}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 px-4 py-2.5 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            <span>
              {loading
                ? locale === 'ar' ? 'جاري التحقق...' : 'Authenticating...'
                : authTab === 'signup'
                  ? locale === 'ar' ? 'إنشاء الحساب' : 'Create Account'
                  : locale === 'ar' ? 'دخول وتشغيل الكاميرات' : 'Sign in & Launch Cameras'}
            </span>
            <ArrowLeft className={`w-4 h-4 ${locale === 'en' ? 'rotate-180' : ''}`} />
          </button>
        </form>

        {/* Backup Demo Mode Option */}
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => onAuthenticated('admin@raqeeb.local', 'demo')}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>
              {locale === 'ar' ? 'متابعة في الوضع التجريبي المحلي (Demo)' : 'Continue in Local Demo Mode'}
            </span>
          </button>
          <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 font-mono">
            admin@raqeeb.local / demo1234
          </p>
        </div>
      </div>
    </div>
  );
}
