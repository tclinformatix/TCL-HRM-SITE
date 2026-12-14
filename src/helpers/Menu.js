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

const normalizeMenuUrl = (url = '') => (url ? url.replace(/\/+$/, '') || '/' : '');

/**
 * Return visible, navigable child menu items for a parent module group.
 */
export const getVisibleChildren = (menuItem) => {
  if (!menuItem?.children || !Array.isArray(menuItem.children)) return [];
  return menuItem.children.filter((child) => child && child.hideInMenu !== true && !child.isTitle);
};

/**
 * Resolve the active module group, active menu item, and permitted visible sibling items
 * for the current route pathname.
 *
 * When a user lands on a `hideInMenu: true` sub-route (e.g. a hidden backend-grant route),
 * falls back to `fallbackMenuItems` solely to locate the parent module key, while ALWAYS
 * resolving `activeGroup` and `siblingItems` from the RBAC-filtered `menuItems`.
 */
export const resolveActiveModuleContext = (menuItems, pathname, fallbackMenuItems = MENU_ITEMS) => {
  const empty = {
    activeGroup: null,
    activeItem: null,
    siblingItems: [],
    isTopLevelLeaf: false,
    isHiddenActiveItem: false,
  };

  if (!pathname || !Array.isArray(menuItems) || menuItems.length === 0) {
    return empty;
  }

  const matchedItem = getMenuItemFromURL(menuItems, pathname);
  if (matchedItem) {
    if (matchedItem.parentKey) {
      const activeGroup = findMenuItem(menuItems, matchedItem.parentKey);
      if (activeGroup) {
        return {
          activeGroup,
          activeItem: matchedItem,
          siblingItems: getVisibleChildren(activeGroup),
          isTopLevelLeaf: false,
          isHiddenActiveItem: false,
        };
      }
    }

    return {
      activeGroup: null,
      activeItem: matchedItem,
      siblingItems: [],
      isTopLevelLeaf: !matchedItem.children || matchedItem.children.length === 0,
      isHiddenActiveItem: false,
    };
  }

  // Fallback solely to identify the owning module when on a hideInMenu sub-route
  if (Array.isArray(fallbackMenuItems) && fallbackMenuItems.length > 0) {
    const fallbackMatch = getMenuItemFromURL(fallbackMenuItems, pathname);
    if (fallbackMatch?.parentKey) {
      const permittedGroup = findMenuItem(menuItems, fallbackMatch.parentKey);
      if (permittedGroup) {
        return {
          activeGroup: permittedGroup,
          activeItem: fallbackMatch,
          siblingItems: getVisibleChildren(permittedGroup),
          isTopLevelLeaf: false,
          isHiddenActiveItem: true,
        };
      }
    }
  }

  return empty;
};

/**
 * Resolve the destination URL when clicking a top-level sidebar module.
 * Prefers the user's last-visited route in that module if it is still permitted & visible;
 * otherwise falls back to the first visible navigable child.
 */
export const getDefaultRouteForGroup = (group, lastVisitedMap = {}) => {
  if (!group) return '#';

  const candidates = getVisibleChildren(group).filter((child) => Boolean(child.url));
  if (candidates.length === 0) {
    return group.url || '#';
  }

  const cachedUrl = lastVisitedMap?.[group.key];
  if (cachedUrl) {
    const normalizedCached = normalizeMenuUrl(cachedUrl);
    const matchingCandidate = candidates.find(
      (candidate) => normalizeMenuUrl(candidate.url) === normalizedCached
    );
    if (matchingCandidate) {
      return matchingCandidate.url;
    }
  }

  return candidates[0].url;
};