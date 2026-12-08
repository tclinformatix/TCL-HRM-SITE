'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardBody, CardHeader, Col, ProgressBar, Row } from 'react-bootstrap';
import { IconifyIcon, KpiStrip, useUrlFilter } from '@/core';

const WORK_STATUS = {
  pending: { bg: 'warning', label: 'Pending' },
  planned: { bg: 'info', label: 'Planned' },
  in_progress: { bg: 'primary', label: 'In Progress' },
  paused: { bg: 'secondary', label: 'Paused' },
  delayed: { bg: 'danger', label: 'Delayed' },
  cancelled: { bg: 'dark', label: 'Cancelled' },
  completed: { bg: 'success', label: 'Completed' },
  closed: { bg: 'success', label: 'Closed' },
};

export default function StatisticsSection({ breakdown = {}, total = 0, done = 0, progress = 0 }) {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const activeStatus = searchParams.get('status') || '';

  const handleStatusClick = (status) => {
    patchUrl({ status: status || '', project_detail_works_page: '1' });
  };

  const kpiItems = useMemo(
    () => [
      {
        key: 'total',
        label: 'Total Works',
        value: total,
        icon: 'solar:layers-minimalistic-broken',
        variant: 'primary',
        active: activeStatus === '',
        hint: 'Clear filter',
        onClick: () => handleStatusClick(''),
      },
      {
        key: 'pending',
        label: 'Pending',
        value: breakdown.pending ?? 0,
        icon: 'solar:hourglass-broken',
        variant: 'warning',
        active: activeStatus === 'pending',
        hint: 'Filter by Pending',
        onClick: () => handleStatusClick('pending'),
      },
      {
        key: 'in_progress',
        label: 'In Progress',
        value: breakdown.in_progress ?? 0,
        icon: 'solar:play-circle-broken',
        variant: 'info',
        active: activeStatus === 'in_progress',
        hint: 'Filter by In Progress',
        onClick: () => handleStatusClick('in_progress'),
      },
      {
        key: 'delayed',
        label: 'Delayed',
        value: breakdown.delayed ?? 0,
        icon: 'solar:danger-triangle-broken',
        variant: 'danger',
        active: activeStatus === 'delayed',
        hint: 'Filter by Delayed',
        onClick: () => handleStatusClick('delayed'),
      },
      {
        key: 'completed',
        label: 'Completed',
        value: breakdown.completed ?? 0,
        icon: 'solar:check-circle-broken',
        variant: 'success',
        active: activeStatus === 'completed',
        hint: 'Filter by Completed',
        onClick: () => handleStatusClick('completed'),
      },
      {
        key: 'cancelled',
        label: 'Cancelled',
        value: breakdown.cancelled ?? 0,
        icon: 'solar:close-circle-broken',
        variant: 'secondary',
        active: activeStatus === 'cancelled',
        hint: 'Filter by Cancelled',
        onClick: () => handleStatusClick('cancelled'),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [total, breakdown, activeStatus]
  );

  return (
    <Card className="mt-3">
      <CardHeader className="py-2 border-bottom">
        <span className="fw-semibold d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:chart-2-broken" className="fs-18" />
          Statistics
        </span>
      </CardHeader>
      <CardBody className="p-2 p-sm-3">
        <KpiStrip items={kpiItems} minWidth={140} className="mb-3" />

        <Row className="g-2 mb-3">
          {Object.entries(breakdown).map(([key, val]) => {
            const s = WORK_STATUS[key] ?? { bg: 'secondary', label: key };
            const pct = total > 0 ? Math.round((val / total) * 100) : 0;
            return (
              <Col md={6} key={key}>
                <div
                  className="p-1 rounded cursor-pointer"
                  onClick={() => handleStatusClick(key)}
                  title={`Filter by ${s.label}`}
                >
                  <div className="d-flex align-items-center justify-content-between mb-1">
                    <small className="text-capitalize text-muted">{s.label}</small>
                    <small className="fw-semibold">
                      {val} <span className="text-muted fw-normal">({pct}%)</span>
                    </small>
                  </div>
                  <ProgressBar now={pct} variant={s.bg} style={{ height: 5 }} />
                </div>
              </Col>
            );
          })}
        </Row>

        <div className="border rounded p-3 bg-light">
          <div className="d-flex justify-content-between mb-2">
            <span className="fw-medium">Overall Completion</span>
            <span className="fw-bold text-success">{progress}%</span>
          </div>
          <ProgressBar now={progress} variant="success" style={{ height: 8 }} className="rounded-pill" />
          <div className="d-flex justify-content-between mt-2">
            <small className="text-muted">
              {done} of {total} works completed or closed
            </small>
            <small className="text-muted">{Math.max(0, total - done)} remaining</small>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}