'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useLayoutContext } from '@/context/useLayoutContext';
import useViewPort from '@/hooks/useViewPort';
import { useEffect, useRef } from 'react';

const HoverMenuToggle = () => {
  const {
    menu: { size },
    changeMenu: { size: changeMenuSize }
  } = useLayoutContext();
  const { width } = useViewPort();
  const prevWidth = useRef(width);

  useEffect(() => {
    // Only trigger when width actually changes and crosses the threshold
    if (prevWidth.current !== width) {
      if (width <= 1140) {
        if (size !== 'hidden') changeMenuSize('hidden');
      }
      prevWidth.current = width;
    }
  }, [width, size, changeMenuSize]); // Safe to include all dependencies now

  const handleHoverMenu = () => {
    if (size === 'sm-hover-active') changeMenuSize('sm-hover');
    else changeMenuSize('sm-hover-active');
  };

  return (
    <button
      type="button"
      onClick={handleHoverMenu}
      className="button-sm-hover"
      aria-label="Show Full Sidebar"
    >
      <IconifyIcon height={24} width={24} icon="ri:menu-2-line" className="button-sm-hover-icon" />
    </button>
  );
};

export default HoverMenuToggle;