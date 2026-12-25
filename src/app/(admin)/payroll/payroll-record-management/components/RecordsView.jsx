'use client';

import React, { useMemo, useState } from 'react';
import { Alert } from 'react-bootstrap';
import { KpiStrip, SmartTableSection, useWorkspaceList } from '@/core';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from '../config/module.config';
import { useDownload } from '../hooks/useDownload';
import { useRecordColumns } from '../hooks/useRecordColumns';
import PayslipModal from '../modals/PayslipModal';
import { payrollRecordApi } from '../utils/payrollRecordApi';
import { taka } from '../utils/recordFormat';
import RecordDownloads from './RecordDownloads';
import RecordFilters from './RecordFilters';

const kpiItems = (totals, mode) => [
  mode === 'employee'
    ? { key: 'records', label: 'Pay Periods', value: totals.records, icon: 'solar:calendar-mark-broken', variant: 'secondary' }
    : { key: 'employees', label: 'Employees', value: totals.employees, icon: 'solar:users-group-rounded-broken', variant: 'secondary' },
  { key: 'monthly', label: 'Total Monthly Salary', value: taka(totals.monthly_total), icon: 'solar:wallet-money-broken', variant: 'primary' },
  { key: 'deductions', label: 'Total Deductions', value: taka(totals.deductions_total), icon: 'solar:minus-circle-broken', variant: 'danger' },
  { key: 'net', label: 'Net Payable', value: taka(totals.net_payable), icon: 'solar:hand-money-broken', variant: 'success' },
  { key: 'paid', label: 'Paid', value: taka(totals.paid), icon: 'solar:check-circle-broken', variant: 'info' },
  { key: 'due', label: 'Still Due', value: taka(totals.outstanding), icon: 'solar:clock-circle-broken', variant: 'warning' },
];

/**
 * The records of one pay period, one run or one employee: totals, filters, table, payslip
 * and downloads. Give it a `key` naming that subject, so one subject's rows never stay on
 * screen under another's name while the next set loads.
 *
 * @param {'period'|'run'|'employee'} props.mode
 * @param {object} props.subject - the parameter that names it, e.g. `{ payroll_run_id }`
 * @param {Array} props.fields - filters, see `RecordFilters`
 * @param {(filters: object) => {slug, name, filters}} props.getReport
 * @param {(data: object) => React.ReactNode} [props.renderHeader] - shown above the totals
 */
export default function RecordsView({
  companyId,
  can,
  mode,
  subject,
  fields,
  getReport,
  renderHeader,
  syncIssues = null,
  onViewHistory = null,
}) {
  const [openRecord, setOpenRecord] = useState(null);
  const { downloading, download } = useDownload();

  const list = useWorkspaceList({
    queryKey: [PAYROLL_RECORD_MANAGEMENT_CONFIG.queryKey, 'records', companyId, subject],
    queryFn: ({ page, pageSize, filters }) =>
      payrollRecordApi.records({
        company_id: companyId,
        ...subject,
        ...filters,
        page,
        page_size: pageSize,
      }),
    enabled: Boolean(companyId),
    filterKeys: fields.map((field) => field.key),
    defaultPageSize: 20,
    errorMessage: 'Failed to load payroll records.',
  });
  const { rows, rawData, activeFilters, apiError } = list;
  const totals = rawData?.totals;
  const run = rawData?.subject?.run || null;

  const columns = useRecordColumns({ mode, syncIssues });

  const actions = useMemo(
    () => [
      { key: 'view', label: 'View payslip', onClick: setOpenRecord },
      ...(can.export
        ? [
            {
              key: 'payslip',
              label: 'Download payslip',
              icon: 'solar:download-broken',
              visibleWhen: (row) => row.run.is_final,
              onClick: (row) =>
                download(() =>
                  payrollRecordApi.downloadPayslips({
                    companyId,
                    run: row.run,
                    employeeId: row.employee_id,
                  })
                ),
            },
          ]
        : []),
      ...(onViewHistory
        ? [
            {
              key: 'employee-history',
              label: 'Payroll history',
              icon: 'solar:history-broken',
              onClick: (row) => onViewHistory(row.employee_id),
            },
          ]
        : []),
    ],
    [can.export, companyId, download, onViewHistory]
  );

  if (apiError) {
    return (
      <>
        {renderHeader?.(null)}
        <Alert variant={apiError.status === 404 ? 'warning' : 'danger'}>
          {apiError.message || 'Failed to load payroll records.'}
        </Alert>
      </>
    );
  }

  // The reports take the tab's own filters, but not the search box or payment status.
  const ignored = activeFilters.search || activeFilters.payment_status;

  return (
    <>
      {renderHeader?.(rawData)}

      <RecordFilters companyId={companyId} fields={fields} list={list} />

      {totals && <KpiStrip className="mt-3" minWidth={264} items={kpiItems(totals, mode)} />}

      {totals?.not_final_records > 0 && (
        <Alert variant="warning" className="mt-3 mb-0 py-2 fs-13">
          {taka(totals.not_final_net)} of this net payable is from{' '}
          {totals.not_final_records === 1
            ? '1 record in a run that is'
            : `${totals.not_final_records} records in runs that are`}{' '}
          calculated but not finalized, so it can still change.
        </Alert>
      )}

      <div className="mt-3">
        <SmartTableSection
          label={mode === 'employee' ? 'Payroll History' : 'Payroll Records'}
          titleIcon="solar:document-text-broken"
          data={rows}
          columns={columns}
          actions={actions}
          pagination={list.pagination}
          tableLoading={list.loading || downloading}
          searchText={list.searchText}
          onSearchChange={list.setSearchText}
          searchPlaceholder={
            mode === 'employee'
              ? 'Search run, location or department...'
              : 'Search name, ID, location or department...'
          }
          pageSize={list.pageSize}
          onPageSizeChange={list.handlePageSizeChange}
          onPageChange={list.handlePageChange}
          company={companyId}
          onRowClick={setOpenRecord}
          isNavigation={false}
          emptyText="No payroll records match these filters."
          headerActions={
            can.export && rows.length > 0 ? (
              <RecordDownloads
                companyId={companyId}
                report={getReport(activeFilters)}
                run={run}
                note={ignored ? 'Ignores the search and payment status' : ''}
              />
            ) : null
          }
        />
      </div>

      <PayslipModal
        record={openRecord}
        companyId={companyId}
        canExport={Boolean(can.export)}
        onHide={() => setOpenRecord(null)}
      />
    </>
  );
}
