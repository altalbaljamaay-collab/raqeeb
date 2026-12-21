import { Building2 } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import type { Locale } from '../types';

interface Props {
  locale: Locale;
}

/** مبدّل العقارات (Multi-Tenant Properties) لفلترة شبكة الكاميرات */
export function PropertySwitcher({ locale }: Props) {
  const currentProperty = useAppStore((s) => s.currentProperty);
  const properties = useAppStore((s) => s.properties);
  const setProperty = useAppStore((s) => s.setProperty);

  return (
    <div className="inline-flex items-center gap-2">
      <Building2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--sapContent_LabelColor)' }} />
      <label htmlFor="raqeeb-property-switcher" className="sr-only">
        {locale === 'ar' ? 'العقار الحالي' : 'Active Property'}
      </label>
      <select
        id="raqeeb-property-switcher"
        value={currentProperty}
        onChange={(e) => setProperty(e.target.value)}
        className="sap-input text-xs font-medium min-w-[140px]"
        aria-label={locale === 'ar' ? 'تصفية حسب العقار' : 'Filter by property'}
      >
        {properties.map((prop) => (
          <option key={prop.id} value={prop.id}>
            {locale === 'ar' ? prop.nameAr : prop.nameEn}
          </option>
        ))}
      </select>
    </div>
  );
}
