'use client';

import { Badge } from 'react-bootstrap';
import { IconifyIcon } from '@/core';

export const renderRfqCodeLink = ({ href, children, title }) => {
  if (!href) {
    return (
      <span className="text-dark fw-semibold font-monospace">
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

export const renderActorWithCode = (name, code) => (
  <span className="text-dark fw-medium">
    {name || '—'}{' '}
    <span className="text-muted small font-monospace">({code || '—'})</span>
  </span>
);

export const renderRfqSelectedSuppliers = (
  list,
  { activeCompanyId, onOpenSupplierQuotation } = {}
) => (
  <div className="d-flex flex-wrap gap-2">
    {Array.isArray(list) && list.length > 0 ? (
      list.map((s) => (
        <Badge
          as="button"
          type="button"
          key={s.supplier_quotation_pk || s.id}
          bg="primary-subtle"
          className="selected-supplier-badge text-primary border border-none fs-14 py-1 px-1 d-inline-flex align-items-center gap-2 rounded-pill"
          onClick={() =>
            onOpenSupplierQuotation?.(s.supplier_quotation_pk, activeCompanyId)
          }
          title={`View ${s.supplier_name} quotation details`}
        >
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary text-white flex-shrink-0"
            style={{ width: 28, height: 28 }}
          >
            <IconifyIcon icon="solar:user-broken" className="fs-18" />
          </span>
          <span>{s.supplier_name}</span>
          {s.supplier_code && (
            <span className="text-muted fs-13 font-monospace">
              ({s.supplier_code})
            </span>
          )}
        </Badge>
      ))
    ) : (
      <span className="text-muted small">No suppliers selected.</span>
    )}
  </div>
);
