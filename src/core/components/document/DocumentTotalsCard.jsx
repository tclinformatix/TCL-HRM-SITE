'use client';

import React, { useMemo } from 'react';
import { Badge, Card, CardBody, CardHeader } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatAmount } from '@/utils/numberFormatter';
import { computeCommercialTotals, computeJournalTotals } from './documentHelpers';

function formatMoneyCell(value, { currencySymbol = '', currencyCode = '', decimals = 2, sign = '' } = {}) {
  const num = Number(value ?? 0);
  const formatted = formatAmount(Math.abs(num), decimals);
  const prefix = num < 0 ? '-' : sign;
  if (currencySymbol) return `${prefix}${currencySymbol}${formatted}`;
  if (currencyCode) return `${prefix}${currencyCode} ${formatted}`;
  return `${prefix}${formatted}`;
}

/**
 * Standard Architecture D Financial Totals & Double-Entry Balance Card (`DocumentTotalsCard`).
 *
 * Uses `erpMoney` fixed-point arithmetic (zero IEEE-754 drift) in two modes:
 * - `mode="commercial"` (default): Subtotal → Discount → Net → VAT/Tax → AIT → Charges → Grand Total
 * - `mode="journal"`: Double-entry Total Debit / Total Credit / Difference with Balanced/Unbalanced badge
 */
