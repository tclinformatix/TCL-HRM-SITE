'use client';

import { Badge } from 'react-bootstrap';
import { sanitizeHtml } from '@/utils/sanitizeHtml';

export const renderTermsStatusBadge = (val) => (
  <Badge bg={val ? 'success' : 'secondary'} className="fw-semibold fs-11">
    {val ? 'Active' : 'Inactive'}
  </Badge>
);

export const renderTermsHtml = (val) => (
  <div
    className="p-3 rounded border bg-light-subtle text-dark fs-13 ql-editor h-auto"
    style={{ wordBreak: 'break-word', minHeight: '100px' }}
    dangerouslySetInnerHTML={{
      __html: val ? sanitizeHtml(val) : '—',
    }}
  />
);

export const renderAssignedSuppliers = (list) => (
  <div className="d-flex flex-wrap gap-1">
    {Array.isArray(list) && list.length > 0 ? (
      list.map((sup) => (
        <Badge
          key={sup.id}
          bg="primary-subtle"
          className="text-primary border border-primary-subtle px-2 py-1 fs-11"
        >
          {sup.supplier_name}
        </Badge>
      ))
    ) : (
      <span className="text-muted fs-12">No suppliers assigned</span>
    )}
  </div>
);
