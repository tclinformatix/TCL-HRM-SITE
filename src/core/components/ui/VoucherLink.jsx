'use client';

import React from 'react';
import Link from 'next/link';
import { Badge, OverlayTrigger, Tooltip } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Unified Voucher status metadata covering both ERP document vouchers and HRM payroll/loan vouchers.
 */
const VOUCHER_STATES = {
  SUBMITTED: {
    bg: 'warning',
    text: 'dark',
    variant: 'warning',
    icon: 'solar:clock-circle-bold',
    label: 'Awaiting posting',
    tip: 'Created by this document and waiting for Finance to verify and post it to the general ledger.',
  },
  RESUBMITTED: {
    bg: 'warning',
    text: 'dark',
    variant: 'warning',
    icon: 'solar:clock-circle-bold',
    label: 'Awaiting posting',
    tip: 'Corrected and sent back for Finance verification and posting.',
  },
  DRAFT: {
    bg: 'secondary',
    variant: 'secondary',
    icon: 'solar:pen-2-broken',
    label: 'Returned to Finance',
    tip: 'Returned by a verifier to fix an account or cost center before posting.',
  },
  POSTED: {
    bg: 'success',
    variant: 'success',
    icon: 'solar:check-circle-bold',
    label: 'Posted',
    tip: 'Verified and posted to the general ledger.',
  },
  ARCHIVED: {
    bg: 'dark',
    variant: 'secondary',
    icon: 'solar:archive-down-minimlistic-broken',
    label: 'Archived',
    tip: 'The document was reversed before posting, so this voucher was withdrawn and will never post.',
  },
  REVERSED: {
    bg: 'danger',
    variant: 'secondary',
    icon: 'solar:undo-left-round-bold',
    label: 'Reversed',
    tip: 'Posted and later reversed by a mirror reversing journal entry.',
  },
  CANCELLED: {
    bg: 'secondary',
    variant: 'secondary',
    icon: 'solar:close-circle-bold',
    label: 'Cancelled',
    tip: 'Undone before posting; no general ledger effect.',
  },
  FAILED: {
    bg: 'danger',
    variant: 'danger',
    icon: 'solar:danger-triangle-bold',
    label: 'Not posted',
    tip: 'Voucher creation failed. Check the error message for missing GL accounts or assignments.',
  },
};

/**
 * Resolves the canonical Accounting voucher detail route URL.
 */
export function voucherHref(voucherOrEntryId, companyId = null) {
  const entryId =
    voucherOrEntryId && typeof voucherOrEntryId === 'object'
      ? voucherOrEntryId.journal_entry_id ?? voucherOrEntryId.entry_id ?? voucherOrEntryId.id
      : voucherOrEntryId;
  if (!entryId) return null;
  const query = companyId ? `?comp=${encodeURIComponent(companyId)}` : '';
  return `/accounting/voucher-details/${entryId}${query}`;
}

/**
 * Standalone voucher status badge with hover explanation tooltip.
 */
export function VoucherStatusBadge({ status, className = 'fs-11', subtle = false }) {
  if (!status) return null;
  const state = VOUCHER_STATES[String(status).toUpperCase()];
  if (!state) {
    return (
      <Badge bg="secondary" className={className}>
        {status}
      </Badge>
    );
  }

  const badgeEl = subtle ? (
    <Badge
      bg={`${state.variant}-subtle`}
      className={`text-${state.variant} fw-semibold ${className}`.trim()}
      style={{ cursor: 'help' }}
    >
      {state.label}
    </Badge>
  ) : (
    <Badge bg={state.bg} text={state.text} className={className} style={{ cursor: 'help' }}>
      {state.label}
    </Badge>
  );

  return (
    <OverlayTrigger placement="top" overlay={<Tooltip>{state.tip}</Tooltip>}>
      {badgeEl}
    </OverlayTrigger>
  );
}

/**
 * Unified VoucherLink (Single Source of Truth for HRM & ERP)
 *
 * Seamlessly accepts BOTH prop contracts:
 * - ERP flat props: `{ entryId, docNo, status, company, href, newTab }`
 * - HRM/Payroll object props: `{ voucher: { journal_entry_id, voucher_no, status, last_error }, companyId, showStatus, emptyLabel }`
 */
export default function VoucherLink({
  // ERP flat props
  entryId,
  docNo,
  status,
  company,
  href: explicitHref,
  newTab,
  // HRM object props
  voucher = null,
  companyId = null,
  showStatus = true,
  emptyLabel = '—',
  className = '',
}) {
  const isObjectMode = voucher !== null && voucher !== undefined;
  const resolvedCompany = company ?? companyId ?? null;
  const resolvedEntryId =
    entryId ?? voucher?.journal_entry_id ?? voucher?.entry_id ?? voucher?.id ?? null;
  const resolvedDocNo =
    docNo ?? voucher?.voucher_no ?? voucher?.doc_no ?? voucher?.entry_no ?? null;
  const resolvedStatus = status ?? voucher?.status ?? null;
  const normalizedStatus = resolvedStatus ? String(resolvedStatus).toUpperCase() : '';
  const lastError = voucher?.last_error || null;

  // Handle explicit FAILED voucher state (no voucher exists to open)
  if (normalizedStatus === 'FAILED') {
    return (
      <span className={`d-inline-flex align-items-center gap-1 flex-wrap ${className}`.trim()}>
        <Badge bg="danger-subtle" className="text-danger fw-semibold">
          <IconifyIcon icon={VOUCHER_STATES.FAILED.icon} className="me-1" />
          Not posted
        </Badge>
        {lastError && (
          <small
            className="text-danger text-truncate"
            style={{ maxWidth: '28rem' }}
            title={lastError}
          >
            {lastError}
          </small>
        )}
      </span>
    );
  }

  // Empty fallback when neither entryId nor docNo is present
  if (!resolvedEntryId && !resolvedDocNo) {
    return <span className={`text-muted fs-13 ${className}`.trim()}>{emptyLabel}</span>;
  }

  const resolvedHref =
    explicitHref ||
    (resolvedEntryId ? voucherHref(resolvedEntryId, resolvedCompany) : null);

  const openInNewTab = newTab !== undefined ? Boolean(newTab) : !isObjectMode;

  if (!resolvedHref) {
    return (
      <span className={`d-inline-flex align-items-center gap-1 flex-wrap ${className}`.trim()}>
        <span className="font-monospace fw-semibold fs-13">{resolvedDocNo || 'Voucher'}</span>
        {showStatus && resolvedStatus && (
          <VoucherStatusBadge status={resolvedStatus} subtle={isObjectMode} />
        )}
      </span>
    );
  }

  return (
    <span className={`d-inline-flex align-items-center gap-2 flex-wrap ${className}`.trim()}>
      <Link
        href={resolvedHref}
        className="d-inline-flex align-items-center gap-1 text-primary fw-semibold font-monospace fs-13 text-decoration-none"
        target={openInNewTab ? '_blank' : undefined}
        rel={openInNewTab ? 'noopener noreferrer' : undefined}
        title={`Open voucher ${resolvedDocNo || resolvedEntryId} in Accounting`}
      >
        <IconifyIcon icon="solar:file-text-broken" className="text-primary flex-shrink-0" />
        <span>{resolvedDocNo || 'View voucher'}</span>
        <IconifyIcon icon="solar:arrow-right-up-linear" className="fs-11 text-muted" />
      </Link>
      {showStatus && resolvedStatus && (
        <VoucherStatusBadge status={resolvedStatus} subtle={isObjectMode} />
      )}
    </span>
  );
}
