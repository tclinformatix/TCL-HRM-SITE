'use client';

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Card } from 'react-bootstrap';
import {
  SmartTableSection,
  AppButton,
  IconifyIcon,
  makeBadgeColumn,
  makeQuantityColumn,
} from '@/core';
import { guideAnchor } from '@/guidance/anchor';
import { EMPLOYEE_LEAVE_MANAGEMENT_CONFIG } from '../config/module.config';
import { leaveManagementApi } from '../utils/leaveManagementApi';

const days = (value) => `${value ?? 0} ${value === 1 ? 'Day' : 'Days'}`;

/**
 * Current-year figures for each active leave type the employee holds.
 * `refreshKey` re-fetches after the request is edited or acted on.
 */
const LeaveAvailabilitySection = ({ leaveId, refreshKey }) => {
  const refreshSignature =
    refreshKey && typeof refreshKey === 'object'
      ? `${refreshKey.status || ''}|${refreshKey.leave_days ?? ''}|${refreshKey.updated_at || ''}`
      : String(refreshKey || '');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.queryKey,
      'availability',
      leaveId,
      refreshSignature,
    ],
    queryFn: () => leaveManagementApi.getLeaveAvailability(leaveId),
    enabled: Boolean(leaveId),
    staleTime: 15 * 1000,
  });

  const rows = useMemo(
    () => (Array.isArray(data?.results) ? data.results : []).map((row) => ({ ...row, id: row.leave_policy_id })),
    [data]
  );

  const columns = useMemo(
    () => [
      makeBadgeColumn({
        key: 'leave_type',
        label: 'Leave Type',
        align: 'start',
        variant: 'primary',
        size: 'md',
        getValue: (_, val) => val || '—',
      }),
      makeQuantityColumn({
        key: 'total_days',
        label: 'Total',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        asBadge: true,
        badgeVariant: 'secondary',
        badgeSize: 'md',
        unit: (n) => (n === 1 ? 'Day' : 'Days'),
        getValue: (_, val) => val ?? 0,
      }),
      makeQuantityColumn({
        key: 'availed_days',
        label: 'Availed Days',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        weight: 'semibold',
        tone: 'danger',
        unit: (n) => (n === 1 ? 'Day' : 'Days'),
        getValue: (_, val) => val ?? 0,
      }),
      makeQuantityColumn({
        key: 'pending_days',
        label: 'Pending Days',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        weight: 'semibold',
        tone: 'warning',
        unit: (n) => (n === 1 ? 'Day' : 'Days'),
        getValue: (_, val) => val ?? 0,
      }),
      makeQuantityColumn({
        key: 'available_days',
        label: 'Available Days',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        asBadge: true,
        badgeVariant: 'success',
        badgeSize: 'md',
        unit: (n) => (n === 1 ? 'Day' : 'Days'),
        getValue: (_, val) => val ?? 0,
      }),
    ],
    []
  );

  // Totals row: the serial, leave type and policy total columns share the label cell,
  // since policy totals of different leave types do not add up to anything meaningful.
  const footerCells = useMemo(() => {
    const sum = (key) => Math.round(rows.reduce((total, row) => total + (Number(row[key]) || 0), 0) * 100) / 100;
    return [
      { content: <span className="fw-bold text-body fs-13">Total</span>, colSpan: 3 },
      { content: <span className="font-monospace fs-12 fw-bold text-danger">{days(sum('availed_days'))}</span>, align: 'center' },
      { content: <span className="font-monospace fs-12 fw-bold text-warning">{days(sum('pending_days'))}</span>, align: 'center' },
      { content: <span className="font-monospace fs-12 fw-bold text-success">{days(sum('available_days'))}</span>, align: 'center' },
    ];
  }, [rows]);

  if (isError) {
    return (
      <Card className="mb-0" {...guideAnchor('employee-leave-management/detail.availability')}>
        <Card.Header className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:calendar-mark-broken" className="fs-18 text-primary" />
          <h6 className="mb-0 fw-semibold">Availability</h6>
        </Card.Header>
        <Card.Body>
          <Alert variant="danger" className="mb-0 d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <span>{error?.message || 'Failed to load leave availability.'}</span>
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
      footerCells={footerCells}
      tableLoading={isLoading}
      emptyText="No active leave balances for this year."
      title={data?.year ? `Availability (${data.year})` : 'Availability'}
      titleIcon="solar:calendar-mark-broken"
      guideId="employee-leave-management/detail.availability"
      className="mb-0"
    />
  );
};

export default LeaveAvailabilitySection;
