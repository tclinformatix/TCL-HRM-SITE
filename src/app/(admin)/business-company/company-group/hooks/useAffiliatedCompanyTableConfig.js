import React, { useMemo } from 'react';
import { AppButton, IconifyIcon } from '@/core';

export const useAffiliatedCompanyTableConfig = ({ onViewCompany } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Company Name',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => (
          <button
            type="button"
            className="btn btn-link p-0 text-start text-decoration-none d-inline-flex align-items-center gap-2 group"
            onClick={() => onViewCompany?.(row)}
          >
            <span
              className="avatar-xs rounded-circle bg-primary bg-opacity-10 d-inline-flex align-items-center justify-content-center text-primary flex-shrink-0"
              style={{ width: 28, height: 28 }}
            >
              <IconifyIcon icon="solar:buildings-2-broken" className="fs-15" />
            </span>
            <span className="fw-semibold text-body-emphasis fs-13 text-primary-hover">
              {value || row?.name || '—'}
            </span>
          </button>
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

export default useAffiliatedCompanyTableConfig;
