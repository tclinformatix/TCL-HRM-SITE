/**
 * Resolves a given path into an absolute URL, prepending the browser's origin for local relative links.
 * @param {string} link - The link path or URL to resolve
 * @returns {string} - The absolute URL
 */
export const getAbsoluteUrl = (link) => {
  if (!link) return '';
  if (/^https?:\/\//i.test(link)) {
    return link;
  }
  // Anything else is a path on this site. A protocol-relative "//host" or a
  // "javascript:" value becomes a harmless path instead of leaving the app.
  const normalizedPath = link.startsWith('/') ? link : `/${link}`;
  if (typeof window !== 'undefined') {
    return `${window.location.origin}${normalizedPath}`;
  }
  return normalizedPath;
};
