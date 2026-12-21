import { PWAInstallButton } from './PWAInstallButton';
import type { Locale } from '../types';

interface Props {
  locale: Locale;
}

/** مغلّف متوافق لتثبيت تطبيق رقيب PWA عبر نظام التصميم الموحّد */
export function InstallPWA({ locale }: Props) {
  return <PWAInstallButton locale={locale} />;
}
