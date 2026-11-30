'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Alert, Card } from 'react-bootstrap';
import {
  SmartTableSection,
  StatusBadge,
  AppBadge,
  AppButton,
  IconifyIcon,
  TableLink,
  UniversalSearchableDropdown,
  formatDateText,
} from '@/core';
import { guideAnchor } from '@/guidance/anchor';
import { EMPLOYEE_LEAVE_MANAGEMENT_CONFIG } from '../config/module.config';
import { leaveManagementApi } from '../utils/leaveManagementApi';

const getCurrentYear = () => new Date().getFullYear();

/**
 * The employee's other leave requests (the open one excluded), newest start date first.
 */
const LeaveHistorySection = ({ leaveId, companyId }) => {
  const router = useRouter();
  const currentYear = getCurrentYear();
  const yearOptions = useMemo(
    () => Array.from({ length: 7 }, (_, i) => currentYear + 1 - i).map((y) => ({ label: String(y), value: y })),
    [currentYear]
  );

  // Scope year/page state by leaveId so switching requests resets without a double fetch
  const [filterState, setFilterState] = useState(() => ({
    leaveId,
    year: currentYear,
    page: 1,
    pageSize: 10,
  }));

  const activeYear = filterState.leaveId === leaveId ? filterState.year : currentYear;
  const activePage = filterState.leaveId === leaveId ? filterState.page : 1;
  const activePageSize = filterState.leaveId === leaveId ? filterState.pageSize : 10;

  const { data, isLoading, isPlaceholderData, isError, error, refetch } = useQuery({
    queryKey: [
      EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.queryKey,
      'employee-history',
      leaveId,
      activeYear,
      activePage,
      activePageSize,
    ],
    queryFn: () =>
      leaveManagementApi.getLeaveHistory(leaveId, {
        year: activeYear,
        page: activePage,
        pageSize: activePageSize,
      }),
    enabled: Boolean(leaveId),
    placeholderData: (previousData, previousQuery) => {
      const prevKey = previousQuery?.queryKey;
      if (prevKey?.[2] === leaveId && prevKey?.[3] === activeYear) {
        return previousData;
      }
      return undefined;
    },
    staleTime: 30 * 1000,
  });

  const leaveHref = useCallback(
    (id) => `${EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.basePath}/${id}${companyId ? `?company_id=${companyId}` : ''}`,
    [companyId]
  );

  const rows = Array.isArray(data?.results) ? data.results : [];

  const pagination = useMemo(
    () => ({
      currentPage: data?.current_page ?? activePage,
      totalPage: Math.max(1, data?.total_pages ?? 1),
      previousPage: data?.previous ?? null,
      nextPage: data?.next ?? null,
      totalRecords: data?.count ?? 0,
    }),
    [data, activePage]
  );

  const columns = useMemo(
    () => [
      {
        key: 'leave_type',
        label: 'Leave Type',
        render: (val, row) => (
          <TableLink href={leaveHref(row.id)}>
            <AppBadge variant="primary" soft className="fs-12 fw-medium">
              {val || '—'}
            </AppBadge>
          </TableLink>
        ),
      },
      {
        key: 'leave_start_date',
        label: 'Start Date',
        render: (val) => <span className="fw-medium text-dark fs-13">{val ? formatDateText(val) : '—'}</span>,
      },
      {
        key: 'leave_end_date',
        label: 'End Date',
        render: (val) => <span className="fw-medium text-dark fs-13">{val ? formatDateText(val) : '—'}</span>,
      },
      {
        key: 'leave_days',
        label: 'Days',
        align: 'center',
        render: (val) => (
          <AppBadge variant="light" className="border font-monospace fs-12 fw-semibold">
            {val ?? 0} {val === 1 ? 'Day' : 'Days'}
          </AppBadge>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (val) => <StatusBadge value={val} />,
      },
    ],
    [leaveHref]
  );

  const yearControl = (
    <div className="d-flex align-items-center gap-2" {...guideAnchor('employee-leave-management/detail.history.year')}>
      <span className="text-muted fs-12">Year</span>
      <UniversalSearchableDropdown
        size="sm"
        style={{ width: '100px' }}
        options={yearOptions}
        value={activeYear}
        onChange={(e) => {
          setFilterState({
            leaveId,
            year: Number(e.target.value) || currentYear,
            page: 1,
            pageSize: activePageSize,
          });
        }}
        showIcon={false}
        searchable={false}
        isClearable={false}
      />
    </div>
  );

  if (isError) {
    return (
      <Card className="mb-0" {...guideAnchor('employee-leave-management/detail.history')}>
        <Card.Header className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:history-broken" className="fs-18 text-primary" />
            <h6 className="mb-0 fw-semibold">Leave History</h6>
          </div>
          {yearControl}
        </Card.Header>
        <Card.Body>
          <Alert variant="danger" className="mb-0 d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <span>{error?.message || `Failed to load leave history for ${activeYear}.`}</span>
            <AppButton size="sm" variant="outline-danger" onClick={() => refetch()}>
              Retry
            </AppButton>
          </Alert>
        </Card.Body>
      </Card>
    );
  }

  return (
    <SmartTableSection
      data={rows}
      columns={columns}
      pagination={pagination}
      tableLoading={isLoading || isPlaceholderData}
      pageSize={activePageSize}
      onPageSizeChange={(size) => {
        setFilterState({ leaveId, year: activeYear, page: 1, pageSize: size });
      }}
      onPageChange={(nextPage) => {
        setFilterState({ leaveId, year: activeYear, page: nextPage, pageSize: activePageSize });
      }}
      onRowClick={isPlaceholderData ? undefined : (row) => router.push(leaveHref(row.id))}
      emptyText={`No other leave requests in ${activeYear}.`}
      title="Leave History"
      titleIcon="solar:history-broken"
      guideId="employee-leave-management/detail.history"
      className="mb-0"
      searchActions={yearControl}
    />
  );
};

export default LeaveHistorySection;
