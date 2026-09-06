'use client';

import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { toggleDocumentAttribute } from '@/utils/layout';
import useQueryParams from '@/hooks/useQueryParams';
import useLocalStorage from '@/hooks/useLocalStorage';
import useViewPort from '@/hooks/useViewPort';

const ThemeContext = createContext(undefined);

const useLayoutContext = () => {
  const context = use(ThemeContext);
  if (!context) {
    throw new Error('useLayoutContext can only be used within LayoutProvider');
  }
  return context;
};

const getPreferredTheme = () =>
  window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

const LayoutProvider = ({ children }) => {
  const queryParams = useQueryParams();
  const override = !!(
    queryParams.layout_theme ||
    queryParams.topbar_theme ||
    queryParams.menu_theme ||
    queryParams.menu_size
  );

  const INIT_STATE = useMemo(() => ({
    theme: queryParams['layout_theme'] ? queryParams['layout_theme'] : getPreferredTheme(),
    topbarTheme: queryParams['topbar_theme'] ? queryParams['topbar_theme'] : 'light',
    menu: {
      theme: queryParams['menu_theme'] ? queryParams['menu_theme'] : 'light',
      size: queryParams['menu_size'] ? queryParams['menu_size'] : 'default'
    }
  }), [queryParams]);

  const [settings, setSettings] = useLocalStorage('__REBACK_NEXT_CONFIG__', INIT_STATE, override);
  const [showBackdrop, setShowBackdrop] = useState(false);
  const { width } = useViewPort();

  const activeMenuSize = useMemo(() => {
    return width <= 1140 ? 'hidden' : settings.menu.size;
  }, [width, settings.menu.size]);

  // Update settings
  const updateSettings = useCallback((_newSettings) =>
    setSettings(prevSettings => ({ ...prevSettings, ..._newSettings })), [setSettings]);


  // Update theme mode
  const changeTheme = useCallback((newTheme) => {
    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
      document.startViewTransition(() => {
        updateSettings({ theme: newTheme });
      });
    } else {
      updateSettings({ theme: newTheme });
    }
  }, [updateSettings]);

  const changeTopbarTheme = useCallback((newTheme) => {
    updateSettings({ topbarTheme: newTheme });
  }, [updateSettings]);

  const changeMenuTheme = useCallback((newTheme) => {
    updateSettings({
      menu: { ...settings.menu, theme: newTheme }
    });
  }, [updateSettings, settings.menu]);

  const changeMenuSize = useCallback((newSize) => {
    updateSettings({
      menu: { ...settings.menu, size: newSize }
    });
  }, [updateSettings, settings.menu]);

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

    return () => {
      toggleDocumentAttribute('data-bs-theme', settings.theme, true);
      toggleDocumentAttribute('data-topbar-color', settings.topbarTheme, true);
      toggleDocumentAttribute('data-menu-color', settings.menu.theme, true);
      toggleDocumentAttribute('data-menu-size', activeMenuSize, true);
    };
  }, [settings, activeMenuSize]);

  // Reset settings to initial state
  const resetSettings = useCallback(() => updateSettings(INIT_STATE), [updateSettings, INIT_STATE]);

  const contextValue = useMemo(
    () => ({
      ...settings,
      activeMenuSize,
      themeMode: settings.theme,
      changeTheme,
      changeTopbarTheme,
      changeMenu: {
        theme: changeMenuTheme,
        size: changeMenuSize
      },
      toggleBackdrop,
      resetSettings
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