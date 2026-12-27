'use client';

import React from 'react';
import Link from 'next/link';
import { Card } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { guideAnchor } from '@/guidance/anchor';

/**
 * KpiStrip — Single-surface horizontal instrument strip holding N metrics side by side.
 *
 * Replaces multiple separated cards with one clean bordered surface divided by 1px rules.
 * Supports clickable filter cells (`onClick` + `active`) and navigation links (`href` or `to` + `resolveRoute`).
 *
 * @param {object} props
 * @param {Array<{key?, label, value, sub?, icon?, variant?, href?, to?, onClick?, active?, hint?}>} props.items
 * @param {number} [props.minWidth=150] - Minimum px basis per cell before wrapping
 * @param {Function} [props.resolveRoute] - Optional route resolver for `item.to`
 * @param {string} [props.className='']
 * @param {string} [props.guideId]
 */
export default function KpiStrip({
  items = [],
  minWidth = 150,
  resolveRoute = null,
  className = '',
  guideId,
}) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <Card
      className={`border mb-0 ${className}`.trim()}
      style={{ borderRadius: '10px', overflow: 'hidden' }}
      {...guideAnchor(guideId)}
    >
      <div className="d-flex flex-wrap" style={{ marginTop: '-1px', marginLeft: '-1px' }}>
        {items.map((it, idx) => (
          <KpiCell
            key={it.key || it.label || idx}
            item={it}
            minWidth={minWidth}
            resolveRoute={resolveRoute}
          />
        ))}
      </div>
    </Card>
  );
}

function KpiCell({ item, minWidth, resolveRoute }) {
  const {
    label,
    value,
    sub,
    icon,
    variant = 'primary',
    href: directHref,
    to,
    onClick,
    active = false,
    hint,
  } = item;

  const href = directHref || (to ? (typeof resolveRoute === 'function' ? resolveRoute(to) : to) : null);
  const interactive = Boolean(href || onClick);

  const body = (
    <div
      className={`d-flex align-items-start gap-2 px-3 py-3 kpi-strip-cell${
        interactive ? ' kpi-strip-cell-interactive' : ''
      }${active ? ' is-active' : ''}`}
      style={{
        flex: `1 1 ${minWidth}px`,
        minWidth: 0,
        boxShadow: active
          ? `inset 1px 0 0 var(--bs-border-color), inset 0 1px 0 var(--bs-border-color), inset 0 -2px 0 var(--bs-${variant})`
          : 'inset 1px 0 0 var(--bs-border-color), inset 0 1px 0 var(--bs-border-color)',
        backgroundColor: active ? `rgba(var(--bs-${variant}-rgb), 0.08)` : undefined,
        cursor: interactive ? 'pointer' : 'default',
      }}
    >
      {icon && (
        <span
          className="flex-shrink-0 d-flex align-items-center justify-content-center mt-1"
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '9px',
            backgroundColor: `rgba(var(--bs-${variant}-rgb), 0.12)`,
          }}
        >
          <IconifyIcon icon={icon} className={`text-${variant}`} style={{ width: '16px', height: '16px' }} />
        </span>
      )}
      <span className="min-w-0 flex-grow-1">
        <span
          className="d-block text-muted text-uppercase fw-semibold text-truncate"
          style={{
            fontSize: '0.6875rem',
            letterSpacing: '0.05em',
            lineHeight: 1.3,
            marginBottom: '4px',
          }}
          title={hint || label}
        >
          {label}
        </span>
        <span
          className={`d-block fw-bold text-${variant === 'secondary' ? 'body' : variant}`}
          title={value === null || value === undefined ? undefined : String(value)}
          style={{
            fontSize: '1.2rem',
            lineHeight: 1.2,
            letterSpacing: '-0.02em',
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {value ?? '—'}
        </span>
        {sub && (
          <span
            className="d-block text-muted text-truncate"
            style={{
              fontSize: '0.75rem',
              lineHeight: 1.35,
              marginTop: '4px',
            }}
            title={sub}
          >
            {sub}
          </span>
        )}
      </span>
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="text-decoration-none d-flex"
        style={{ flex: `1 1 ${minWidth}px`, minWidth: 0 }}
      >
        {body}
      </Link>
    );
  }

  if (onClick) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-pressed={item.active === undefined ? undefined : active}
        onClick={onClick}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onClick(event);
          }
        }}
        className="d-flex"
        style={{ flex: `1 1 ${minWidth}px`, minWidth: 0 }}
      >
        {body}
      </div>
    );
  }

  return body;
}
