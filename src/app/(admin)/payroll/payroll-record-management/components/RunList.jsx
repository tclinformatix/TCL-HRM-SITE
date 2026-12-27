'use client';

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, StatusBadge, defineColumn, useWorkspaceList } from '@/core';
import CountBadge from '@/components/ui/CountBadge';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from '../config/module.config';
import { payrollRecordApi } from '../utils/payrollRecordApi';
import { canDisburse, disburseLink } from '../utils/disburse';
import { RUN_STATUS_OPTIONS, taka } from '../utils/recordFormat';
import RecordFilters from './RecordFilters';

const FIELDS = [
  { key: 'pay_period_id', type: 'pay_period', label: 'Pay Period', placeholder: 'All pay periods' },
  {
    key: 'run_status',
    label: 'Run Status',
    placeholder: 'Any status',
    options: RUN_STATUS_OPTIONS,
  },
];

const amount = (key, label, className) =>
  defineColumn({
    key,
    label,
    align: 'right',
    render: (_value, row) => (
      <span className={`font-monospace text-nowrap ${className}`}>{taka(row.totals[key])}</span>
    ),
  });

const COLUMNS = [
  defineColumn({
    key: 'run_name',
    label: 'Payroll Run',
    underlineOnHover: true,
    render: (value, row) => (
      <div style={{ maxWidth: 320, whiteSpace: 'normal' }}>
        <div className="fw-semibold text-body">{value}</div>
        <small className="text-muted">{row.pay_period.period_name}</small>
      </div>
    ),
  }),
  defineColumn({
    key: 'locations',
    label: 'Locations',
    render: (value) => {
      const names = value.join(', ') || '—';
      return (
        <span
          className="text-muted fs-13 d-inline-block text-truncate"
          style={{ maxWidth: 240 }}
          title={names}
        >
          {names}
        </span>
      );
    },
  }),
  defineColumn({
    key: 'employees',
    label: 'Employees',
    align: 'center',
    render: (_value, row) => <CountBadge count={row.totals.employees} variant="secondary" />,
  }),
  amount('net_payable', 'Net Payable', 'fw-bold text-primary'),
  amount('outstanding', 'Still Due', ''),
  defineColumn({
    key: 'status',
    label: 'Status',
    render: (value, row) => (
      <StatusBadge value={value.toLowerCase()} status_display={row.status_display} />
    ),
  }),
];

/** Runs holding a record the reader may see, totalled over those records only. */
export default function RunList({ companyId, onOpen }) {
  const router = useRouter();
  const { can: disbursement } = usePayrollDisbursementPermissions();
  const mayPay = Boolean(disbursement.markAsPay);

  const list = useWorkspaceList({
    queryKey: [PAYROLL_RECORD_MANAGEMENT_CONFIG.queryKey, 'runs', companyId],
    queryFn: ({ page, pageSize, filters }) =>
      payrollRecordApi.runs({ company_id: companyId, ...filters, page, page_size: pageSize }),
    enabled: Boolean(companyId),
    filterKeys: FIELDS.map((field) => field.key),
    defaultPageSize: 20,
    errorMessage: 'Failed to load payroll runs.',
  });

  const actions = useMemo(
    () => [
      { key: 'view', label: 'View records', onClick: onOpen },
      {
        key: 'disburse',
        label: 'Disburse',
        icon: 'solar:card-send-broken',
        visibleWhen: (run) => canDisburse(run, mayPay),
        onClick: (run) => router.push(disburseLink(run)),
      },
    ],
    [onOpen, mayPay, router]
  );

  return (
    <>
      <RecordFilters companyId={companyId} fields={FIELDS} list={list} />
      {list.apiError && (
        <Alert variant="danger" className="mt-3 mb-0">
          {list.apiError.message || 'Failed to load payroll runs.'}
        </Alert>
      )}
      <div className="mt-3">
        <SmartTableSection
          label="Payroll Runs"
          titleIcon="solar:bill-list-broken"
          data={list.rows}
          columns={COLUMNS}
          actions={actions}
          pagination={list.pagination}
          tableLoading={list.loading}
          searchText={list.searchText}
          onSearchChange={list.setSearchText}
          searchPlaceholder="Search payroll runs..."
          pageSize={list.pageSize}
          onPageSizeChange={list.handlePageSizeChange}
          onPageChange={list.handlePageChange}
          company={companyId}
          onRowClick={onOpen}
          isNavigation={false}
          emptyText="No payroll runs match these filters."
        />
      </div>
    </>
  );
}
