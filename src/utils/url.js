/**
 * Resolves a given path into an absolute URL, prepending the browser's origin for local relative links.
 * @param {string} link - The link path or URL to resolve
 * @returns {string} - The absolute URL
 */
export const getAbsoluteUrl = (link) => {
  if (!link) return '';
  if (link.startsWith('http') || link.startsWith('//')) {
    return link;
  }
  const normalizedPath = link.startsWith('/') ? link : `/${link}`;
  if (typeof window !== 'undefined') {
    return `${window.location.origin}${normalizedPath}`;
  }
  return normalizedPath;
};
