'use client'

import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react'
import { toggleDocumentAttribute } from '@/utils/layout'
import useQueryParams from '@/hooks/useQueryParams'
import useLocalStorage from '@/hooks/useLocalStorage'
import { usePathname } from 'next/navigation'

const ThemeContext = createContext(undefined)

const useLayoutContext = () => {
  const context = use(ThemeContext)
  if (!context) {
    throw new Error('useLayoutContext can only be used within LayoutProvider')
  }
  return context
}

const getPreferredTheme = () => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

const LayoutProvider = ({ children }) => {
  const pathname = usePathname()
  const queryParams = useQueryParams()
  const override = !!(queryParams.layout_theme || queryParams.topbar_theme || queryParams.menu_theme || queryParams.menu_size)

  const INIT_STATE = useMemo(
    () => ({
      theme: queryParams['layout_theme'] ? queryParams['layout_theme'] : getPreferredTheme(),
      topbarTheme: queryParams['topbar_theme'] ? queryParams['topbar_theme'] : 'light',
      menu: {
        theme: queryParams['menu_theme'] ? queryParams['menu_theme'] : 'light',
        size: queryParams['menu_size'] ? queryParams['menu_size'] : 'default',
      },
    }),
    [queryParams],
  )

  const [settings, setSettings] = useLocalStorage('__REBACK_NEXT_CONFIG__', INIT_STATE, override)
  const [showBackdrop, setShowBackdrop] = useState(false)

  const closeBackdrop = useCallback(() => {
    const htmlTag = document.getElementsByTagName('html')[0]
    htmlTag.classList.remove('sidebar-enable')
    setShowBackdrop(false)
  }, [])

  // Update settings
  const updateSettings = useCallback((_newSettings) => setSettings((prevSettings) => ({ ...prevSettings, ..._newSettings })), [setSettings])

  // Update theme mode
  const changeTheme = useCallback(
    (newTheme) => {
      updateSettings({ theme: newTheme })
    },
    [updateSettings],
  )

  const changeTopbarTheme = useCallback(
    (newTheme) => {
      updateSettings({ topbarTheme: newTheme })
    },
    [updateSettings],
  )

  const changeMenuTheme = useCallback(
    (newTheme) => {
      updateSettings({
        menu: { ...settings.menu, theme: newTheme },
      })
    },
    [updateSettings, settings.menu],
  )

  const changeMenuSize = useCallback(
    (newSize) => {
      if (newSize !== 'hidden') {
        closeBackdrop()
      }
      updateSettings({
        menu: { ...settings.menu, size: newSize },
      })
    },
    [updateSettings, settings.menu, closeBackdrop],
  )

  // Toggle backdrop for mobile sidebar
  const toggleBackdrop = useCallback(() => {
    const htmlTag = document.getElementsByTagName('html')[0]
    setShowBackdrop((prev) => {
      if (prev) {
        htmlTag.classList.remove('sidebar-enable')
      } else {
        htmlTag.classList.add('sidebar-enable')
      }
      return !prev
    })
  }, [])

  // Always close mobile sidebar overlay on route navigation (including browser back/forward).
  useEffect(() => {
    closeBackdrop()
  }, [pathname, closeBackdrop])

  // Defensive cleanup: sidebar overlay must not stay enabled in non-hidden menu modes.
  useEffect(() => {
    if (settings.menu.size !== 'hidden') {
      closeBackdrop()
    }
  }, [settings.menu.size, closeBackdrop])

  // Apply theme settings to document
  useEffect(() => {
    toggleDocumentAttribute('data-bs-theme', settings.theme)
    toggleDocumentAttribute('data-topbar-color', settings.topbarTheme)
    toggleDocumentAttribute('data-menu-color', settings.menu.theme)
    toggleDocumentAttribute('data-menu-size', settings.menu.size)

    return () => {
      toggleDocumentAttribute('data-bs-theme', settings.theme, true)
      toggleDocumentAttribute('data-topbar-color', settings.topbarTheme, true)
      toggleDocumentAttribute('data-menu-color', settings.menu.theme, true)
      toggleDocumentAttribute('data-menu-size', settings.menu.size, true)
    }
  }, [settings])

  // Reset settings to initial state
  const resetSettings = useCallback(() => updateSettings(INIT_STATE), [updateSettings, INIT_STATE])

  const contextValue = useMemo(
    () => ({
      ...settings,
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
    [settings, changeTheme, changeTopbarTheme, changeMenuTheme, changeMenuSize, toggleBackdrop, resetSettings],
  )

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
      {showBackdrop && <div className="offcanvas-backdrop fade show" onClick={toggleBackdrop} />}
    </ThemeContext.Provider>
  )
}

export { LayoutProvider, useLayoutContext }
