import { MENU_ITEMS } from '@/assets/data/menu-items';

// Helper to filter out menu items with hideInMenu: true recursively
const filterHiddenMenuItems = (items) => {
  if (!items) return [];
  return items
    .filter(item => item.hideInMenu !== true)
    .map(item => {
      if (item.children) {
        return {
          ...item,
          children: filterHiddenMenuItems(item.children),
        };
      }
      return item;
    });
};

// ADD THIS NEW FUNCTION FOR FILTERED MENU ITEMS
export const getFilteredMenuItems = (filteredItems) => {
  return filteredItems || filterHiddenMenuItems(MENU_ITEMS);
};

export const findAllParent = (menuItems, menuItem) => {
  let parents = [];
  const parent = findMenuItem(menuItems, menuItem.parentKey);
  if (parent) {
    parents.push(parent.key);
    if (parent.parentKey) {
      parents = [...parents, ...findAllParent(menuItems, parent)];
    }
  }
  return parents;
};

export const getMenuItemFromURL = (items, url) => {
  if (!items || !url) return null;
  let cleanUrl = url.replace(/\/+$/, '') || '/';

  // Map employee detail/edit pages back to the "Employee List" active menu item
  const match = cleanUrl.match(/^\/employees\/([^/]+)(\/edit)?$/);
  if (match) {
    const segment = match[1];
    const excludeSubRoutes = [
      'employee-list',
      'add-employee',
      'employee-resignation',
      'employee-loan-request',
      'employee-salary-structures',
      'employee-hierarchy',
      'employee-salary-advance-request',
      'employee-reports',
      'employee-working-location-transfer-management',
      'working-location-transfer-requests',
      'employee-benefits',
      'employee-allowances',
      'employee-deductions',
    ];

    const hasExactMenuRoute = (menuList) => {
      if (!menuList) return false;
      for (const item of menuList) {
        if (item.url && (item.url === `/employees/${segment}` || item.url.startsWith(`/employees/${segment}/`))) {
          return true;
        }
        if (item.children && hasExactMenuRoute(item.children)) {
          return true;
        }
      }
      return false;
    };

    if (!excludeSubRoutes.includes(segment) && !hasExactMenuRoute(items)) {
      cleanUrl = '/employees/employee-list';
    }
  }

  const findMatches = (menuItem) => {
    let matches = [];

    if (menuItem instanceof Array) {
      for (const item of menuItem) {
        matches = [...matches, ...findMatches(item)];
      }
    } else {
      if (menuItem.url) {
        const itemUrl = menuItem.url.replace(/\/+$/, '') || '/';
        if (itemUrl === cleanUrl) {
          matches.push({ item: menuItem, score: 2, len: itemUrl.length });
        } else if (itemUrl !== '/' && cleanUrl.startsWith(itemUrl + '/')) {
          matches.push({ item: menuItem, score: 1, len: itemUrl.length });
        }
      }

      if (menuItem.children) {
        for (const child of menuItem.children) {
          matches = [...matches, ...findMatches(child)];
        }
      }
    }
    return matches;
  };

  const allMatches = findMatches(items);
  if (allMatches.length === 0) return null;

  allMatches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.len - a.len;
  });

  return allMatches[0].item;
};

/**
 * Exact-pathname lookup (ignoring trailing slashes, no prefix matching).
 * Used by DynamicTitleLoader and GuidanceContext so detail routes do not
 * inherit their parent list page's title or guide automatically.
 */
export const findMenuItemByExactURL = (items, pathname) => {
  if (!items || !pathname) return null;
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  for (const item of items) {
    if (item.url && (item.url.replace(/\/+$/, '') || '/') === cleanPath) {
      return item;
    }
    if (item.children) {
      const found = findMenuItemByExactURL(item.children, cleanPath);
      if (found) return found;
    }
  }
  return null;
};

export const findMenuItem = (menuItems, menuItemKey) => {
  if (menuItems && menuItemKey) {
    for (const item of menuItems) {
      if (item.key === menuItemKey) {
        return item;
      }
      const found = findMenuItem(item.children, menuItemKey);
      if (found) return found;
    }
  }
  return null;
};

// ADD THIS FUNCTION TO CHECK IF MENU ITEM HAS ACCESSIBLE CHILDREN
export const hasAccessibleChildren = (menuItem, permissionMap) => {
  if (!menuItem.children || menuItem.children.length === 0) {
    return false;
  }

  return menuItem.children.some(child => {
    if (child.hideInMenu === true) return false;
    if (child.isTitle) return true;
    if (child.children && child.children.length > 0) {
      return hasAccessibleChildren(child, permissionMap);
    }
    return permissionMap[child.key] || false;
  });
};