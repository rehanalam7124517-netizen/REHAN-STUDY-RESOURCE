import { useCallback, useEffect, useState } from 'react';

const DESKTOP_MODE_KEY = 'ss_lectures_desktop_mode';
const SYNC_EVENT = 'ss-lectures-desktop-mode-change';

function readStoredDesktopMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DESKTOP_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function useLecturesDesktopMode() {
  const [desktopMode, setDesktopModeState] = useState<boolean>(readStoredDesktopMode);

  useEffect(() => {
    const sync = () => setDesktopModeState(readStoredDesktopMode());
    const onStorage = (e: StorageEvent) => {
      if (e.key === DESKTOP_MODE_KEY) sync();
    };
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setDesktopMode = useCallback((next: boolean) => {
    setDesktopModeState(next);
    try {
      window.localStorage.setItem(DESKTOP_MODE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event(SYNC_EVENT));
  }, []);

  const toggleDesktopMode = useCallback(() => {
    setDesktopMode(!readStoredDesktopMode());
  }, [setDesktopMode]);

  return { desktopMode, setDesktopMode, toggleDesktopMode };
}
