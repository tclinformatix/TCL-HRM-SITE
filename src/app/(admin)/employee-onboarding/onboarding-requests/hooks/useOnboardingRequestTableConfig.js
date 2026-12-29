import { useMemo } from 'react';
import { AppBadge, defineColumn, formatDateText, StatusBadge } from '@/core';

export const RequestTypeBadge = ({ type }) => (
  <AppBadge variant={type === 'New' ? 'primary' : 'info'} size="sm">
    {type || '—'}
  </AppBadge>
);

export const useOnboardingRequestTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'employee_name',
        label: 'Employee',
        underlineOnHover: true,
        align: 'left',
        minWidth: 190,
        render: (_, row) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-body-emphasis fs-13">{row?.employee_name || '—'}</span>
            <span className="font-monospace text-primary fw-medium fs-11">{row?.employee_code}</span>
          </div>
        ),
      }),
      defineColumn({
        key: 'request_type',
        label: 'Type',
        align: 'center',
        minWidth: 90,
        render: (value) => <RequestTypeBadge type={value} />,
      }),
      defineColumn({
        key: 'sections',
        label: 'Sections',
        align: 'left',
        minWidth: 220,
        render: (value, row) => (
          <span className="fs-13">
            {row?.request_type === 'New'
              ? 'Full employee record'
              : (value || []).join(', ') || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'source_display',
        label: 'Source',
        align: 'left',
        minWidth: 130,
        render: (value) => <span className="fs-13">{value || '—'}</span>,
      }),
      defineColumn({
        key: 'submitted_by_name',
        label: 'Submitted By',
        align: 'left',
        minWidth: 160,
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="fs-13">{value || '—'}</span>
            <span className="text-muted fs-11">
              {formatDateText(row?.resubmitted_at || row?.submitted_at)}
            </span>
          </div>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        minWidth: 130,
        render: (value, row) => (
          <div className="d-flex flex-column align-items-center gap-1">
            <StatusBadge value={value} />
            {row?.apply_error ? (
              <span className="text-danger fs-11">Could not be applied</span>
            ) : value === 'Pending' && !row?.is_sent ? (
              <span className="text-danger fs-11">Not sent</span>
            ) : row?.awaiting_me ? (
              <span className="text-primary fs-11">Waiting for you</span>
            ) : null}
          </div>
        ),
      }),
    ],
    []
  );

  return { columns };
};

export default useOnboardingRequestTableConfig;
