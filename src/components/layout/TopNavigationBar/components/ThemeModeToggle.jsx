'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useLayoutContext } from '@/context/useLayoutContext';
import React, { startTransition, useState } from 'react';

const ThemeModeToggle = () => {
  const {
    theme,
    changeTheme
  } = useLayoutContext();
  const [localTheme, setLocalTheme] = useState(theme);

  // Sync if external theme changes
  if (localTheme !== theme) {
    setLocalTheme(theme);
  }

  const isDark = localTheme === 'dark';

  const handleToggle = () => {
    const next = isDark ? 'light' : 'dark';
    // 1. Instant local icon toggle
    setLocalTheme(next);
    // 2. Instant DOM theme update
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-bs-theme', next);
    }
    // 3. Non-blocking background context update
    startTransition(() => {
      changeTheme(next);
    });
  };

  return (
    <div className="topbar-item">
      <button
        type="button"
        onClick={handleToggle}
        className="topbar-button theme-toggle-btn"
        id="light-dark-mode"
        title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      >
        <span className="theme-toggle-icon-wrap">
          {isDark ? (
            <IconifyIcon icon="ri:sun-line" className="fs-22 dark-mode theme-icon-sun" />
          ) : (
            <IconifyIcon icon="ri:moon-line" className="fs-22 light-mode theme-icon-moon" />
          )}
        </span>
      </button>
    </div>
  );
};

export default ThemeModeToggle;