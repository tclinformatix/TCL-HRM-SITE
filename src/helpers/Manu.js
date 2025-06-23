import { MENU_ITEMS } from '@/assets/data/menu-items';

export const getMenuItems = () => {
  return MENU_ITEMS;
};

// ADD THIS NEW FUNCTION FOR FILTERED MENU ITEMS
export const getFilteredMenuItems = (filteredItems) => {
  return filteredItems || MENU_ITEMS;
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
  if (items instanceof Array) {
    for (const item of items) {
      const foundItem = getMenuItemFromURL(item, url);
      if (foundItem) {
        return foundItem;
      }
    }
  } else {
    if (items.url == url) return items;
    if (items.children != null) {
      for (const item of items.children) {
        if (item.url == url) return item;
      }
    }
  }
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
    if (child.isTitle) return true;
    if (child.children && child.children.length > 0) {
      return hasAccessibleChildren(child, permissionMap);
    }
    return permissionMap[child.key] || false;
  });
};