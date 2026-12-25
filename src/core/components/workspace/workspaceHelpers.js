import { FEATURES_REGISTRY } from '@/config/featuresRegistry';

export const DEFAULT_WORKSPACE_ACTIONS = [
  'view',
  'create',
  'update',
  'delete',
  'export',
  'audit-view',
  'audit-view-model',
];

export const DEFAULT_CLEAR_ON_TAB_CHANGE = ['page', 'page_size', 'search'];

/**
 * Converts a kebab-case or snake_case action token into camelCase and snake_case aliases.
 */
function registerActionAliases(target, action, allowed) {
  const token = String(action || '').trim();
  if (!token) return;
  const camel = token.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
  const snake = token.replace(/-/g, '_');
  const kebab = token.replace(/_/g, '-');
  target[token] = allowed;
  target[camel] = allowed;
  target[snake] = allowed;
  target[kebab] = allowed;
}

/**
 * Normalizes a single workspace tab descriptor (supporting `key` / legacy `eventKey`
 * and 2-level `subTabs` / `children`).
 */
export function normalizeWorkspaceTab(tab) {
  if (!tab || typeof tab !== 'object') return null;
  const key = String(tab.key ?? tab.eventKey ?? '').trim();
  if (!key) return null;

  const rawSubTabs = Array.isArray(tab.subTabs)
    ? tab.subTabs
    : Array.isArray(tab.children)
      ? tab.children
      : null;

  const subTabs = rawSubTabs
    ? rawSubTabs.map(normalizeWorkspaceTab).filter(Boolean)
    : [];

  return {
    ...tab,
    key,
    eventKey: key,
    feature: tab.feature || tab.config?.featureName || null,
    subTabs,
  };
}

/**
 * Recursively normalizes an array of 1- or 2-level workspace tab descriptors.
 */
export function normalizeWorkspaceTabs(tabs = []) {
  if (!Array.isArray(tabs)) return [];
  return tabs.map(normalizeWorkspaceTab).filter(Boolean);
}

/**
 * Extracts default action list for a feature key from `FEATURES_REGISTRY` or fallback defaults.
 */
function resolveActionsForFeature(featureKey, explicitActions = null) {
  const registryActions = FEATURES_REGISTRY[featureKey]?.actions || [];
  const merged = new Set([
    ...DEFAULT_WORKSPACE_ACTIONS,
    ...registryActions,
    ...(Array.isArray(explicitActions) ? explicitActions : []),
  ]);
  return Array.from(merged);
}

/**
 * Walks all 1- & 2-level tabs plus hub-level `config` / `features` declarations to build
 * one combined `{ [featureKey]: string[] }` map for `useBulkPagePermissions`.
 */
export function collectWorkspaceFeatureConfig(tabs = [], { config = null, features = null } = {}) {
  const result = {};

  const addFeature = (featureKey, actions = null) => {
    if (!featureKey || typeof featureKey !== 'string') return;
    const list = resolveActionsForFeature(featureKey, actions);
    if (!result[featureKey]) {
      result[featureKey] = [];
    }
    const existing = new Set(result[featureKey]);
    list.forEach((act) => {
      if (!existing.has(act)) {
        existing.add(act);
        result[featureKey].push(act);
      }
    });
  };

  if (config?.featureName) {
    addFeature(
      config.featureName,
      config.scopedPermissions || config.listPermissions || config.detailsPermissions
    );
  }

  if (Array.isArray(features)) {
    features.forEach((item) => {
      if (typeof item === 'string') {
        addFeature(item);
      } else if (item && typeof item === 'object') {
        addFeature(
          item.featureName || item.feature || item.key,
          item.actions || item.listPermissions || item.permissions
        );
      }
    });
  } else if (features && typeof features === 'object') {
    Object.entries(features).forEach(([featureKey, actions]) => {
      addFeature(featureKey, Array.isArray(actions) ? actions : null);
    });
  }

  const walk = (list) => {
    (list || []).forEach((tab) => {
      if (!tab) return;
      const featureKey = tab.feature || tab.config?.featureName;
      if (featureKey) {
        const extra = [
          ...(Array.isArray(tab.permissions) ? tab.permissions : []),
          ...(Array.isArray(tab.config?.listPermissions) ? tab.config.listPermissions : []),
          ...(Array.isArray(tab.config?.detailsPermissions) ? tab.config.detailsPermissions : []),
          ...(typeof tab.permission === 'string' ? [tab.permission] : []),
        ];
        addFeature(featureKey, extra);
      }
      if (Array.isArray(tab.subTabs) && tab.subTabs.length > 0) {
        walk(tab.subTabs);
      }
    });
  };

  walk(normalizeWorkspaceTabs(tabs));
  return result;
}

