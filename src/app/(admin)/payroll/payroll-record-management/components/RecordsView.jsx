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
import RecordToolbar from './RecordToolbar';

const notFinal = ({ records, not_final_records, not_final_net }) => {
  if (!not_final_records) return undefined;
  return not_final_records === records ? 'Not final yet' : `${taka(not_final_net)} not final`;
};

/** `unusual` shows only the flagged records, or everyone again. */
const kpiItems = (totals, mode, unusual) => [
  {
    ...(mode === 'employee'
      ? { key: 'records', label: 'Pay Periods', value: totals.records }
      : { key: 'employees', label: 'Employees', value: totals.employees }),
    variant: 'secondary',
    ...(unusual.count || unusual.on
      ? {
          sub: unusual.on ? 'Show everyone' : `${unusual.count} with unusual pay`,
          active: unusual.on,
          onClick: unusual.toggle,
        }
      : {}),
  },
  { key: 'monthly', label: 'Total Monthly Salary', value: taka(totals.monthly_total), variant: 'primary' },
  { key: 'deductions', label: 'Total Deductions', value: taka(totals.deductions_total), variant: 'danger' },
  {
    key: 'net',
    label: 'Net Payable',
    value: taka(totals.net_payable),
    sub: notFinal(totals),
    variant: 'success',
  },
  { key: 'paid', label: 'Paid', value: taka(totals.paid), variant: 'info' },
  { key: 'due', label: 'Still Due', value: taka(totals.outstanding), variant: 'warning' },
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
 * @param {(data: object) => React.ReactNode} [props.renderHeader] - shown above the filters
 * @param {React.ReactNode} [props.picker] - chooses the subject; sits beside the filters
 * @param {React.ReactNode} [props.belowTotals] - shown even when the records cannot be
 */
export default function RecordsView({
  companyId,
  can,
  mode,
  subject,
  fields,
  getReport,
  renderHeader,
  picker = null,
  pickerLabel = '',
  belowTotals = null,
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
        <RecordToolbar label={pickerLabel} picker={picker} />
        <Alert variant={apiError.status === 404 ? 'warning' : 'danger'}>
          {apiError.message || 'Failed to load payroll records.'}
        </Alert>
        {belowTotals}
      </>
    );
  }

  const unusual = {
    count: rawData?.flags?.ANY || 0,
    on: Boolean(activeFilters.flag),
    toggle: () => list.handleFilterChange('flag', activeFilters.flag ? '' : 'ANY'),
  };

  return (
    <>
      {renderHeader?.(rawData)}

      <RecordToolbar label={pickerLabel} picker={picker}>
        <RecordFilters companyId={companyId} fields={fields} list={list} />
      </RecordToolbar>

      {/* Six amounts in one row down to a 1366px screen. */}
      {totals && <KpiStrip minWidth={168} items={kpiItems(totals, mode, unusual)} />}

      {belowTotals && <div className="mt-3">{belowTotals}</div>}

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
          searchActions={
            can.export && rows.length > 0 ? (
              <RecordDownloads
                companyId={companyId}
                report={getReport(activeFilters)}
                run={run}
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
