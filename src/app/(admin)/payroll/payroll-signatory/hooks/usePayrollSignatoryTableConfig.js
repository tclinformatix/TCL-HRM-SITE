'use client';

import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, formatDateText } from '@/core';

export function usePayrollSignatoryTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'company_name',
        label: 'Company',
        minWidth: 180,
        render: (val) => <div className="fw-medium">{val || '—'}</div>,
      }),
      defineColumn({
        key: 'signatory_layer',
        label: 'Layer',
        width: 110,
        align: 'center',
        render: (val) => <Badge bg="primary">Layer {val}</Badge>,
      }),
      defineColumn({
        key: 'signatory_details',
        label: 'Signatories',
        minWidth: 260,
        render: (details) => {
          const list = Array.isArray(details) ? details : [];
          if (list.length === 0) {
            return <span className="text-muted small">No employees assigned</span>;
          }
          return (
            <div className="d-flex flex-wrap gap-1">
              {list.slice(0, 3).map((emp, idx) => (
                <Badge key={emp.employee_id || idx} bg="info" className="small">
                  {emp.name}
                </Badge>
              ))}
              {list.length > 3 && (
                <Badge bg="secondary" className="small">
                  +{list.length - 3} more
                </Badge>
              )}
            </div>
          );
        },
      }),
      defineColumn({
        key: 'signatory_count',
        label: 'Count',
        width: 120,
        align: 'center',
        render: (val, row) => {
          const count = val ?? row?.signatory_details?.length ?? row?.signatory?.length ?? 0;
          return <Badge bg="secondary">{count} employees</Badge>;
        },
      }),
      defineColumn({
        key: 'created_at',
        label: 'Created',
        width: 130,
        render: (val) => (
          <small className="text-muted">{val ? formatDateText(val) : '—'}</small>
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default usePayrollSignatoryTableConfig;
