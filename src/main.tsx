import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

const isNativeCapacitor = typeof window !== 'undefined' && Capacitor.isNativePlatform();

// Prevent native Android/WebView long-press callouts, image drag ghosts, and stray text selection on UI chrome
if (typeof document !== 'undefined') {
  const isEditable = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest('input, textarea, select, [contenteditable="true"], .ss-selectable'));
  };

  document.addEventListener(
    'contextmenu',
    (e) => {
      if (!isEditable(e.target)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  document.addEventListener(
    'selectstart',
    (e) => {
      if (!isEditable(e.target)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  document.addEventListener(
    'dragstart',
    (e) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'IMG' || target.tagName === 'SVG' || !isEditable(target))) {
        e.preventDefault();
      }
    },
    { passive: false }
  );
}

if (import.meta.env.PROD && !isNativeCapacitor) {
  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkBg = () => {
        if (navigator.onLine) {
          void registration.update().catch(() => {});
        }
      };
      window.setInterval(checkBg, 5 * 60 * 1000);
      window.addEventListener('online', checkBg);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkBg();
      });
    },
    onNeedRefresh() {
      void updateSW(true);
    },
  });
} else if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((reg) => {
      void reg.unregister();
    });
  });
  if ('caches' in window) {
    void caches.keys().then((keys) => {
      keys.forEach((key) => {
        void caches.delete(key);
      });
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
