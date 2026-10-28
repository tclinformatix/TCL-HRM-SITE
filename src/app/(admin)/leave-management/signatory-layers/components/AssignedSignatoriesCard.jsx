'use client';

import React from 'react';
import { Card, CardHeader, CardBody, Table } from 'react-bootstrap';
import { AppBadge } from '@/core';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useAssignedSignatoriesTableConfig } from '../hooks/useAssignedSignatoriesTableConfig';

/**
 * AssignedSignatoriesCard
 * Renders the assigned signatories sub-table for the Signatory Layer details view.
 *
 * @param {object} props
 * @param {object} props.record - Full signatory layer record
 */
export const AssignedSignatoriesCard = ({ record }) => {
  const signatories = record?.signatories || [];
  const { columns } = useAssignedSignatoriesTableConfig();

  return (
    <Card className="border shadow-sm rounded-3 mt-3">
      <CardHeader className="py-2.5 px-3 d-flex align-items-center justify-content-between border-bottom bg-light bg-opacity-50">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon
            icon="solar:users-group-rounded-broken"
            className="text-primary fs-18"
          />
          <span className="fw-semibold text-dark fs-14">
            Assigned Signatories
          </span>
          <AppBadge variant="primary" size="sm" pill>
            {signatories.length}
          </AppBadge>
        </div>
      </CardHeader>

      <CardBody className="p-0">
        {signatories.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <IconifyIcon
              icon="solar:user-cross-broken"
              className="fs-32 mb-2 text-secondary opacity-75"
            />
            <div className="fs-13">No signatories assigned to this layer.</div>
          </div>
        ) : (
          <div className="table-responsive">
            <Table hover className="align-middle mb-0 text-nowrap fs-13">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '45px' }} className="text-center">#</th>
                  {columns.map((col) => (
                    <th key={col.key} className={col.headerClassName || ''}>
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {signatories.map((emp, idx) => (
                  <tr key={emp?.employee_id || idx}>
                    <td className="text-center text-muted fw-medium font-monospace fs-12">
                      {idx + 1}
                    </td>
                    {columns.map((col) => {
                      const val = emp?.[col.key];
                      return (
                        <td key={col.key} className={col.className || ''}>
                          {col.render ? col.render(val, emp) : val ?? '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </CardBody>
    </Card>
  );
};

export default AssignedSignatoriesCard;
