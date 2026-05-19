'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import React, { useEffect, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { useLayoutContext } from '@/context/useLayoutContext';

const LeftSideBarToggle = () => {
  const {
    menu: { size },
    changeMenu: { size: changeMenuSize },
    toggleBackdrop
  } = useLayoutContext();

  const pathname = usePathname();
  const isFirstRender = useRef(true);
  const prevPathname = useRef(pathname);

  const handleMenuSize = useCallback(() => {
    if (size === 'hidden') toggleBackdrop();
    if (size === 'condensed') changeMenuSize('default');
    else if (size === 'default') changeMenuSize('condensed');
  }, [size, toggleBackdrop, changeMenuSize]);

  // Alternative approach: Use useEffect with proper dependencies but check for pathname change
  useEffect(() => {
    // Only run when pathname actually changes, not on first render
    if (prevPathname.current !== pathname) {
      if (isFirstRender.current) {
        isFirstRender.current = false;
      } else if (size === 'hidden') {
        const htmlTag = document.getElementsByTagName('html')[0];
        if (htmlTag && htmlTag.classList.contains('sidebar-enable')) {
          toggleBackdrop();
        }
      }
      prevPathname.current = pathname;
    }
  }, [pathname, size, toggleBackdrop]); // Now we can include all dependencies safely

  return (
    <div className="topbar-item">
      <button type="button" onClick={handleMenuSize} className="button-toggle-menu topbar-button">
        <IconifyIcon icon="ri:menu-2-line" width={24} height={24} className="fs-24" />
      </button>
    </div>
  );
};

export default LeftSideBarToggle;