import { useMemo } from 'react';

/**
 * Calculates the last working day given a notice period start date and duration in days.
 * Formats strictly to 'YYYY-MM-DD' without local timezone shift artifacts.
 *
 * @param {string|Date} startDate - Start date (YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, or Date)
 * @param {number|string} [days=0] - Number of days to add
 * @returns {string|null} - Formatted date string (YYYY-MM-DD) or null if invalid
 */
export function calculateLastWorkingDay(startDate, days = 0) {
  if (!startDate) return null;
  const numDays = Number(days) || 0;

  let y, m, d;
  if (typeof startDate === 'string') {
    const trimmed = startDate.trim();
    if (!trimmed) return null;

    const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      y = Number(isoMatch[1]);
      m = Number(isoMatch[2]) - 1;
      d = Number(isoMatch[3]);
    } else {
      const ddmmyyyyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
      if (ddmmyyyyMatch) {
        d = Number(ddmmyyyyMatch[1]);
        m = Number(ddmmyyyyMatch[2]) - 1;
        y = Number(ddmmyyyyMatch[3]);
      }
    }
  } else if (startDate instanceof Date && !isNaN(startDate.getTime())) {
    y = startDate.getFullYear();
    m = startDate.getMonth();
    d = startDate.getDate();
  }

  if (y === undefined) {
    const parsed = new Date(startDate);
    if (isNaN(parsed.getTime())) return null;
    y = parsed.getFullYear();
    m = parsed.getMonth();
    d = parsed.getDate();
  }

  const result = new Date(y, m, d + numDays);
  if (isNaN(result.getTime())) return null;

  const pad = (n) => String(n).padStart(2, '0');
  return `${result.getFullYear()}-${pad(result.getMonth() + 1)}-${pad(result.getDate())}`;
}

/**
 * React hook to compute the last working day reactively with useMemo.
 *
 * @param {string|Date} startDate - Notice start date
 * @param {number|string} days - Notice period duration in days
 * @returns {string|null} - Formatted date string (YYYY-MM-DD) or null
 */
export function useLastWorkingDay(startDate, days) {
  return useMemo(() => calculateLastWorkingDay(startDate, days), [startDate, days]);
}

export default calculateLastWorkingDay;
