'use client';

import React from 'react';
import Link from 'next/link';

/**
 * TableLink Component
 * Standardized, declarative link component for table columns and entity views.
 *
 * @param {object} props
 * @param {string} [props.href] - Destination URL (e.g. `/salary/salary-structures/${id}`)
 * @param {string} [props.basePath] - Base path to prepend if `id` is provided (e.g. `/salary/salary-structures`)
 * @param {string|number} [props.id] - Entity record ID
 * @param {React.ReactNode} [props.children] - Main link content or text label
 * @param {string} [props.label] - Fallback label if `children` is omitted
 * @param {React.ReactNode} [props.subText] - Optional secondary text (e.g. subtitle, code, description)
 * @param {number|boolean} [props.subTextTruncate] - Max width (in px) or boolean for truncating subText
 * @param {'primary'|'dark'|'info'|'secondary'|string} [props.variant='primary'] - Text color variant
 * @param {string} [props.className=''] - Additional class name for the link/text
 * @param {string} [props.containerClassName=''] - Additional class name for the outer container
 * @param {boolean} [props.disabled=false] - Forces rendering as plain non-link text when true
 * @param {Function} [props.onClick] - Optional click handler
 * @param {boolean} [props.stopPropagation=false] - Whether to stop event propagation on click
 */
export default function TableLink({
  href,
  basePath,
  id,
  children,
  label,
  text,
  subText,
  subTextTruncate,
  variant = 'primary',
  className = '',
  containerClassName = '',
  disabled = false,
  onClick,
  stopPropagation = false,
  ...restProps
}) {
  const content = children !== undefined ? children : (label || text || '—');

  // Compute resolved target URL
  let resolvedHref = href;
  if (!resolvedHref && basePath && id !== undefined && id !== null && id !== '') {
    resolvedHref = `${basePath.replace(/\/$/, '')}/${id}`;
  }

  const isLink = !disabled && Boolean(resolvedHref);
  const colorClass =
    variant === 'dark' ? 'text-dark' : variant ? `text-${variant}` : 'text-primary';
  const linkClasses = `fw-semibold ${colorClass} text-decoration-none row-hover-underline ${className}`.trim();
  const plainClasses = `fw-semibold ${colorClass} ${className}`.trim();

  const handleClick = (e) => {
    if (stopPropagation) {
      e.stopPropagation();
    }
    if (onClick) {
      onClick(e);
    }
  };

  const truncateStyle =
    typeof subTextTruncate === 'number'
      ? { maxWidth: `${subTextTruncate}px` }
      : undefined;

  const truncateClass = subTextTruncate ? 'text-truncate' : '';

  return (
    <div className={containerClassName || undefined}>
      {isLink ? (
        <Link
          href={resolvedHref}
          className={linkClasses}
          onClick={handleClick}
          {...restProps}
        >
          {content}
        </Link>
      ) : (
        <span className={plainClasses} {...restProps}>
          {content}
        </span>
      )}
      {subText ? (
        <div
          className={`text-muted fs-11 ${truncateClass}`.trim()}
          style={truncateStyle}
          title={typeof subText === 'string' ? subText : undefined}
        >
          {subText}
        </div>
      ) : null}
    </div>
  );
}
