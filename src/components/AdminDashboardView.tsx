import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Search, Trash2, ArrowUpRight, AlertTriangle } from 'lucide-react';
import { REVENUE_GROWTH_SERIES } from '../data/seed';
import type { FamilyAccount, Locale, PlanId } from '../types';

interface Props {
  locale: Locale;
  families: FamilyAccount[];
  onUpgradeFamily: (id: string, planId: PlanId) => void;
  onDeleteFamily: (id: string) => void;
}

const PLAN_MRR: Record<PlanId, number> = {
  free: 0,
  family: 4.99,
  pro: 12.99,
  business: 39.99,
};

export function AdminDashboardView({ locale, families, onUpgradeFamily, onDeleteFamily }: Props) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FamilyAccount['status']>('all');

  const stats = useMemo(() => {
    const activeFamilies = families.filter((f) => f.status === 'active' || f.status === 'trialing').length;
    const pastDue = families.filter((f) => f.status === 'past_due').length;
    const totalMrr = families
      .filter((f) => f.status === 'active' || f.status === 'trialing')
      .reduce((sum, f) => sum + f.monthlyRevenueUsd, 0);
    return {
      activeFamilies,
      pastDue,
      mrr: totalMrr,
      arr: totalMrr * 12,
    };
  }, [families]);

  const planDistribution = useMemo(() => {
    const counts: Record<PlanId, number> = { free: 0, family: 0, pro: 0, business: 0 };
    for (const f of families) counts[f.planId] += 1;
    return [
      { name: locale === 'ar' ? 'مجاني' : 'Free', count: counts.free },
      { name: locale === 'ar' ? 'عائلة' : 'Family', count: counts.family },
      { name: locale === 'ar' ? 'احترافي' : 'Pro', count: counts.pro },
      { name: locale === 'ar' ? 'أعمال' : 'Business', count: counts.business },
    ];
  }, [families, locale]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return families.filter((f) => {
      const matchesStatus = statusFilter === 'all' || f.status === statusFilter;
      const matchesQuery =
        !q ||
        f.nameAr.toLowerCase().includes(q) ||
        f.nameEn.toLowerCase().includes(q) ||
        f.email.toLowerCase().includes(q) ||
        f.country.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [families, query, statusFilter]);

  const nextPlan = (current: PlanId): PlanId => {
    if (current === 'free') return 'family';
    if (current === 'family') return 'pro';
    if (current === 'pro') return 'business';
    return 'business';
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
          {locale === 'ar' ? 'المرحلة C · لوحة تحكم المالك' : 'Phase C · Platform Owner Console'}
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
          {locale === 'ar' ? 'إدارة العائلات والإيرادات (Admin)' : 'Families & Revenue Dashboard'}
        </h2>
      </div>

      {/* Flat Single-Elevation KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {locale === 'ar' ? 'الإيراد الشهري (MRR)' : 'Monthly Recurring (MRR)'}
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            ${stats.mrr.toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {locale === 'ar' ? 'الإيراد السنوي (ARR)' : 'Annual Run Rate (ARR)'}
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            ${stats.arr.toFixed(0)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {locale === 'ar' ? 'العائلات النشطة' : 'Active Families'}
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {stats.activeFamilies}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            <span>{locale === 'ar' ? 'فواتير متأخرة' : 'Past-Due Alerts'}</span>
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {stats.pastDue}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {locale === 'ar' ? 'نمو العائلات والإيراد الشهري' : 'Subscriber & MRR Growth'}
            </h3>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {locale === 'ar' ? 'نقطة التعادل: 100 عائلة ($499/ش)' : 'Breakeven: 100 × $4.99'}
            </span>
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={REVENUE_GROWTH_SERIES} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis
                  dataKey={locale === 'ar' ? 'monthAr' : 'monthEn'}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="mrr"
                  name={locale === 'ar' ? 'الإيراد ($)' : 'MRR ($)'}
                  stroke="#0EA5E9"
                  fill="rgba(14,165,233,0.18)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
            {locale === 'ar' ? 'توزيع العائلات حسب الخطة' : 'Accounts by Plan'}
          </h3>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={planDistribution} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="count" name={locale === 'ar' ? 'عدد الحسابات' : 'Accounts'} fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Families Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {locale === 'ar' ? `قائمة العائلات والاشتراكات (${filtered.length})` : `Family Accounts (${filtered.length})`}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={locale === 'ar' ? 'بحث بالاسم أو البريد...' : 'Search name or email...'}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 ps-8 pe-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | FamilyAccount['status'])}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="all">{locale === 'ar' ? 'كل الحالات' : 'All statuses'}</option>
              <option value="active">{locale === 'ar' ? 'نشط' : 'Active'}</option>
              <option value="trialing">{locale === 'ar' ? 'تجريبي' : 'Trialing'}</option>
              <option value="past_due">{locale === 'ar' ? 'متأخر' : 'Past due'}</option>
              <option value="canceled">{locale === 'ar' ? 'ملغى' : 'Canceled'}</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 text-start font-medium">{locale === 'ar' ? 'العائلة / الجهة' : 'Family'}</th>
                <th className="py-3 px-4 text-start font-medium">{locale === 'ar' ? 'الخطة' : 'Plan'}</th>
                <th className="py-3 px-4 text-start font-medium">{locale === 'ar' ? 'الكاميرات' : 'Cameras'}</th>
                <th className="py-3 px-4 text-start font-medium">{locale === 'ar' ? 'التخزين' : 'Storage'}</th>
                <th className="py-3 px-4 text-start font-medium">{locale === 'ar' ? 'الحالة' : 'Status'}</th>
                <th className="py-3 px-4 text-start font-medium">{locale === 'ar' ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filtered.map((fam) => {
                const statusLabel =
                  fam.status === 'active'
                    ? locale === 'ar' ? 'نشط' : 'Active'
                    : fam.status === 'trialing'
                      ? locale === 'ar' ? 'تجريبي' : 'Trialing'
                      : fam.status === 'past_due'
                        ? locale === 'ar' ? 'متأخر الدفع' : 'Past due'
                        : locale === 'ar' ? 'ملغى' : 'Canceled';
                const statusColor =
                  fam.status === 'active'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : fam.status === 'past_due'
                      ? 'text-amber-600 dark:text-amber-400'
                      : fam.status === 'canceled'
                        ? 'text-red-500'
                        : 'text-sky-600 dark:text-sky-400';
                return (
                  <tr key={fam.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {locale === 'ar' ? fam.nameAr : fam.nameEn}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {fam.email} · {fam.country}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono uppercase text-slate-700 dark:text-slate-300">
                      {fam.planId} (${PLAN_MRR[fam.planId]})
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {fam.camerasCount}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {fam.storageUsedGb.toFixed(1)} GB
                    </td>
                    <td className={`py-3 px-4 font-medium ${statusColor}`}>{statusLabel}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {fam.planId !== 'business' && (
                          <button
                            type="button"
                            onClick={() => onUpgradeFamily(fam.id, nextPlan(fam.planId))}
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/50 cursor-pointer whitespace-nowrap"
                          >
                            <ArrowUpRight className="w-3 h-3" />
                            {locale === 'ar' ? 'ترقية يدوية' : 'Upgrade'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteFamily(fam.id)}
                          aria-label={locale === 'ar' ? 'حذف العائلة' : 'Delete family'}
                          className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