/**
 * Converts a normalized `can` object into legacy camelCase `uiPermissions` (`canView`, `canCreate`, etc.)
 * to simplify incremental migration of complex existing tab components.
 */
export function toUiPermissions(can = {}, { isSuperUser = false } = {}) {
  return {
    canView: Boolean(can.view),
    canCreate: Boolean(can.create),
    canUpdate: Boolean(can.update),
    canDelete: Boolean(can.delete),
    canExport: Boolean(can.export),
    canApprove: Boolean(can.approve),
    canPost: Boolean(can.post),
    canReverse: Boolean(can.reverse),
    canAuditView: Boolean(can.auditView || can['audit-view']),
    canAuditViewModel: Boolean(can.auditViewModel || can['audit-view-model']),
    isSuperUser: Boolean(isSuperUser),
  };
}

/**
 * Transforms raw `useBulkPagePermissions` output (`{ [feature]: { [action]: bool } }`)
 * into normalized `canByFeature` maps with camelCase / snake_case / kebab-case aliases.
 */
export function buildFeatureCanMap(
  rawPermissions = {},
  featuresConfig = {},
  { isSuperUser = false } = {}
) {
  const map = {};
  const featureKeys = new Set([
    ...Object.keys(featuresConfig || {}),
    ...Object.keys(rawPermissions || {}),
  ]);

  featureKeys.forEach((featureKey) => {
    const can = {};
    const actions = Array.from(
      new Set([
        ...(featuresConfig[featureKey] || []),
        ...Object.keys(rawPermissions[featureKey] || {}),
      ])
    );

    actions.forEach((action) => {
      const allowed = isSuperUser ? true : Boolean(rawPermissions[featureKey]?.[action]);
      registerActionAliases(can, action, allowed);
    });

    const hasBulk = Boolean(
      can.bulkUploadExcel ||
        can.bulkUploadCsv ||
        can.bulkUploadJson ||
        can['bulk-upload'] ||
        can.bulkUpload
    );
    can.bulkUpload = hasBulk;
    can.bulk_upload = hasBulk;
    can['bulk-upload'] = hasBulk;

    map[featureKey] = can;
  });

  return map;
}

/**
 * Evaluates whether a single tab descriptor is visible and permitted for the current user.
 */
export function evaluateTabAccess(tab, { can = {}, canByFeature = {}, scope = null } = {}) {
  if (!tab) return false;

  if (tab.visible !== undefined) {
    const isVisible =
      typeof tab.visible === 'function'
        ? tab.visible({ can, canByFeature, scope })
        : tab.visible;
    if (!isVisible) return false;
  }

  const featureKey = tab.feature || tab.config?.featureName;
  if (featureKey && canByFeature && Object.prototype.hasOwnProperty.call(canByFeature, featureKey)) {
    const featureCan = canByFeature[featureKey] || {};
    if (typeof tab.permission === 'function') {
      return Boolean(tab.permission(featureCan, { can, canByFeature, scope }));
    }
    if (typeof tab.permission === 'boolean') {
      return tab.permission;
    }
    const action = typeof tab.permission === 'string' ? tab.permission : 'view';
    return Boolean(featureCan[action]);
  }

  if (tab.permission !== undefined) {
    if (typeof tab.permission === 'function') {
      return Boolean(tab.permission(can, { canByFeature, scope }));
    }
    if (typeof tab.permission === 'string') {
      return Boolean(can[tab.permission]);
    }
    if (typeof tab.permission === 'boolean') {
      return tab.permission;
    }
  }

  return true;
}

/**
 * Recursively filters a 1- or 2-level tab tree down to permitted, visible tabs.
 * A parent group that defines `subTabs` is automatically hidden if none of its `subTabs`
 * are permitted (preventing empty parent tabs).
 */
