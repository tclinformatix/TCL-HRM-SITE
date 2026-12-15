import { useMemo } from 'react';
import {
  defineColumn,
  makeDateColumn,
  makeStatusColumn,
} from '@/core';

export const useTermsAndConditionsTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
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
      }),
      defineColumn({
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
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 100,
        displayKey: null,
        getValue: (row) => (row?.is_active ? 'active' : 'inactive'),
      }),
      makeDateColumn({
        key: 'created_at',
        label: 'Created At',
        width: 130,
        align: 'center',
      }),
    ],
    []
  );

  return { columns };
};

export default useTermsAndConditionsTableConfig;
