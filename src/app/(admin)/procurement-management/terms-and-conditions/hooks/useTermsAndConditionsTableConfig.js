import { useMemo } from 'react';
import { formatDateText } from '@/core';

export const useTermsAndConditionsTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'title',
        label: 'Terms & Conditions Title',
        underlineOnHover: true,
        width: 250,
        render: (value) => (
          <div
            className="text-wrap fw-semibold text-dark fs-13"
            style={{ whiteSpace: 'normal', minWidth: '250px' }}
          >
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'company_name',
        label: 'Company',
        width: 200,
        render: (value) => (
          <div
            className="text-wrap fs-12 text-muted"
            style={{ whiteSpace: 'normal', minWidth: '200px' }}
          >
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 100,
      },
      {
        key: 'created_at',
        label: 'Created At',
        width: 130,
        align: 'center',
        render: (value) => (
          <div
            className="text-wrap fs-12 text-muted font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '130px' }}
          >
            {value ? formatDateText(value) : '—'}
          </div>
        ),
      },
    ],
    []
  );

  return { columns };
};

export default useTermsAndConditionsTableConfig;
