'use client';

import React, { useMemo, useState } from 'react';
import { Alert } from 'react-bootstrap';
import {
  AppButton,
  KpiStrip,
  ModuleGuard,
  PageTitle,
  SmartTableSection,
  showToast,
  useFeaturePermissions,
  useWorkspaceList,
} from '@/core';
import { guideAnchor } from '@/guidance/anchor';
import RecordFilters from '@/app/(admin)/payroll/payroll-record-management/components/RecordFilters';
import { useRecordColumns } from '@/app/(admin)/payroll/payroll-record-management/hooks/useRecordColumns';
import PayslipModal from '@/app/(admin)/payroll/payroll-record-management/modals/PayslipModal';
import {
  PAYMENT_STATUS_OPTIONS,
  amountKpis,
} from '@/app/(admin)/payroll/payroll-record-management/utils/recordFormat';
import { MY_PAYROLL_CONFIG } from './config/module.config';
import { myPayrollApi } from './utils/myPayrollApi';

const FIELDS = [
  { key: 'date_from', label: 'From', date: true },
  { key: 'date_to', label: 'To', date: true },
  {
    key: 'payment_status',
    label: 'Payment Status',
    placeholder: 'Any payment status',
    options: PAYMENT_STATUS_OPTIONS,
  },
];
const FILTER_KEYS = FIELDS.map((field) => field.key);

const openPdf = (open) => {
  try {
    open();
  } catch (error) {
    showToast(error?.message || 'The PDF could not be opened.', 'danger');
  }
};
const openPayslip = (record) => openPdf(() => myPayrollApi.openPayslip(record));

/** An employee's own payroll, one row for each approved or paid payslip. */
export default function MyPayrollPage() {
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_PAYROLL_CONFIG);
  const [openRecord, setOpenRecord] = useState(null);

  const list = useWorkspaceList({
    queryKey: [MY_PAYROLL_CONFIG.queryKey, 'records'],
    queryFn: ({ page, pageSize, filters }) =>
      myPayrollApi.records({ ...filters, page, page_size: pageSize }),
    enabled: Boolean(can?.view),
    filterKeys: FILTER_KEYS,
    defaultPageSize: 20,
    errorMessage: 'Failed to load your payroll.',
  });
  const { rows, rawData, activeFilters, activeFilterCount, apiError } = list;
  const totals = rawData?.totals;

  const columns = useRecordColumns({ mode: 'employee' });
  const actions = useMemo(
    () => [
      { key: 'view', label: 'View payslip', onClick: setOpenRecord },
      ...(can?.export
        ? [
            {
              key: 'payslip',
              label: 'Payslip PDF',
              icon: 'solar:file-text-broken',
              onClick: openPayslip,
            },
          ]
        : []),
    ],
    [can?.export]
  );

  return (
    <ModuleGuard config={MY_PAYROLL_CONFIG} can={can} loading={permissionsLoading}>
      <PageTitle
        title={MY_PAYROLL_CONFIG.title}
        subtitle="Your payslips. Each one appears here once its payroll is approved."
        actions={
          can?.export && rows.length > 0 ? (
            <AppButton
              variant="outline-primary"
              icon="solar:file-text-broken"
              {...guideAnchor('my-payroll.history')}
              onClick={() => openPdf(() => myPayrollApi.openHistory(activeFilters))}
            >
              {activeFilterCount ? 'History PDF (filtered)' : 'History PDF'}
            </AppButton>
          ) : null
        }
      />

      {apiError ? (
        <Alert variant="warning">{apiError.message || 'Failed to load your payroll.'}</Alert>
      ) : (
        <>
          <RecordFilters fields={FIELDS} list={list} />

          {totals && (
            <KpiStrip
              guideId="my-payroll.totals"
              minWidth={168}
              items={[
                {
                  key: 'records',
                  label: 'Payslips',
                  value: totals.records,
                  variant: 'secondary',
                },
                ...amountKpis(totals),
              ]}
            />
          )}

          <div className="mt-3">
            <SmartTableSection
              guideId="my-payroll.table"
              label="Payroll History"
              titleIcon="solar:document-text-broken"
              data={rows}
              columns={columns}
              actions={actions}
              pagination={list.pagination}
              tableLoading={list.loading}
              pageSize={list.pageSize}
              onPageSizeChange={list.handlePageSizeChange}
              onPageChange={list.handlePageChange}
              onRowClick={setOpenRecord}
              isNavigation={false}
              emptyText={
                activeFilterCount
                  ? 'No payslips match these filters.'
                  : 'No payslips yet. They appear here once your payroll is approved.'
              }
            />
          </div>
        </>
      )}

      <PayslipModal
        record={openRecord}
        queryKey={MY_PAYROLL_CONFIG.queryKey}
        loadPayslip={myPayrollApi.payslip}
        openPayslip={openPayslip}
        canExport={Boolean(can?.export)}
        onHide={() => setOpenRecord(null)}
      />
    </ModuleGuard>
  );
}
