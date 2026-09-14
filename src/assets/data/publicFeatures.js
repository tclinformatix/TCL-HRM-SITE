/**
 * Menu keys every authenticated user can reach without a grant.
 */
export const PUBLIC_FEATURES = ['analytics', 'settings'];

export const isPublicFeature = (key) => PUBLIC_FEATURES.includes(key);
