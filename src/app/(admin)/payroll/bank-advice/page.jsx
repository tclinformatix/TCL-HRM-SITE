'use client';

import React, { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  AppButton,
  CrudListPage,
  IconifyIcon,
  StatusBadge,
  defineColumn,
  formatDateText,
  showToast,
  useCrudList,
} from '@/core';
import { formatCurrency } from '@/utils/numberFormatter';
import { openPdfPreview } from '@/utils/openPdfPreview';
import bankAdviceApi, { bankAdviceTemplateApi, statusTone } from '@/utils/bankAdviceApi';
import { BANK_ADVICE_CONFIG } from './config/module.config';

const bankAdviceListApi = {
  get: ({ page: _page, page_size: _pageSize, ...rest } = {}) => bankAdviceApi.list(rest),
  getUtils: () => bankAdviceTemplateApi.getUtils(),
};

/**
 * Every salary advice a company has raised.
 *
 * Advices are generated from an approved payroll run rather than created here,
 * so the schedule always matches what payroll calculated.
 */
export default function BankAdviceListPage() {
  const router = useRouter();
  const crud = useCrudList(BANK_ADVICE_CONFIG, bankAdviceListApi);

  const openAdvice = useCallback(
    (row) => {
      if (!row?.id) return;
      const query = crud.company ? `?company_id=${crud.company}` : '';
      router.push(`/payroll/bank-advice/${row.id}${query}`);
    },
    [router, crud.company]
  );

  const openPdf = useCallback((row) => {
    if (!row?.id) return;
    try {
      openPdfPreview({ path: bankAdviceApi.pdfPath(row.id) });
    } catch (err) {
      showToast(err?.message || 'Could not open the letter.', 'danger');
    }
  }, []);

  const columns = useMemo(
    () => [
      defineColumn({
        key: 'reference_no',
        label: 'Reference',
        underlineOnHover: true,
        render: (value, row) => (
          <div>
            <div className="fw-medium text-body font-monospace">{value || '—'}</div>
            <small className="text-muted">
              {row.advice_date ? formatDateText(row.advice_date) : '—'}
            </small>
          </div>
        ),
      }),
      defineColumn({
        key: 'bank_name',
        label: 'Bank',
        render: (value, row) => (
          <div>
            <div className="fw-medium text-body">{value || '—'}</div>
            <small className="text-muted">{row.branch_name || '—'}</small>
          </div>
        ),
      }),
      defineColumn({
        key: 'location_names',
        label: 'Covers',
        render: (value, row) => (
          <div>
            <div className="fw-medium text-body">
              {(value || []).join(', ') || 'Selected employees'}
            </div>
            <small className="text-muted">
              {row.employee_count} employee{row.employee_count === 1 ? '' : 's'}
            </small>
          </div>
        ),
      }),
      defineColumn({
        key: 'pay_period_name',
        label: 'Pay Period',
        render: (value, row) => (
          <div>
            <div className="fw-medium text-body">{value || '—'}</div>
            <small className="text-muted">{row.run_name || '—'}</small>
          </div>
        ),
      }),
      defineColumn({
        key: 'total_amount',
        label: 'Amount',
        align: 'right',
        render: (value) => (
          <span className="fw-bold text-primary font-monospace">{formatCurrency(value)}</span>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        render: (value, row) => (
          <StatusBadge
            value={value}
            status_display={row.status_display}
            variant={statusTone(value)}
          />
        ),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      { key: 'view', onClick: openAdvice },
      { key: 'export', label: 'Open Letter', icon: 'solar:printer-broken', onClick: openPdf },
    ],
    [openAdvice, openPdf]
  );

  const extraActions = (
    <AppButton
      variant="outline-primary"
      size="sm"
      icon="solar:document-add-broken"
      onClick={() => router.push('/payroll/bank-advice-templates')}
    >
      Templates
    </AppButton>
  );

  return (
    <CrudListPage
      config={BANK_ADVICE_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      tableTitle="Bank Advices"
      titleIcon="solar:letter-broken"
      emptyText="No advices match these filters."
      onView={openAdvice}
      onRowClick={openAdvice}
      extraActions={extraActions}
      viewportLocked={false}
    >
      {crud.company && (
        <div className="text-muted fs-12 mt-2 d-flex align-items-center gap-1">
          <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
          An advice is raised from an approved payroll run — open the run and use Generate Bank
          Advice, so the schedule matches what payroll calculated.
        </div>
      )}
    </CrudListPage>
  );
}
