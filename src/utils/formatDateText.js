import formatDate from './formatDate';

/**
 * Global ERP Display Date Formatter.
 * Formats dates throughout the system as DD-MM-YYYY with a fallback dash ('—').
 *
 * @param {string|number|Date} dateString - The date to format
 * @param {string} [fallback='—'] - Fallback when empty or null
 * @returns {string} - Formatted DD-MM-YYYY date
 */
const formatDateText = (dateString, fallback = '—') => {
  return formatDate(dateString, fallback);
};

export default formatDateText;