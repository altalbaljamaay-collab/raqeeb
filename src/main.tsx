import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/sap-tokens.css';
import './index.css';
import App from './App.tsx';
import AppErrorBoundary from './components/AppErrorBoundary.tsx';

// إزالة أي Service Worker قديم أثناء التطوير لمنع بقاء ملفات مخبّأة تسبب شاشة سوداء في المعاينة
if (import.meta.env.DEV && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      registrations.forEach((reg) => {
        reg.unregister().catch(() => {});
      });
    })
    .catch(() => {});
}

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('لم يتم العثور على عنصر الجذر #root في index.html');
}

createRoot(rootEl).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
