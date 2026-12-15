import React, { useMemo } from 'react';
import { AppButton, IconifyIcon } from '@/core';

export const useSisterCompanyTableConfig = ({ onViewCompany } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Sister Company Name',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => (
          <div
            className="d-flex align-items-center gap-2 cursor-pointer group"
            role="button"
            tabIndex={0}
            onClick={() => onViewCompany?.(row)}
          >
            <div
              className="avatar-xs rounded bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center flex-shrink-0"
              style={{ width: 28, height: 28 }}
            >
              <IconifyIcon icon="solar:buildings-2-broken" className="fs-15" />
            </div>
            <span className="fw-semibold text-body-emphasis fs-13 text-primary-hover">
              {value || row?.name || '—'}
            </span>
          </div>
        ),
      },
      {
        key: 'actions',
        label: 'Action',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (_, row) => (
          <AppButton
            variant="soft-primary"
            size="sm"
            className="d-inline-flex align-items-center gap-1"
            onClick={() => onViewCompany?.(row)}
          >
            <span>View Company</span>
            <IconifyIcon icon="solar:arrow-right-linear" className="fs-13" />
          </AppButton>
        ),
      },
    ],
    [onViewCompany]
  );

  return { columns };
};

export default useSisterCompanyTableConfig;
