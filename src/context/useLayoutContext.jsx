'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toggleDocumentAttribute } from '@/utils/layout';
import useViewPort from '@/hooks/useViewPort';

const LAYOUT_STORAGE_KEY = '__REBACK_NEXT_CONFIG__';

const DEFAULT_SETTINGS = {
  theme: 'light',
  topbarTheme: 'light',
  menu: {
    theme: 'light',
    size: 'default',
  },
};

const ThemeContext = createContext(undefined);

const useLayoutContext = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useLayoutContext can only be used within LayoutProvider');
  }
  return context;
};

const getPreferredTheme = () => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const readCookie = (name) => {
  if (typeof document === 'undefined') return null;
  const nameEQ = `${name}=`;
  for (let part of document.cookie.split(';')) {
    while (part.charAt(0) === ' ') part = part.substring(1);
    if (part.indexOf(nameEQ) === 0) return decodeURIComponent(part.substring(nameEQ.length));
  }
  return null;
};

const persistSettings = (value) => {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, serialized);
    const date = new Date();
    date.setTime(date.getTime() + 365 * 24 * 60 * 60 * 1000);
    document.cookie = `${LAYOUT_STORAGE_KEY}=${encodeURIComponent(serialized)}; expires=${date.toUTCString()}; path=/; SameSite=Lax`;
  } catch {
    // Ignore storage/cookie quota errors in private mode
  }
};

const readStoredSettings = () => {
  const fallback = {
    theme: getPreferredTheme(),
    topbarTheme: 'light',
    menu: { theme: 'light', size: 'default' },
  };
  if (typeof window === 'undefined') return fallback;

  try {
    const params = new URLSearchParams(window.location.search);
    const layoutTheme = params.get('layout_theme');
    const topbarTheme = params.get('topbar_theme');
    const menuTheme = params.get('menu_theme');
    const menuSize = params.get('menu_size');

    if (layoutTheme || topbarTheme || menuTheme || menuSize) {
      return {
        theme: layoutTheme || fallback.theme,
        topbarTheme: topbarTheme || 'light',
        menu: {
          theme: menuTheme || 'light',
          size: menuSize || 'default',
        },
      };
    }

    let raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) {
      const cookieVal = readCookie(LAYOUT_STORAGE_KEY);
      if (cookieVal) {
        raw = cookieVal;
        window.localStorage.setItem(LAYOUT_STORAGE_KEY, raw);
      }
    }
    if (!raw) {
      persistSettings(fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? { ...fallback, ...parsed, menu: { ...fallback.menu, ...(parsed.menu || {}) } } : fallback;
  } catch {
    return fallback;
  }
};

const LayoutProvider = ({ children }) => {
  // Deterministic initial state avoids SSR hydration mismatch and eliminates { ssr: false } blocking.
  const [settings, setSettingsState] = useState(DEFAULT_SETTINGS);
  const [showBackdrop, setShowBackdrop] = useState(false);
  const { width } = useViewPort();

  useEffect(() => {
    setSettingsState(readStoredSettings());

    const handleStorage = (event) => {
      if (event.key === LAYOUT_STORAGE_KEY && event.newValue) {
        try {
          setSettingsState(JSON.parse(event.newValue));
        } catch {
          // Ignore malformed storage values
        }
      }
    };
    window.addEventListener('storage', handleStorage, false);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setSettings = useCallback((updater) => {
    setSettingsState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      persistSettings(next);
      return next;
    });
  }, []);

  const activeMenuSize = useMemo(() => {
    return width <= 1140 ? 'hidden' : settings.menu.size;
  }, [width, settings.menu.size]);

  // Update settings
  const updateSettings = useCallback((_newSettings) =>
    setSettings((prevSettings) => ({ ...prevSettings, ..._newSettings })), [setSettings]);

  // Update theme mode
  const changeTheme = useCallback((newTheme) => {
    toggleDocumentAttribute('data-bs-theme', newTheme);
    updateSettings({ theme: newTheme });
  }, [updateSettings]);

  const changeTopbarTheme = useCallback((newTheme) => {
    updateSettings({ topbarTheme: newTheme });
  }, [updateSettings]);

  const changeMenuTheme = useCallback((newTheme) => {
    setSettings((prev) => ({
      ...prev,
      menu: { ...prev.menu, theme: newTheme },
    }));
  }, [setSettings]);

  const changeMenuSize = useCallback((newSize) => {
    setSettings((prev) => ({
      ...prev,
      menu: { ...prev.menu, size: newSize },
    }));
  }, [setSettings]);

  // Toggle backdrop for mobile sidebar
  const toggleBackdrop = useCallback(() => {
    const htmlTag = document.getElementsByTagName('html')[0];
    if (showBackdrop) {
      htmlTag.classList.remove('sidebar-enable');
    } else {
      htmlTag.classList.add('sidebar-enable');
    }
    setShowBackdrop(!showBackdrop);
  }, [showBackdrop]);

  // Apply theme settings to document
  useEffect(() => {
    toggleDocumentAttribute('data-bs-theme', settings.theme);
    toggleDocumentAttribute('data-topbar-color', settings.topbarTheme);
    toggleDocumentAttribute('data-menu-color', settings.menu.theme);
    toggleDocumentAttribute('data-menu-size', activeMenuSize);
  }, [settings, activeMenuSize]);

  // Reset settings to initial state
  const resetSettings = useCallback(() => updateSettings({
    theme: getPreferredTheme(),
    topbarTheme: 'light',
    menu: { theme: 'light', size: 'default' },
  }), [updateSettings]);

  const contextValue = useMemo(
    () => ({
      ...settings,
      activeMenuSize,
      themeMode: settings.theme,
      changeTheme,
      changeTopbarTheme,
      changeMenu: {
        theme: changeMenuTheme,
        size: changeMenuSize,
      },
      toggleBackdrop,
      resetSettings,
    }),
    [settings, activeMenuSize, changeTheme, changeTopbarTheme, changeMenuTheme, changeMenuSize, toggleBackdrop, resetSettings]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
      {showBackdrop && (
        <div className="offcanvas-backdrop fade show" onClick={toggleBackdrop} />
      )}
    </ThemeContext.Provider>
  );
};

export { LayoutProvider, useLayoutContext };