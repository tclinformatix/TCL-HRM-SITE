/**
 * Pure declarative builder for `src/assets/data/menu-items.js`.
 *
 * Keeps `src/config/featuresRegistry.js` as the single source of truth for
 * feature keys, labels, sidebar short labels (`menuLabel`), menu key aliases
 * (`menuKey`), and URLs, while `menu-items.js` owns only the visual navigation
 * hierarchy, section dividers, group icons, ordering, and hidden Django Feature
 * rows exported by `scripts/export-menu-features.mjs`.
 *
 * Uses a relative `.js` import so both Next.js/Vitest and standalone Node ESM
 * (`npm run export:menu`) execute without custom module loaders.
 */
import { FEATURES_REGISTRY } from '../../config/featuresRegistry.js';

/**
 * Create a non-clickable sidebar section divider (e.g. `MENU`, `ERP`).
 */
export const menuSection = (key, label) => ({
  key,
  label,
  isTitle: true,
});

/**
 * Create a collapsible sidebar group whose children automatically inherit
 * `parentKey: key` during `buildMenuTree()`.
 */
export const menuGroup = (key, label, icon, children = [], overrides = {}) => ({
  key,
  label,
  ...(icon ? { icon } : {}),
  ...overrides,
  children,
});

/**
 * Create a menu leaf hydrated directly from `FEATURES_REGISTRY`.
 * Throws immediately if `featureKey` is not registered, eliminating silent
 * URL/key drift between the sidebar and module configs.
 */
export const menuItem = (featureKey, overrides = {}) => {
  const feature = FEATURES_REGISTRY[featureKey];
  if (!feature) {
    throw new Error(
      `[menuBuilder] Unknown featureKey "${featureKey}" — register it in src/config/featuresRegistry.js first.`
    );
  }

  const key = overrides.key ?? feature.menuKey ?? feature.key;
  const label = overrides.label ?? feature.menuLabel ?? feature.label;
  const url = overrides.url !== undefined ? overrides.url : feature.url;

  const node = {
    key,
    label,
    ...(url ? { url } : {}),
  };

  for (const [prop, val] of Object.entries(overrides)) {
    if (prop === 'key' || prop === 'label' || prop === 'url' || val === undefined) continue;
    node[prop] = val;
  }

  return node;
};

/**
 * Create a hidden (`hideInMenu: true`) backend-permission-only or superseded
 * Feature row that is not a standalone registry module but must remain in
 * `menu-features.json` so existing Django `Feature` grants stay valid.
 */
export const hiddenItem = (key, label, url, overrides = {}) => ({
  key,
  label,
  ...(url ? { url } : {}),
  hideInMenu: true,
  ...overrides,
});

/**
 * Finalize a declarative menu tree:
 *  1. Recursively attaches `parentKey` from the enclosing group (preventing
 *     copy-paste `parentKey` mismatches).
 *  2. Asserts every non-title node has a unique `key` across the entire tree.
 */
export const buildMenuTree = (rawNodes) => {
  const seenKeys = new Set();

  const normalize = (nodes, parentKey = null) =>
    nodes.map((raw) => {
      if (raw.isTitle) {
        return { ...raw };
      }

      if (!raw.key) {
        throw new Error(`[menuBuilder] Menu node is missing a key: ${JSON.stringify(raw)}`);
      }
      if (seenKeys.has(raw.key)) {
        throw new Error(
          `[menuBuilder] Duplicate menu key "${raw.key}" detected under parent "${parentKey || 'root'}".`
        );
      }
      seenKeys.add(raw.key);

      const { children, parentKey: explicitParentKey, ...rest } = raw;
      const resolvedParent = explicitParentKey !== undefined ? explicitParentKey : parentKey;

      const next = {
        ...rest,
        ...(resolvedParent ? { parentKey: resolvedParent } : {}),
      };

      if (Array.isArray(children)) {
        next.children = normalize(children, raw.key);
      }

      return next;
    });

  return normalize(rawNodes, null);
};

/**
 * Flatten `MENU_ITEMS` into the hierarchical JSON shape consumed by HRM's
 * `manage.py sync_menu_features` and returned by `GET /api/menu-initialize`.
 * Shared between `scripts/export-menu-features.mjs` and `/api/menu-initialize`.
 */
export const extractMenuTree = (menuItems, isPublicFn = () => false) => {
  const toNode = (item) => {
    const children = (item.children ?? [])
      .filter((child) => !child.isTitle && !isPublicFn(child.key))
      .map(toNode);

    return {
      key: item.key,
      label: item.label,
      ...(children.length ? { children } : {}),
    };
  };

  const result = {};
  (menuItems || []).forEach((item) => {
    if (item.isTitle || isPublicFn(item.key)) return;

    const children = (item.children ?? [])
      .filter((child) => !child.isTitle && !isPublicFn(child.key))
      .map(toNode);

    result[item.key] = {
      label: item.label,
      ...(children.length ? { children } : {}),
    };
  });

  return result;
};
