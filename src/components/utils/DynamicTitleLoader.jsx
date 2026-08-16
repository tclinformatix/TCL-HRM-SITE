'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useMenuPermissionContext } from '@/context/MenuPermissionContext';

const findMenuItemByUrl = (items, pathname) => {
  if (!items) return null;
  for (const item of items) {
    if (item.url === pathname) {
      return item;
    }
    if (item.children) {
      const found = findMenuItemByUrl(item.children, pathname);
      if (found) return found;
    }
  }
  return null;
};

const getTitleFromPathname = (pathname) => {
  if (!pathname || pathname === '/') return '';
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return '';
  
  // Get the last segment
  const lastSegment = segments[segments.length - 1];
  
  // If the last segment is an ID (numeric or UUID-like), get the second to last segment
  let displaySegment = lastSegment;
  if (/^\d+$/.test(lastSegment) || /^[a-f0-9-]{36}$/i.test(lastSegment)) {
    if (segments.length > 1) {
      displaySegment = segments[segments.length - 2];
    }
  }
  
  // Format slug to readable text (e.g. "attendance-settings" -> "Attendance Settings")
  return displaySegment
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const DynamicTitleLoader = () => {
  const pathname = usePathname();
  const { filteredMenuItems } = useMenuPermissionContext();

  useEffect(() => {
    if (!pathname) return;

    const updateTitle = () => {
      // Try to find the exact menu item from the current pathname
      const matchedItem = findMenuItemByUrl(filteredMenuItems, pathname);

      let titleStr = '';
      if (matchedItem) {
        titleStr = matchedItem.label;
      } else {
        titleStr = getTitleFromPathname(pathname);
      }

      if (titleStr) {
        document.title = `NEXORA | ${titleStr}`;
      } else {
        document.title = 'NEXORA';
      }
    };

    updateTitle();
    
    // Defer the update to execute in the next tick, ensuring it overrides Next.js metadata sync
    const timer = setTimeout(updateTitle, 100);
    return () => clearTimeout(timer);
  }, [pathname, filteredMenuItems]);

  return null;
};

export default DynamicTitleLoader;