export default function DocumentTotalsCard({
  mode = 'commercial',
  totals: propTotals = null,
  lines = null,
  calcOptions = null,
  debitKey = 'debit',
  creditKey = 'credit',
  rows: customRows = null,
  extraRows = [],
  title = '',
  titleIcon = 'solar:calculator-minimalistic-broken',
  currencySymbol = '',
  currencyCode = '',
  decimals = 2,
  subtotalLabel = 'Subtotal',
  discountLabel = 'Discount',
  headerDiscountLabel = 'Header Discount',
  netLabel = 'Net Amount',
  taxLabel = 'VAT / Tax',
  aitLabel = 'AIT',
  shippingLabel = 'Shipping / Freight',
  otherChargesLabel = 'Other Charges',
  totalLabel = 'Grand Total',
  deductAit = false,
  showZeroRows = false,
  compact = false,
  footer = null,
  className = '',
}) {
  const isJournal = mode === 'journal';

  const resolvedJournal = useMemo(() => {
    if (!isJournal) return null;
    if (propTotals) {
      const dr = Number(propTotals.totalDebit ?? propTotals.debit ?? 0);
      const cr = Number(propTotals.totalCredit ?? propTotals.credit ?? 0);
      const computed = computeJournalTotals([{ debit: dr, credit: cr }], { decimals });
      return {
        ...computed,
        ...(propTotals.balanced !== undefined ? { balanced: Boolean(propTotals.balanced) } : {}),
      };
    }
    return computeJournalTotals(lines || [], { debitKey, creditKey, decimals });
  }, [isJournal, propTotals, lines, debitKey, creditKey, decimals]);

  const resolvedCommercial = useMemo(() => {
    if (isJournal) return null;
    if (propTotals) return propTotals;
    if (Array.isArray(lines)) {
      return computeCommercialTotals(lines, {
        deductAit,
        decimals,
        ...(calcOptions || {}),
      });
    }
    return {
      subtotal: 0,
      lineDiscountTotal: 0,
      headerDiscount: 0,
      discountTotal: 0,
      netTotal: 0,
      taxTotal: 0,
      aitTotal: 0,
      shippingCharge: 0,
      otherCharges: 0,
      grandTotal: 0,
    };
  }, [isJournal, propTotals, lines, calcOptions, deductAit, decimals]);

  const commercialRows = useMemo(() => {
    if (isJournal) return [];
    if (Array.isArray(customRows)) {
      return customRows.filter((r) => r && !r.hidden);
    }

    const t = resolvedCommercial || {};
    const list = [];
    const hasLineDiscount = Number(t.lineDiscountTotal || 0) > 0;
    const hasHeaderDiscount = Number(t.headerDiscount || 0) > 0;
    const hasTotalDiscount = Number(t.discountTotal || 0) > 0;

    list.push({ key: 'subtotal', label: subtotalLabel, value: t.subtotal ?? 0 });

    if (hasLineDiscount && hasHeaderDiscount) {
      list.push({
        key: 'line_discount',
        label: `Line ${discountLabel}`,
        value: t.lineDiscountTotal,
        sign: '−',
        tone: 'danger',
      });
      list.push({
        key: 'header_discount',
        label: headerDiscountLabel,
        value: t.headerDiscount,
        sign: '−',
        tone: 'danger',
      });
    } else if (hasTotalDiscount || showZeroRows) {
      list.push({
        key: 'discount',
        label: discountLabel,
        value: t.discountTotal ?? t.lineDiscountTotal ?? 0,
        sign: Number(t.discountTotal ?? t.lineDiscountTotal ?? 0) > 0 ? '−' : '',
        tone: Number(t.discountTotal ?? t.lineDiscountTotal ?? 0) > 0 ? 'danger' : undefined,
      });
    }

    if (hasTotalDiscount || showZeroRows) {
      list.push({
        key: 'net',
        label: netLabel,
        value: t.netTotal ?? t.subtotal ?? 0,
      });
    }

    if (Number(t.taxTotal || 0) > 0 || showZeroRows) {
      list.push({
        key: 'tax',
        label: taxLabel,
        value: t.taxTotal ?? 0,
        sign: Number(t.taxTotal || 0) > 0 ? '+' : '',
      });
    }

    if (Number(t.aitTotal || 0) > 0 || showZeroRows) {
      list.push({
        key: 'ait',
        label: aitLabel,
        value: t.aitTotal ?? 0,
        sign: Number(t.aitTotal || 0) > 0 ? (deductAit ? '−' : '+') : '',
        tone: deductAit && Number(t.aitTotal || 0) > 0 ? 'warning' : undefined,
      });
    }

    if (Number(t.shippingCharge || 0) > 0) {
      list.push({
        key: 'shipping',
        label: shippingLabel,
        value: t.shippingCharge,
        sign: '+',
      });
    }

    if (Number(t.otherCharges || 0) > 0) {
      list.push({
        key: 'other_charges',
        label: otherChargesLabel,
        value: t.otherCharges,
        sign: '+',
      });
    }

    if (Array.isArray(extraRows) && extraRows.length > 0) {
      extraRows.filter((r) => r && !r.hidden).forEach((r) => list.push(r));
    }

    return list;
  }, [
    isJournal,
    customRows,
    resolvedCommercial,
    subtotalLabel,
    discountLabel,
    headerDiscountLabel,
    netLabel,
    taxLabel,
    aitLabel,
    shippingLabel,
    otherChargesLabel,
    deductAit,
    showZeroRows,
    extraRows,
  ]);

  const formatOpts = { currencySymbol, currencyCode, decimals };

  const bodyContent = isJournal ? (
    <div data-testid="document-totals-journal" data-balanced={String(resolvedJournal.balanced)}>
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="text-muted fs-13">Total Debit</span>
        <span className="font-monospace fw-semibold text-body-emphasis fs-14">
          {formatMoneyCell(resolvedJournal.totalDebit, formatOpts)}
        </span>
      </div>
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="text-muted fs-13">Total Credit</span>
        <span className="font-monospace fw-semibold text-body-emphasis fs-14">
          {formatMoneyCell(resolvedJournal.totalCredit, formatOpts)}
        </span>
      </div>
      <div className="border-top pt-2 mt-2 d-flex align-items-center justify-content-between gap-2">
        <span className="fw-semibold fs-13 text-body-emphasis">Balance Check</span>
        <div className="d-flex align-items-center gap-2">
          {!resolvedJournal.balanced && (
            <span className="font-monospace fw-semibold text-danger fs-13">
              Diff: {formatMoneyCell(resolvedJournal.absDifference, formatOpts)}
            </span>
          )}
          <Badge
            bg={resolvedJournal.balanced ? 'success' : 'danger'}
            className={
              resolvedJournal.balanced
                ? 'badge-soft-success border border-success border-opacity-25'
                : 'badge-soft-danger border border-danger border-opacity-25'
            }
          >
            <IconifyIcon
              icon={
                resolvedJournal.balanced
                  ? 'solar:check-circle-bold'
                  : 'solar:danger-triangle-bold'
              }
              className="me-1"
            />
            {resolvedJournal.balanced ? 'Balanced' : 'Unbalanced'}
          </Badge>
        </div>
      </div>
      {footer && <div className="mt-2 pt-2 border-top">{footer}</div>}
    </div>
  ) : (
    <div data-testid="document-totals-commercial">
      {commercialRows.map((row) => {
        const toneClass = row.tone ? `text-${row.tone}` : 'text-body-emphasis';
        return (
          <div
            key={row.key || row.label}
            className="d-flex align-items-center justify-content-between gap-3 py-1"
          >
            <span className="text-muted fs-13">
              {row.label}
              {row.hint && <small className="text-muted ms-1">({row.hint})</small>}
            </span>
            <span
              className={`font-monospace fs-13 ${row.bold ? 'fw-semibold' : 'fw-medium'} ${toneClass}`}
            >
              {row.display !== undefined
                ? row.display
                : formatMoneyCell(row.value, { ...formatOpts, sign: row.sign || '' })}
            </span>
          </div>
        );
      })}

      <div className="border-top pt-2 mt-2 d-flex align-items-center justify-content-between gap-3">
        <span className="fw-bold text-body-emphasis fs-14">{totalLabel}</span>
        <span className="font-monospace fw-bold text-primary fs-15">
          {formatMoneyCell(resolvedCommercial?.grandTotal ?? 0, formatOpts)}
        </span>
      </div>

      {footer && <div className="mt-2 pt-2 border-top">{footer}</div>}
    </div>
  );

  if (compact) {
    return (
      <div
        className={`bg-body-tertiary border rounded-3 p-3 ms-auto ${className}`.trim()}
        style={{ maxWidth: 380 }}
      >
        {title && (
          <div className="fw-semibold fs-13 text-body-emphasis mb-2 d-flex align-items-center gap-1">
            {titleIcon && <IconifyIcon icon={titleIcon} className="text-primary fs-16" />}
            <span>{title}</span>
          </div>
        )}
        {bodyContent}
      </div>
    );
  }

  return (
    <Card className={`border-0 shadow-sm mb-3 ${className}`.trim()}>
      {(title || isJournal) && (
        <CardHeader className="py-2 border-bottom bg-transparent d-flex align-items-center justify-content-between gap-2">
          <span className="fw-semibold text-body-emphasis fs-14 d-flex align-items-center gap-2">
            {titleIcon && <IconifyIcon icon={titleIcon} className="fs-18 text-primary" />}
            {title || (isJournal ? 'Journal Balance Summary' : 'Document Totals')}
          </span>
        </CardHeader>
      )}
      <CardBody className="p-3">{bodyContent}</CardBody>
    </Card>
  );
}
