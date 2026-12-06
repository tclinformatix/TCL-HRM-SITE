'use client';

import Link from 'next/link';
import { Badge } from 'react-bootstrap';
import { AppButton, StatusBadge, formatAmount } from '@/core';
import { otherSide } from '@/components/sales/intercompanyHelpers';
import { sameRate } from '../utils/poCalculations';

export const renderPoSourceRequisition = (record) => {
  if (record?.requisition_id && record?.requisition_detail?.requisition_id) {
    return (
      <Link
        href={`/requisition-management/requisition-details/${record.requisition_detail.requisition_id}`}
        rel="noopener noreferrer"
        target="_blank"
        className="requisition-no-link text-primary fw-semibold cursor-pointer font-monospace fs-13 text-decoration-none"
        title="Click to view Requisition Details"
      >
        {record.requisition_detail.requisition_no || '—'}
      </Link>
    );
  }
  return (
    <span className="text-dark fw-semibold font-monospace">
      {record?.requisition_no || '—'}
    </span>
  );
};

export const renderPoSourceRfq = (record, companyId) => {
  if (!record?.source_rfq) {
    return <span className="text-muted">—</span>;
  }
  const qs = companyId ? `?company_id=${companyId}` : '';
  return (
    <Link
      href={`/procurement-management/request-for-quotation/${record.source_rfq}${qs}`}
      rel="noopener noreferrer"
      target="_blank"
      className="text-primary fw-semibold font-monospace fs-13 text-decoration-none"
      title="Click to view Source RFQ"
    >
      {record.source_rfq_no || String(record.source_rfq)}
    </Link>
  );
};

export const renderPoDeliveryContact = (record) => (
  <span className="text-dark fw-medium">
    {record?.delivery_contact_person_name || '—'}
    {record?.delivery_contact_person_contact_no ? (
      <small className="text-muted ms-1 font-monospace">
        ({record.delivery_contact_person_contact_no})
      </small>
    ) : null}
  </span>
);

export const renderPoCreatedBy = (record) => (
  <span className="text-dark fw-medium">
    {record?.created_by_name || '—'}
    {record?.created_by ? (
      <small className="text-muted ms-1 font-monospace">
        ({record.created_by})
      </small>
    ) : null}
  </span>
);

export const renderPoDefaultRate = (rate, items = [], field) => {
  const differing = (items || []).filter((i) => !sameRate(i[field], rate)).length;
  return (
    <div className="d-flex flex-column">
      <span className="text-body-emphasis fs-13 fw-semibold font-monospace">
        {Number(rate || 0).toFixed(3)}%
      </span>
      {items.length > 0 &&
        (differing === 0 ? (
          <small className="text-success">
            {items.length === 1
              ? 'Used by the line'
              : `Used by all ${items.length} lines`}
          </small>
        ) : (
          <small className="text-warning-emphasis">
            {differing} of {items.length} line{items.length === 1 ? ' uses' : 's use'} a
            different rate
          </small>
        ))}
    </div>
  );
};

export const renderPoAdjustmentChips = (adjustments = []) => {
  if (!adjustments || !adjustments.length) {
    return (
      <span className="text-muted fs-13">
        None — grand total equals the lines total.
      </span>
    );
  }
  return (
    <div className="d-flex flex-wrap gap-1">
      {adjustments.map((adj) => {
        const deduct = adj.direction === 'DEDUCT';
        return (
          <Badge
            key={adj.id || adj.name}
            bg={deduct ? 'danger-subtle' : 'success-subtle'}
            className={`fw-medium border ${
              deduct
                ? 'text-danger border-danger-subtle'
                : 'text-success border-success-subtle'
            }`}
            style={{ fontSize: '0.75rem' }}
          >
            {deduct ? '−' : '+'} {adj.name}
            <span className="font-monospace ms-1">
              {formatAmount(adj.amount)}
            </span>
          </Badge>
        );
      })}
    </div>
  );
};

export const renderIntercompanySummary = (summary) => {
  const side = otherSide(summary);
  if (!side) return null;
  const status = ['AWAITING_GRN', 'CANCELLED', 'EXCEPTION'].includes(
    summary.link_status
  )
    ? summary.link_status
    : summary.status;

  return (
    <div>
      <div className="d-flex align-items-center gap-2 flex-wrap fs-13">
        {side.href ? (
          <Link href={side.href} className="fw-semibold font-monospace">
            {side.number}
          </Link>
        ) : (
          <span className="fw-semibold text-muted">{side.number}</span>
        )}
        {status && <StatusBadge value={status} />}
      </div>
      {summary.message && (
        <div className="fs-12 text-danger mt-1">{summary.message}</div>
      )}
    </div>
  );
};

export const renderTermsPreviewButton = (onOpenTermsModal) => (
  <AppButton
    variant="link"
    size="sm"
    className="p-0 text-primary fw-semibold"
    onClick={() => onOpenTermsModal?.()}
    icon="solar:eye-broken"
  >
    <span>Terms &amp; Conditions</span>
  </AppButton>
);
