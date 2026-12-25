'use client';

import { IconifyIcon } from '@/core';

export const renderCsCodeLink = ({ href, children, title }) => {
  if (!href) {
    return (
      <span className="font-monospace text-dark fw-semibold">
        {children || '—'}
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary fw-semibold cursor-pointer font-monospace fs-13 text-decoration-none"
      title={title}
    >
      {children || '—'}
    </a>
  );
};

export const renderCsPoCountButton = (count, onOpenPoModal) => (
  <span className="d-inline-flex align-items-center gap-2">
    <span className="font-monospace text-dark fw-semibold">{count}</span>
    <button
      type="button"
      className="btn btn-link text-primary p-0 border-0 shadow-none d-inline-flex align-items-center"
      onClick={() => onOpenPoModal?.()}
      disabled={count === 0}
      title="View Purchase Orders"
      aria-label="View Purchase Orders"
    >
      <IconifyIcon icon="solar:eye-broken" className="fs-16" />
    </button>
  </span>
);

export const renderCsActor = (name, code) => (
  <span className="text-dark">
    {name || '—'}{' '}
    {code ? (
      <span className="text-muted small font-monospace">({code})</span>
    ) : null}
  </span>
);

export const renderCsRecommendationNotes = (val) => (
  <p
    className="text-dark fw-medium bg-light p-3 rounded mb-0 border text-break"
    style={{ whiteSpace: 'pre-wrap' }}
  >
    {val || <span className="text-muted italic">No recommendation notes.</span>}
  </p>
);

export const renderCsRejectionReason = (val) => (
  <p className="text-danger fw-semibold bg-danger-subtle p-3 rounded mb-0 border border-danger-subtle text-break">
    {val}
  </p>
);
