'use client';

import React, { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import {
  AppBadge,
  EmployeeCell,
  GlobalDropdown,
  KpiStrip,
  SmartTableSection,
  defineColumn,
  useUrlFilter,
  useWorkspaceList,
} from '@/core';
import EmptySubject from '../components/EmptySubject';
import NoPayPeriod from '../components/NoPayPeriod';
import RecordDownloads from '../components/RecordDownloads';
import RecordFilters from '../components/RecordFilters';
import RecordToolbar from '../components/RecordToolbar';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from '../config/module.config';
import { usePayPeriod } from '../hooks/usePayPeriod';
import { REPORT, payrollRecordApi } from '../utils/payrollRecordApi';
import { signedTaka, taka } from '../utils/recordFormat';

const GROUPS = {
  THIS_ONLY: { label: 'Paid This Period Only', variant: 'success' },
  EARLIER_ONLY: { label: 'Paid Earlier Period Only', variant: 'danger' },
  CHANGED: { label: 'Pay Changed', variant: 'info' },
};
const MOVEMENTS = {
  JOINED: { label: 'Joined', variant: 'success' },
  LEFT: { label: 'Left', variant: 'danger' },
};

const FIELDS = [
  { key: 'location_id', type: 'location', label: 'Location', placeholder: 'All locations' },
  { key: 'department_id', type: 'department', label: 'Department', placeholder: 'All departments' },
  {
    key: 'group',
    label: 'Show',
    placeholder: 'Everyone whose pay differs',
    options: [
      ...Object.entries(GROUPS).map(([value, { label }]) => ({ value, label })),
      { value: 'SAME', label: 'No Change' },
    ],
  },
];

const money = (key, label, render = taka) =>
  defineColumn({
    key,
    label,
    align: 'right',
    render: (value) => <span className="font-monospace text-nowrap">{render(value)}</span>,
  });

const useColumns = (period, earlier) =>
  useMemo(
    () => [
      defineColumn({
        key: 'employee_name',
        label: 'Employee',
        render: (_value, row) => (
          <EmployeeCell
            name={row.employee_name}
            employeeId={row.employee_id}
            department={row.department}
            designation={row.designation}
          />
        ),
      }),
      defineColumn({
        key: 'group',
        label: 'Why',
        render: (value, row) => (
          <div className="d-flex flex-wrap align-items-center gap-1">
            <span className="text-nowrap">{GROUPS[value]?.label || 'No Change'}</span>
            {row.movement && (
              <AppBadge variant={MOVEMENTS[row.movement].variant} size="sm">
                {MOVEMENTS[row.movement].label}
              </AppBadge>
            )}
          </div>
        ),
      }),
      money('earlier_net', earlier?.period_name || 'Earlier'),
      money('net', period?.period_name || 'This Period'),
      defineColumn({
        key: 'change',
        label: 'Net Change',
        align: 'right',
        render: (value, row) => (
          <div
            className={`font-monospace text-nowrap ${
              Number(value) < 0 ? 'text-danger' : Number(value) > 0 ? 'text-success' : ''
            }`}
          >
            <span className="fw-bold">{signedTaka(value)}</span>
            {row.change_percent !== null && Number(value) !== 0 && (
              <small className="d-block">
                {row.change_percent > 0 ? '+' : ''}
                {row.change_percent}%
              </small>
            )}
          </div>
        ),
      }),
      money('monthly_change', 'Salary Change', signedTaka),
      money('deductions_change', 'Deductions Change', signedTaka),
    ],
    [period?.period_name, earlier?.period_name]
  );

function Comparison({ companyId, can, periodId, picker, onViewHistory }) {
  const compareId = useSearchParams()?.get('compare_period_id') || '';
  const list = useWorkspaceList({
    queryKey: [PAYROLL_RECORD_MANAGEMENT_CONFIG.queryKey, 'compare', companyId, periodId, compareId],
    queryFn: ({ page, pageSize, filters }) =>
      payrollRecordApi.compare({
        company_id: companyId,
        pay_period_id: periodId,
        ...(compareId ? { compare_period_id: compareId } : {}),
        ...filters,
        page,
        page_size: pageSize,
      }),
    enabled: Boolean(companyId && periodId),
    filterKeys: FIELDS.map((field) => field.key),
    defaultPageSize: 20,
    errorMessage: 'Failed to load the comparison.',
  });
  const { rows, rawData, activeFilters, apiError } = list;
  const { period, earlier } = rawData?.subject || {};
  const summary = rawData?.summary;
  const columns = useColumns(period, earlier);
  const actions = useMemo(
    () => [
      {
        key: 'employee-history',
        label: 'Payroll history',
        icon: 'solar:history-broken',
        onClick: (row) => onViewHistory(row.employee_id),
      },
    ],
    [onViewHistory]
  );

  if (apiError) {
    return (
      <>
        <RecordToolbar label="Pay periods to compare" picker={picker()} />
        <Alert variant={apiError.status === 404 ? 'warning' : 'danger'}>
          {apiError.message || 'Failed to load the comparison.'}
        </Alert>
      </>
    );
  }

  const kpis = summary && [
    {
      key: 'earlier',
      label: earlier.period_name,
      value: taka(summary.net_then),
      sub: `Net payable, ${summary.employees_then} employees`,
      variant: 'secondary',
    },
    {
      key: 'now',
      label: period.period_name,
      value: taka(summary.net_now),
      sub: `Net payable, ${summary.employees_now} employees`,
      variant: 'primary',
    },
    {
      key: 'change',
      label: 'Net Change',
      value: signedTaka(summary.change),
      sub: 'The three groups added up',
      variant: 'warning',
    },
    ...Object.entries(GROUPS).map(([key, { label, variant }]) => ({
      key,
      label,
      value: signedTaka(summary.groups[key].change),
      sub: `${summary.groups[key].count} ${summary.groups[key].count === 1 ? 'employee' : 'employees'}`,
      variant,
      active: activeFilters.group === key,
      onClick: () => list.handleFilterChange('group', activeFilters.group === key ? '' : key),
    })),
  ];

  return (
    <>
      <RecordToolbar label="Compare periods" picker={picker(earlier?.id)} pickerMaxWidth={540}>
        <RecordFilters companyId={companyId} fields={FIELDS} list={list} />
      </RecordToolbar>

      {rawData && !earlier ? (
        <EmptySubject
          icon="solar:transfer-horizontal-broken"
          title="Nothing earlier to compare with"
          message="This is the first pay period with payroll. Choose a later one."
        />
      ) : (
        <>
          {kpis && <KpiStrip minWidth={168} items={kpis} />}
          <div className="mt-3">
            <SmartTableSection
              label="Employees Behind the Change"
              titleIcon="solar:transfer-horizontal-broken"
              data={rows}
              columns={columns}
              actions={actions}
              pagination={list.pagination}
              tableLoading={list.loading}
              searchText={list.searchText}
              onSearchChange={list.setSearchText}
              searchPlaceholder="Search name, ID, location or department..."
              pageSize={list.pageSize}
              onPageSizeChange={list.handlePageSizeChange}
              onPageChange={list.handlePageChange}
              company={companyId}
              onRowClick={(row) => onViewHistory(row.employee_id)}
              isNavigation={false}
              emptyText="Nobody’s net pay differs for these filters."
              searchActions={
                can.export && earlier ? (
                  <RecordDownloads
                    companyId={companyId}
                    report={{
                      slug: REPORT.COMPARISON,
                      name: 'Comparison',
                      filters: {
                        ...activeFilters,
                        pay_period_id: periodId,
                        compare_period_id: String(earlier.id),
                      },
                    }}
                  />
                ) : null
              }
            />
          </div>
        </>
      )}
    </>
  );
}

/** What each employee was paid in one period against an earlier one, the biggest change first. */
export default function ComparePeriodsTab({ companyId, can, navigateTab }) {
  const patchUrl = useUrlFilter();
  const { periodId, loading, error } = usePayPeriod(companyId);

  const dropdown = (props) => (
    <GlobalDropdown
      type="pay_period"
      utilsApi={payrollRecordApi.getUtils}
      companyId={companyId}
      label={false}
      isClearable={false}
      {...props}
    />
  );
  const picker = (earlierId = '') => (
    <div className="d-flex align-items-center gap-2">
      <div className="flex-grow-1" style={{ minWidth: 0 }}>
        {dropdown({
          value: periodId,
          onChange: (value) =>
            patchUrl({ pay_period_id: String(value || '') }, ['compare_period_id', 'page']),
        })}
      </div>
      <span className="text-muted fs-13 flex-shrink-0">against</span>
      <div className="flex-grow-1" style={{ minWidth: 0 }}>
        {dropdown({
          name: 'compare_period',
          value: String(earlierId || ''),
          placeholder: 'Earlier period',
          onChange: (value) => patchUrl({ compare_period_id: String(value || '') }, ['page']),
        })}
      </div>
    </div>
  );

  return periodId ? (
    <Comparison
      key={`${companyId}-${periodId}`}
      companyId={companyId}
      can={can}
      periodId={periodId}
      picker={picker}
      onViewHistory={(employeeId) => navigateTab('employee', { params: { employee_id: employeeId } })}
    />
  ) : (
    <NoPayPeriod loading={loading} error={error} />
  );
}
