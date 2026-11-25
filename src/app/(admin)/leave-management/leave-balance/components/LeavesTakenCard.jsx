'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Table, Badge } from 'react-bootstrap';
import { IconifyIcon } from '@/core';
import { useLeavesTakenTableConfig } from '../hooks/useLeavesTakenTableConfig';
import { guideAnchor } from '@/guidance/anchor';

export default function LeavesTakenCard({ record }) {
  const leaveRequests = record?.leave_requests || [];
  const companyId = record?.company_id || record?.company?.id;
  const { columns } = useLeavesTakenTableConfig({ companyId });

  const sumDays = (status) =>
    leaveRequests
      .filter((lr) => lr.status === status)
      .reduce((total, lr) => total + (lr.days_in_year || 0), 0);

  const approvedDays = sumDays('Approved');
  const pendingDays = sumDays('Pending');

  return (
    <Card className="border mb-3" {...guideAnchor('leave-balance/detail.leaves_taken')}>
      <CardHeader className="py-2.5 d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:calendar-mark-broken" className="text-primary fs-18" />
          <span className="fw-semibold text-dark fs-14">Leaves Taken</span>
          <Badge bg="primary" pill className="fs-11">
            {leaveRequests.length}
          </Badge>
        </div>
        <div className="d-flex align-items-center gap-3 fs-12">
          <span className="text-success fw-semibold">Approved: {approvedDays} Days</span>
          <span className="text-warning fw-semibold">Pending: {pendingDays} Days</span>
        </div>
      </CardHeader>
      <CardBody className="p-0">
        {leaveRequests.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <IconifyIcon icon="solar:calendar-minimalistic-broken" className="fs-32 mb-2 text-secondary" />
            <div>No approved or pending leave recorded for this balance in {record?.year || 'this year'}.</div>
          </div>
        ) : (
          <div className="table-responsive">
            <Table hover className="align-middle mb-0 text-nowrap">
              <thead className="table-light">
                <tr>
                  {columns.map((col) => (
                    <th key={col.key} className={col.headerClassName || ''}>
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leaveRequests.map((row, idx) => (
                  <tr key={row.id || idx}>
                    {columns.map((col) => (
                      <td key={col.key} className={col.className || ''}>
                        {col.render ? col.render(row[col.key], row, idx) : row[col.key] ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
