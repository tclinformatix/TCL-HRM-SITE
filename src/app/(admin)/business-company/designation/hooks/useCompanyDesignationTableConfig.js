import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, makeDateColumn } from '@/core';

export const useCompanyDesignationTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'designation_code',
        label: 'Code',
        isCode: true,
        copyable: true,
        minWidth: 120,
      }),
      defineColumn({
        key: 'title',
        label: 'Designation Title',
        underlineOnHover: true,
        minWidth: 200,
        whiteSpace: 'normal',
        render: (value, row) => (
          <div className="d-flex flex-column text-wrap">
            <span className="fw-semibold text-body-emphasis fs-13">
              {value || row?.title || '—'}
            </span>
            {row?.description && (
              <small className="text-muted text-wrap mt-0.5" style={{ maxWidth: 300 }}>
                {row.description}
              </small>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'designation_weight',
        label: 'Weight',
        align: 'center',
        minWidth: 80,
        render: (value) => (
          <span className="badge bg-secondary-subtle text-secondary font-monospace fs-12 fw-medium px-2 py-1">
            {value !== undefined && value !== null && value !== '' ? value : 0}
          </span>
        ),
      }),
      defineColumn({
        key: 'is_management',
        label: 'Management',
        align: 'center',
        minWidth: 120,
        render: (value) =>
          value ? (
            <Badge bg="primary" className="badge-soft-primary fs-11 fw-medium px-2 py-1">
              Management
            </Badge>
          ) : (
            <span className="text-muted fs-12">No</span>
          ),
      }),
      defineColumn({
        key: 'is_executive',
        label: 'Executive',
        align: 'center',
        minWidth: 120,
        render: (value) =>
          value ? (
            <Badge bg="warning" className="badge-soft-warning fs-11 fw-medium px-2 py-1">
              Executive
            </Badge>
          ) : (
            <span className="text-muted fs-12">No</span>
          ),
      }),
      defineColumn({
        key: 'employee_count',
        label: 'Employees',
        align: 'center',
        minWidth: 100,
        render: (value) => (
          <Badge bg="info" className="badge-soft-info fs-11 fw-semibold px-2 py-1">
            {value || 0}
          </Badge>
        ),
      }),
      makeDateColumn({
        key: 'created_at',
        label: 'Created At',
      }),
    ],
    []
  );

  return { columns };
};

export default useCompanyDesignationTableConfig;