export function filterPermittedWorkspaceTabs(tabs = [], ctx = {}) {
  const normalized = normalizeWorkspaceTabs(tabs);
  const out = [];

  normalized.forEach((tab) => {
    if (!evaluateTabAccess(tab, ctx)) return;

    if (tab.subTabs && tab.subTabs.length > 0) {
      const permittedSubTabs = tab.subTabs.filter((sub) =>
        evaluateTabAccess(sub, ctx)
      );
      if (permittedSubTabs.length === 0) return;
      out.push({
        ...tab,
        subTabs: permittedSubTabs,
      });
      return;
    }

    out.push(tab);
  });

  return out;
}

/**
 * Resolves the active 1-level (`tab`) and 2-level (`sub_tab`) state from URL parameters
 * and permitted tabs, including automatic fallback & redirect detection for invalid or
 * forbidden deep links.
 */
export function resolveWorkspaceTabState({
  permittedTabs = [],
  urlTab = '',
  urlSubTab = '',
  defaultTab = '',
  defaultSubTab = '',
} = {}) {
  const permittedKeys = permittedTabs.map((t) => t.key);
  const fallbackTab =
    defaultTab && permittedKeys.includes(defaultTab)
      ? defaultTab
      : permittedKeys[0] || '';

  const hasValidUrlTab = Boolean(urlTab && permittedKeys.includes(urlTab));
  const activeTab = hasValidUrlTab ? urlTab : fallbackTab;
  const needsTabRedirect = Boolean(urlTab && !hasValidUrlTab && fallbackTab);

  const activeTabConfig =
    permittedTabs.find((t) => t.key === activeTab) || null;

  const permittedSubTabs = activeTabConfig?.subTabs || [];
  const permittedSubKeys = permittedSubTabs.map((s) => s.key);

  let activeSubTab = '';
  let activeSubTabConfig = null;
  let needsSubTabRedirect = false;

  if (permittedSubTabs.length > 0) {
    const preferredSub = activeTabConfig.defaultSubTab || defaultSubTab;
    const fallbackSub =
      preferredSub && permittedSubKeys.includes(preferredSub)
        ? preferredSub
        : permittedSubKeys[0] || '';

    const hasValidUrlSub = Boolean(urlSubTab && permittedSubKeys.includes(urlSubTab));
    activeSubTab = hasValidUrlSub ? urlSubTab : fallbackSub;
    needsSubTabRedirect = Boolean(urlSubTab && !hasValidUrlSub && fallbackSub);
    activeSubTabConfig =
      permittedSubTabs.find((s) => s.key === activeSubTab) || null;
  }

  return {
    activeTab,
    activeTabConfig,
    activeSubTab,
    activeSubTabConfig,
    activeLeafConfig: activeSubTabConfig || activeTabConfig,
    permittedSubTabs,
    needsTabRedirect,
    needsSubTabRedirect,
  };
}

/**
 * Builds the next URL for a 1- or 2-level workspace tab switch while preserving
 * allowlisted scope parameters and clearing stale per-tab pagination/filter parameters.
 */
export function buildWorkspaceTabUrl({
  pathname = '/',
  currentSearch = '',
  tabKey = 'tab',
  subTabKey = 'sub_tab',
  nextTab = '',
  nextSubTab,
  preserveParams = null,
  clearParams = DEFAULT_CLEAR_ON_TAB_CHANGE,
  extraParams = null,
} = {}) {
  const existing = new URLSearchParams(
    typeof currentSearch === 'string'
      ? currentSearch.replace(/^\?/, '')
      : currentSearch?.toString?.() || ''
  );

  let next;
  if (Array.isArray(preserveParams)) {
    next = new URLSearchParams();
    preserveParams.forEach((key) => {
      const val = existing.get(key);
      if (val !== null && val !== '') {
        next.set(key, val);
      }
    });
  } else {
    next = new URLSearchParams(existing.toString());
    (clearParams || []).forEach((key) => next.delete(key));
  }

  if (nextTab) {
    next.set(tabKey, nextTab);
  } else {
    next.delete(tabKey);
  }

  if (nextSubTab !== undefined) {
    if (nextSubTab) {
      next.set(subTabKey, nextSubTab);
    } else {
      next.delete(subTabKey);
    }
  }

  if (extraParams && typeof extraParams === 'object') {
    Object.entries(extraParams).forEach(([key, val]) => {
      if (val === null || val === undefined || val === '') {
        next.delete(key);
      } else {
        next.set(key, String(val));
      }
    });
  }

  const qs = next.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}
