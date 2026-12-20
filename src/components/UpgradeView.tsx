import { useState } from 'react';
import { Check, CreditCard, Shield, X } from 'lucide-react';
import { CURRENCY_RATES, formatPrice, SUBSCRIPTION_PLANS } from '../data/seed';
import type {
  BillingCycle,
  CurrencyCode,
  Locale,
  PaymentProvider,
  PlanDefinition,
  PlanId,
} from '../types';

interface Props {
  locale: Locale;
  activePlanId: PlanId;
  onPlanActivated: (planId: PlanId) => void;
}

export function UpgradeView({ locale, activePlanId, onPlanActivated }: Props) {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [provider, setProvider] = useState<PaymentProvider>('paddle');
  const [checkoutPlan, setCheckoutPlan] = useState<PlanDefinition | null>(null);
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [processing, setProcessing] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  const openCheckout = (plan: PlanDefinition) => {
    if (plan.id === 'free') {
      onPlanActivated('free');
      setCheckoutNotice(
        locale === 'ar'
          ? 'تم تحويل حسابك إلى الخطة المجانية (2 كاميرا كحد أقصى).'
          : 'Switched to Free plan (max 2 cameras).'
      );
      return;
    }
    setCheckoutNotice(null);
    setCheckoutPlan(plan);
  };

  const confirmCheckout = async () => {
    if (!checkoutPlan) return;
    setProcessing(true);
    try {
      const res = await fetch('/api/checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: checkoutPlan.id,
          billingCycle,
          provider,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout error');
      onPlanActivated(checkoutPlan.id);
      setCheckoutNotice(
        locale === 'ar'
          ? `تم تفعيل خطة "${checkoutPlan.nameAr}" بنجاح (${provider === 'paddle' ? 'Paddle MENA' : 'Stripe Test'}).`
          : `Activated "${checkoutPlan.nameEn}" plan (${provider === 'paddle' ? 'Paddle MENA' : 'Stripe Test'}).`
      );
      setCheckoutPlan(null);
    } catch {
      setCheckoutNotice(
        locale === 'ar' ? 'تعذّر إتمام المحاكاة. حاول مرة أخرى.' : 'Could not complete checkout simulation.'
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
            {locale === 'ar' ? 'المرحلة C · اشتراكات SaaS وبوابات الميزات' : 'Phase C · SaaS Billing & Feature Gates'}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {locale === 'ar' ? 'خطط الاشتراك والترقية' : 'Subscription Plans & Upgrade'}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {locale === 'ar'
              ? 'وفر 90% مقارنةً بـ Ring وNest: صفر تكلفة للأجهزة، و$4.99 شهرياً لعائلة كاملة.'
              : 'Save 90% vs Ring and Nest: $0 hardware cost and $4.99/mo for a full household.'}
          </p>
        </div>

        {/* Billing, Currency & Payment Provider Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                billingCycle === 'monthly'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {locale === 'ar' ? 'شهري' : 'Monthly'}
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                billingCycle === 'yearly'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {locale === 'ar' ? 'سنوي (وفر 20%)' : 'Yearly (Save 20%)'}
            </button>
          </div>

          <select
            aria-label={locale === 'ar' ? 'العملة' : 'Currency'}
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            {(Object.keys(CURRENCY_RATES) as CurrencyCode[]).map((code) => (
              <option key={code} value={code}>
                {locale === 'ar' ? CURRENCY_RATES[code].labelAr : CURRENCY_RATES[code].labelEn}
              </option>
            ))}
          </select>

          <select
            aria-label={locale === 'ar' ? 'بوابة الدفع' : 'Payment Provider'}
            value={provider}
            onChange={(e) => setProvider(e.target.value as PaymentProvider)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            <option value="paddle">
              {locale === 'ar' ? 'Paddle (يدعم اليمن وMENA)' : 'Paddle (MENA Supported)'}
            </option>
            <option value="stripe">
              {locale === 'ar' ? 'Stripe (دولي — Test)' : 'Stripe (Global Test)'}
            </option>
          </select>
        </div>
      </div>

      {checkoutNotice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-4">
          <span>{checkoutNotice}</span>
          <button
            type="button"
            onClick={() => setCheckoutNotice(null)}
            className="text-emerald-600 dark:text-emerald-400 hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = activePlanId === plan.id;
          const usdPrice = billingCycle === 'yearly' ? plan.yearlyUsd : plan.monthlyUsd;
          const periodLabel =
            billingCycle === 'yearly'
              ? locale === 'ar' ? '/ سنة' : '/ year'
              : locale === 'ar' ? '/ شهر' : '/ mo';

          return (
            <article
              key={plan.id}
              className={`flex flex-col justify-between rounded-xl border p-5 transition-colors bg-white dark:bg-[#111827] ${
                plan.popular
                  ? 'border-sky-500/70 dark:border-sky-500/60'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 text-base">
                    {locale === 'ar' ? plan.nameAr : plan.nameEn}
                  </span>
                  {plan.popular && (
                    <span className="text-[11px] font-medium text-sky-600 dark:text-sky-400 whitespace-nowrap">
                      {locale === 'ar' ? 'الأكثر شعبية' : 'Most Popular'}
                    </span>
                  )}
                </div>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 min-h-[2rem]">
                  {locale === 'ar' ? plan.taglineAr : plan.taglineEn}
                </p>

                <div className="mt-5 pb-5 border-b border-slate-100 dark:border-slate-800 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatPrice(usdPrice, currency)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{periodLabel}</span>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="tabular-nums">
                      {locale === 'ar' ? `حتى ${plan.maxCameras} كاميرات` : `Up to ${plan.maxCameras} cameras`}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="tabular-nums">
                      {locale === 'ar' ? `${plan.maxMembers} أفراد عائلة` : `${plan.maxMembers} family members`}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="tabular-nums">
                      {locale === 'ar'
                        ? `${plan.maxStorageGb}GB تخزين · ${plan.retentionDays} يوم احتفاظ`
                        : `${plan.maxStorageGb}GB storage · ${plan.retentionDays}d retention`}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>
                      {plan.mediamtxMode
                        ? locale === 'ar' ? 'وضع P2P + MediaMTX' : 'P2P + MediaMTX modes'
                        : locale === 'ar' ? 'وضع P2P فقط' : 'P2P mode only'}
                    </span>
                  </li>
                  {plan.aiDetection && (
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{locale === 'ar' ? 'كشف الأشخاص الذكي + API' : 'AI person detection + API'}</span>
                    </li>
                  )}
                  {plan.whiteLabel && (
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{locale === 'ar' ? 'هوية خاصة (White-Label)' : 'White-label branding'}</span>
                    </li>
                  )}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent}
                onClick={() => openCheckout(plan)}
                className={`mt-6 w-full rounded-lg px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isCurrent
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-default'
                    : plan.popular
                      ? 'bg-sky-600 hover:bg-sky-500 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {isCurrent
                  ? locale === 'ar' ? 'خطتك الحالية' : 'Current Plan'
                  : locale === 'ar' ? 'اشترك الآن' : 'Upgrade Now'}
              </button>
            </article>
          );
        })}
      </div>

      {/* Pricing Strategy Context */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {locale === 'ar' ? 'مقارنة التكلفة مع المنافسين (السنة الأولى)' : 'First-Year Cost Comparison'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5 text-start font-medium">{locale === 'ar' ? 'الخدمة' : 'Provider'}</th>
                <th className="py-3 px-5 text-start font-medium">{locale === 'ar' ? 'سعر الجهاز' : 'Hardware'}</th>
                <th className="py-3 px-5 text-start font-medium">{locale === 'ar' ? 'الاشتراك' : 'Subscription'}</th>
                <th className="py-3 px-5 text-start font-medium">{locale === 'ar' ? 'التكلفة السنوية' : 'Year 1 Total'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs font-mono tabular-nums">
              <tr>
                <td className="py-3 px-5 font-sans font-medium text-slate-800 dark:text-slate-200">Ring</td>
                <td className="py-3 px-5 text-slate-600 dark:text-slate-400">$99+</td>
                <td className="py-3 px-5 text-slate-600 dark:text-slate-400">$99/yr</td>
                <td className="py-3 px-5 text-slate-700 dark:text-slate-300">$198+</td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-sans font-medium text-slate-800 dark:text-slate-200">Nest Aware</td>
                <td className="py-3 px-5 text-slate-600 dark:text-slate-400">$199+</td>
                <td className="py-3 px-5 text-slate-600 dark:text-slate-400">$6/mo</td>
                <td className="py-3 px-5 text-slate-700 dark:text-slate-300">$271+</td>
              </tr>
              <tr className="bg-sky-50/60 dark:bg-sky-950/20">
                <td className="py-3 px-5 font-sans font-semibold text-sky-700 dark:text-sky-300">
                  {locale === 'ar' ? 'رقيب (Family)' : 'Raqeeb (Family)'}
                </td>
                <td className="py-3 px-5 text-emerald-600 dark:text-emerald-400">$0</td>
                <td className="py-3 px-5 text-sky-700 dark:text-sky-300">$4.99/mo</td>
                <td className="py-3 px-5 font-semibold text-sky-700 dark:text-sky-300">$49.99</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Sandbox Checkout Modal */}
      {checkoutPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {locale === 'ar'
                    ? `الترقية إلى خطة ${checkoutPlan.nameAr}`
                    : `Upgrade to ${checkoutPlan.nameEn}`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {provider === 'paddle'
                    ? locale === 'ar' ? 'بوابة Paddle التجريبية (موصى بها لمنطقة MENA)' : 'Paddle Sandbox (MENA supported)'
                    : locale === 'ar' ? 'بوابة Stripe التجريبية (بطاقة اختبار)' : 'Stripe Test Mode'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-4 flex items-center justify-between">
              <span className="text-xs text-slate-600 dark:text-slate-400">
                {billingCycle === 'yearly'
                  ? locale === 'ar' ? 'الإجمالي السنوي' : 'Annual total'
                  : locale === 'ar' ? 'الإجمالي الشهري' : 'Monthly total'}
              </span>
              <span className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {formatPrice(
                  billingCycle === 'yearly' ? checkoutPlan.yearlyUsd : checkoutPlan.monthlyUsd,
                  currency
                )}
              </span>
            </div>

            <div className="space-y-2">
              <label htmlFor="demo-card" className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-sky-500" />
                <span>{locale === 'ar' ? 'رقم بطاقة الاختبار' : 'Test Card Number'}</span>
              </label>
              <input
                id="demo-card"
                type="text"
                dir="ltr"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Shield className="w-3 h-3 shrink-0" />
                <span>
                  {locale === 'ar'
                    ? 'بيئة محاكاة آمنة: لن يتم خصم أي مبلغ حقيقي.'
                    : 'Sandbox simulation: no real charge will be made.'}
                </span>
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {locale === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={confirmCheckout}
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-medium text-white transition-colors cursor-pointer disabled:opacity-60"
              >
                {processing
                  ? locale === 'ar' ? 'جاري التفعيل...' : 'Activating...'
                  : locale === 'ar' ? 'تأكيد الاشتراك التجريبي' : 'Confirm Sandbox Upgrade'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
