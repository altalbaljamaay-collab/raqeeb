import React from 'react';

interface State {
  hasError: boolean;
  error: Error | null;
  componentStack: string;
}

/**
 * حاجز أخطاء عام لمنصة رقيب (SAP Horizon Dark)
 * يمنع ظهور شاشة سوداء صامتة ويعرض تفاصيل الخطأ بالعربية مع خيارات استعادة فورية.
 */
export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null, componentStack: '' };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('🚨 AppErrorBoundary caught error:', error, info);
    this.setState({ componentStack: info.componentStack || '' });
  }

  handleClearAndReload = (): void => {
    try {
      const keysToReset = [
        'raqeeb_unified_store',
        'raqeeb_cameras',
        'raqeeb_events',
        'raqeeb_families',
        'raqeeb_ip_sources',
      ];
      keysToReset.forEach((k) => localStorage.removeItem(k));
    } catch {
      // تجاهل أخطاء localStorage داخل البيئات المقيّدة
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen p-6"
          style={{
            fontFamily: 'Cairo, sans-serif',
            backgroundColor: 'var(--sapBackgroundColor, #1C2228)',
            color: 'var(--sapTextColor, #F5F6F7)',
            lineHeight: 1.75,
          }}
        >
          <div
            className="mx-auto max-w-2xl rounded-lg border p-6 space-y-4"
            style={{
              backgroundColor: 'var(--sapBaseColor, #232A31)',
              borderColor: 'var(--sapList_BorderColor, #3A424C)',
            }}
          >
            <h1 className="text-xl font-bold" style={{ color: 'var(--sapNegativeColor, #FF5252)' }}>
              حدث خطأ أثناء تشغيل تطبيق رقيب
            </h1>
            <p className="text-sm" style={{ color: 'var(--sapContent_LabelColor, #B6BCC3)' }}>
              تم التقاط الخطأ بواسطة ErrorBoundary بدلاً من عرض شاشة سوداء. يمكنك إعادة التحميل أو مسح البيانات المؤقتة المتعطلة.
            </p>
            <div>
              <p className="text-xs font-semibold mb-1">رسالة الخطأ:</p>
              <pre
                dir="ltr"
                className="whitespace-pre-wrap rounded p-3 text-xs overflow-auto"
                style={{ backgroundColor: '#14181D', color: '#FCA5A5' }}
              >
                {String(this.state.error?.message || this.state.error)}
              </pre>
            </div>
            {(this.state.error?.stack || this.state.componentStack) && (
              <div>
                <p className="text-xs font-semibold mb-1">التفاصيل (Stack Trace):</p>
                <pre
                  dir="ltr"
                  className="whitespace-pre-wrap rounded p-3 text-[11px] max-h-60 overflow-auto"
                  style={{ backgroundColor: '#14181D', color: '#CBD5E1' }}
                >
                  {String(this.state.error?.stack || '')}
                  {this.state.componentStack ? `\n\nComponent Stack:\n${this.state.componentStack}` : ''}
                </pre>
              </div>
            )}
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--sapBrandColor, #0A6ED1)' }}
              >
                إعادة تحميل
              </button>
              <button
                type="button"
                onClick={this.handleClearAndReload}
                className="rounded border px-4 py-2 text-sm font-semibold cursor-pointer"
                style={{
                  borderColor: 'var(--sapList_BorderColor, #3A424C)',
                  color: 'var(--sapTextColor, #F5F6F7)',
                }}
              >
                مسح الذاكرة المؤقتة وإعادة المحاولة
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default AppErrorBoundary;
