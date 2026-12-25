'use client';

import React, { useMemo } from 'react';
import { Badge, Card, CardBody, CardHeader, Spinner, Table } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatAmount } from '@/utils/numberFormatter';
import { guideAnchor } from '@/guidance/anchor';
import VoucherLink from '../ui/VoucherLink';
import { computeJournalTotals, normalizeAccountingVouchers } from './documentHelpers';

/**
 * Standard Architecture D GL Preview Panel (`GLPreviewPanel`).
 *
 * Displays anticipated Dr/Cr journal lines before a post/certify action using
 * exact `erpMoney` fixed-point arithmetic (zero IEEE-754 drift).
 *
 * Can be rendered standalone (`bare={false}`, default) or embedded inside
 * `AccountingTraceCard` (`bare={true}`).
 */
export function GLPreviewPanel({
  lines = [],
  title = 'GL Impact Preview',
  note = '',
  decimals = 2,
  currencySymbol = '',
  emptyText = 'No GL impact for these figures.',
  bare = false,
  className = '',
}) {
  const safeLines = useMemo(() => (Array.isArray(lines) ? lines : []), [lines]);
  const summary = useMemo(
    () => computeJournalTotals(safeLines, { debitKey: 'debit', creditKey: 'credit', decimals }),
    [safeLines, decimals]
  );

  const fmt = (val) => `${currencySymbol}${formatAmount(val, decimals)}`;

  const innerContent = (
    <div data-testid="gl-preview-panel" data-balanced={String(summary.balanced)}>
      <div className="d-flex align-items-center justify-content-between gap-2 pb-2 mb-2 border-bottom flex-wrap">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:bill-list-bold-duotone" className="fs-18 text-primary" />
          <span className="fw-semibold text-body-emphasis fs-13">{title}</span>
        </div>

        <div className="d-flex align-items-center gap-2">
          {!summary.balanced && safeLines.length > 0 && (
            <small className="font-monospace text-danger fw-semibold">
              Diff: {fmt(summary.absDifference)}
            </small>
          )}
          <Badge
            bg={summary.balanced ? 'success' : 'danger'}
            className={
              summary.balanced
                ? 'badge-soft-success border border-success border-opacity-25 fs-11 fw-medium'
                : 'badge-soft-danger border border-danger border-opacity-25 fs-11 fw-medium'
            }
          >
            <IconifyIcon
              icon={summary.balanced ? 'solar:check-circle-bold' : 'solar:danger-triangle-bold'}
              className="me-1"
            />
            {summary.balanced ? 'Balanced' : 'Unbalanced'}
          </Badge>
        </div>
      </div>

      {safeLines.length === 0 ? (
        <div className="text-center py-3 text-muted fs-12">
          <IconifyIcon icon="solar:notes-broken" className="fs-22 opacity-50 d-block mx-auto mb-1" />
          {emptyText}
        </div>
      ) : (
        <div className="table-responsive">
          <Table size="sm" borderless className="mb-0 align-middle fs-13">
            <thead>
              <tr className="text-muted text-uppercase fs-11 border-bottom">
                <th className="ps-0">Account</th>
                <th className="text-end" style={{ width: '24%' }}>
                  Debit
                </th>
                <th className="text-end pe-0" style={{ width: '24%' }}>
                  Credit
                </th>
              </tr>
            </thead>
            <tbody>
              {safeLines.map((line, idx) => (
                <tr key={line.id || `${line.account || 'gl'}-${idx}`} className="border-bottom">
                  <td className="ps-0 py-2">
                    <div className="fw-semibold text-body-emphasis d-flex align-items-center gap-2 flex-wrap">
                      <span>{line.account || line.account_name || '—'}</span>
                      {line.accountCode && (
                        <code className="fs-11 text-primary">{line.accountCode}</code>
                      )}
                      {line.costCenter && (
                        <Badge bg="secondary" className="bg-opacity-10 text-secondary fs-10 fw-normal">
                          {line.costCenter}
                        </Badge>
                      )}
                    </div>
                    {line.description && (
                      <div className="text-muted fs-11">{line.description}</div>
                    )}
                  </td>
                  <td className="text-end py-2 font-monospace">
                    {Number(line.debit) ? (
                      fmt(line.debit)
                    ) : (
                      <span className="text-muted opacity-50">—</span>
                    )}
                  </td>
                  <td className="text-end py-2 pe-0 font-monospace">
                    {Number(line.credit) ? (
                      fmt(line.credit)
                    ) : (
                      <span className="text-muted opacity-50">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="fw-semibold">
                <td className="text-end text-muted fs-12 pt-2 pe-3 ps-0">Totals</td>
                <td className="text-end font-monospace text-primary pt-2">
                  {fmt(summary.totalDebit)}
                </td>
                <td className="text-end font-monospace text-primary pt-2 pe-0">
                  {fmt(summary.totalCredit)}
                </td>
              </tr>
            </tfoot>
          </Table>
        </div>
      )}

      {note && (
        <div className="d-flex align-items-center gap-1 text-muted fs-12 mt-2 pt-2 border-top">
          <IconifyIcon icon="solar:info-circle-broken" className="text-primary flex-shrink-0" />
          <span>{note}</span>
        </div>
      )}
    </div>
  );

  if (bare) {
    return <div className={className}>{innerContent}</div>;
  }

  return (
    <Card className={`border-0 shadow-sm mb-3 ${className}`.trim()}>
      <CardBody className="p-3">{innerContent}</CardBody>
    </Card>
  );
}

/**
 * Standard Architecture D Accounting Trace Card (`AccountingTraceCard`).
 *
 * Composes unified `VoucherLink` traceability (for posted / awaiting / reversed /
 * failed vouchers) alongside an optional `GLPreviewPanel` (for pre-posting Dr/Cr preview).
 */
export default function AccountingTraceCard({
  title = 'Accounting & GL Trace',
  titleIcon = 'solar:document-medicine-broken',
  record = null,
  vouchers = null,
  companyId = null,
  glLines = null,
  glTitle = 'GL Impact Preview',
  glNote = '',
  glDecimals = 2,
  currencySymbol = '',
  loading = false,
  headerActions = null,
  footer = null,
  emptyText = 'No accounting voucher generated yet.',
  hideWhenEmpty = false,
  guideId,
  className = '',
}) {
  const normalizedVouchers = useMemo(
    () => normalizeAccountingVouchers({ vouchers, record }),
    [vouchers, record]
  );

  const hasGlPreview = Array.isArray(glLines) && glLines.length > 0;
  const hasVouchers = normalizedVouchers.length > 0;

  if (hideWhenEmpty && !loading && !hasVouchers && !hasGlPreview) {
    return null;
  }

  return (
    <Card className={`border-0 shadow-sm mb-3 ${className}`.trim()} {...guideAnchor(guideId)}>
      <CardHeader className="py-2 border-bottom bg-transparent d-flex align-items-center justify-content-between gap-2 flex-wrap">
        <div className="d-flex align-items-center gap-2">
          {titleIcon && <IconifyIcon icon={titleIcon} className="fs-18 text-primary" />}
          <span className="fw-semibold text-body-emphasis fs-14">{title}</span>
          {hasVouchers && (
            <Badge
              bg="primary"
              className="badge-soft-primary border border-primary border-opacity-25 fs-11 fw-normal"
            >
              {normalizedVouchers.length}{' '}
              {normalizedVouchers.length === 1 ? 'voucher' : 'vouchers'}
            </Badge>
          )}
        </div>
        {headerActions && <div className="d-flex align-items-center gap-2">{headerActions}</div>}
      </CardHeader>

      <CardBody className="p-3">
        {loading ? (
          <div className="text-center py-4 text-muted fs-13">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading accounting trace...
          </div>
        ) : (
          <>
            {hasVouchers ? (
              <div className="d-flex flex-column gap-2">
                {normalizedVouchers.map((item) => (
                  <div
                    key={item.key}
                    className="d-flex align-items-center justify-content-between gap-2 flex-wrap border rounded-2 px-3 py-2 bg-body-tertiary"
                  >
                    <span className="text-muted fs-12 fw-medium">{item.label}</span>
                    <VoucherLink
                      voucher={item.voucher}
                      companyId={companyId}
                      href={item.href}
                    />
                  </div>
                ))}
              </div>
            ) : !hasGlPreview ? (
              <div className="text-center py-3 text-muted fs-13">
                <IconifyIcon
                  icon="solar:notebook-minimalistic-broken"
                  className="fs-24 opacity-50 d-block mx-auto mb-1"
                />
                {emptyText}
              </div>
            ) : null}

            {hasGlPreview && (
              <div className={hasVouchers ? 'mt-3 pt-3 border-top' : ''}>
                <GLPreviewPanel
                  bare
                  lines={glLines}
                  title={glTitle}
                  note={glNote}
                  decimals={glDecimals}
                  currencySymbol={currencySymbol}
                />
              </div>
            )}

            {footer && <div className="mt-3 pt-2 border-top">{footer}</div>}
          </>
        )}
      </CardBody>
    </Card>
  );
}
