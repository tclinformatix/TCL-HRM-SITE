import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, makeDateColumn } from '@/core';

export const useCompanyDepartmentTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'department_code',
        label: 'Code',
        isCode: true,
        copyable: true,
        align: 'center',
        minWidth: 160,
      }),
      defineColumn({
        key: 'name',
        label: 'Department Name',
        underlineOnHover: true,
        minWidth: 160,
        whiteSpace: 'normal',
        render: (value, row) => (
          <div className="d-flex flex-column text-wrap">
            <span className="fw-semibold text-body-emphasis fs-13">
              {value || row?.name || '—'}
            </span>
            {row?.description && (
              <small className="text-muted text-wrap mt-0.5" style={{ maxWidth: 260 }}>
                {row.description}
              </small>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'department_id_prefix',
        label: 'Prefix',
        align: 'center',
        minWidth: 70,
        render: (value) => (
          <span className="font-monospace text-secondary fs-12 fw-medium">
            {value !== undefined && value !== null && value !== '' ? value : '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'location_name',
        label: 'Location',
        minWidth: 180,
        whiteSpace: 'normal',
        render: (value) => (
          <span className="text-muted fs-13 text-wrap d-inline-block">
            {value || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'parent_department_name',
        label: 'Parent Department',
        minWidth: 200,
        whiteSpace: 'normal',
        render: (value) => (
          <span className="text-muted fs-13 text-wrap d-inline-block">
            {value || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'department_type_names',
        label: 'Department Types',
        minWidth: 160,
        whiteSpace: 'normal',
        render: (value, row) => {
          const types = Array.isArray(value)
            ? value
            : Array.isArray(row?.department_type_names)
            ? row.department_type_names
            : [];
          if (types.length === 0) return <span className="text-muted fs-12">—</span>;
          return (
            <div className="d-flex flex-wrap gap-1">
              {types.map((typeName, idx) => (
                <Badge
                  key={idx}
                  bg="info"
                  className="badge-soft-info fs-11 fw-normal px-2 py-0.5"
                >
                  {typeName}
                </Badge>
              ))}
            </div>
          );
        },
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

export default useCompanyDepartmentTableConfig;
