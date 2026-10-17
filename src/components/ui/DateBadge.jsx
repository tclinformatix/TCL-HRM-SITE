'use client';

import React from 'react';
import AppBadge from './AppBadge';
import formatDateText from '@/utils/formatDateText';

/**
 * DateBadge — Standardized, theme-aware badge for dates across tables, modals, and detail cards.
 *
 * Guarantees crisp visibility in both light and dark modes with font-monospace
 * tabular numerals and an optional calendar icon.
 *
 * @param {object} props
 * @param {string|Date} props.value - Date value to display
 * @param {'primary'|'secondary'|'info'|'success'|'dark'|'warning'} [props.variant='primary']
 * @param {boolean} [props.showIcon=true] - Display leading calendar icon
 * @param {boolean} [props.format=false] - Format raw ISO using formatDateText
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {boolean} [props.pill=false]
 * @param {string} [props.className]
 */
export default function DateBadge({
  value,
  date,
  children,
  variant = 'primary',
  showIcon = true,
  format = true,
  size = 'md',
  pill = false,
  className = '',
  ...props
}) {
  const rawDate = value ?? date ?? children;
  if (!rawDate) return <span className="text-muted">—</span>;

  // Sanitize outline-* variants if passed
  const cleanVariant = String(variant).replace(/^outline-/, '') || 'primary';
  const displayDate = format ? formatDateText(rawDate) : String(rawDate);

  return (
    <AppBadge
      variant={cleanVariant}
      size={size}
      pill={pill}
      icon={showIcon ? 'solar:calendar-date-broken' : undefined}
      className={`font-monospace ${className}`.trim()}
      {...props}
    >
      {displayDate}
    </AppBadge>
  );
}

export { DateBadge };
