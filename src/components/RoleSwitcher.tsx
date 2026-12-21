import { Shield } from 'lucide-react';
import { ROLE_LIST } from '../config/roles';
import { useAppStore } from '../store/appStore';
import type { Locale, UserRole } from '../types';

interface Props {
  locale: Locale;
}

/** مبدّل الدور (RBAC) المتصل بحالة Zustand ويطبّق نظام SAP Horizon */
export function RoleSwitcher({ locale }: Props) {
  const currentRole = useAppStore((s) => s.currentRole);
  const setRole = useAppStore((s) => s.setRole);

  return (
    <div className="inline-flex items-center gap-2">
      <Shield className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--sapBrandColor)' }} />
      <label htmlFor="raqeeb-role-switcher" className="sr-only">
        {locale === 'ar' ? 'الدور الحالي' : 'Active Role'}
      </label>
      <select
        id="raqeeb-role-switcher"
        value={currentRole}
        onChange={(e) => setRole(e.target.value as UserRole)}
        className="sap-input text-xs font-medium min-w-[120px]"
        aria-label={locale === 'ar' ? 'تبديل دور المستخدم' : 'Switch user role'}
      >
        {ROLE_LIST.map((role) => (
          <option key={role.id} value={role.id}>
            {locale === 'ar' ? `الدور: ${role.labelAr}` : `Role: ${role.labelEn}`}
          </option>
        ))}
      </select>
    </div>
  );
}
