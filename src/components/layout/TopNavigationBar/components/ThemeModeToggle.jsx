'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useLayoutContext } from '@/context/useLayoutContext';
import React from 'react';

const ThemeModeToggle = () => {
  const {
    theme,
    changeTheme
  } = useLayoutContext();
  const isDark = theme === 'dark';

  const handleToggle = () => {
    changeTheme(isDark ? 'light' : 'dark');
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
          {theme === 'dark' ? (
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