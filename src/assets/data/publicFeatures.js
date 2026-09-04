/**
 * Menu keys every authenticated user can reach without a grant.
 *
 * These are deliberately NOT permission features: `scripts/export-menu-features.mjs`
 * strips them out of `menu-features.json`, so `sync_menu_features` never creates a
 * Feature row for them and `permission-check/bulk-check/` has nothing to match. Asking
 * the backend about one always answers "no".
 *
 * That is why this list has to be the single source of truth for all three layers —
 * the menu export, the sidebar filter, and the permission hooks. When the permission
 * hooks did not know about it, `/dashboards/analytics` asked for `analytics:view`, got
 * the inevitable `false`, and hung on a spinner that had no denied path.
 */
export const PUBLIC_FEATURES = ['analytics', 'settings'];

export const isPublicFeature = (key) => PUBLIC_FEATURES.includes(key);
