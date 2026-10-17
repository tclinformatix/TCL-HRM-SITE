/**
 * Global ERP Date Formatter.
 * Formats any date input (ISO string, Date instance, timestamp, or formatted string)
 * into the standardized DD-MM-YYYY format throughout the system.
 *
 * @param {string|number|Date} dateInput - The date to format
 * @param {string} [fallback=''] - Fallback string if date is null, undefined, or empty
 * @returns {string} - Formatted date string as DD-MM-YYYY or fallback
 */
const formatDate = (dateInput, fallback = '') => {
  if (dateInput === null || dateInput === undefined || dateInput === '') {
    return fallback;
  }

  // Handle String inputs
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    if (!trimmed) return fallback;

    // Direct ISO date pattern (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss...)
    // This avoids timezone shifts when parsing UTC dates into local time
    const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      const [, y, m, d] = isoMatch;
      return `${d.padStart(2, '0')}-${m.padStart(2, '0')}-${y}`;
    }

    // Already DD-MM-YYYY
    const hyphenMatch = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})/);
    if (hyphenMatch) {
      const [, d, m, y] = hyphenMatch;
      return `${d.padStart(2, '0')}-${m.padStart(2, '0')}-${y}`;
    }

    // DD/MM/YYYY
    const slashMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (slashMatch) {
      const [, d, m, y] = slashMatch;
      return `${d.padStart(2, '0')}-${m.padStart(2, '0')}-${y}`;
    }
  }

  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(date.getTime())) {
    return typeof dateInput === 'string' ? dateInput : fallback;
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};

export default formatDate;