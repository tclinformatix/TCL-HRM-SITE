import { useMemo } from 'react';
import {
  defineColumn,
  makeCurrencyColumn,
  makeEmployeeColumn,
  makeTextMetaColumn,
} from '@/core';

/**
 * Shared table column configuration for borrowing pay-period recovery statistics
 * across loan management and salary advance management.
 */
export const useRepaymentTableConfig = ({ is_processed, onView } = {}) => {
  const columns = useMemo(
    () => [
      makeEmployeeColumn({
        underlineOnHover: true,
        showMeta: false,
      }),
      makeTextMetaColumn({
        key: 'department_designation',
        label: 'Department / Designation',
        getPrimary: (record) => record?.employee?.department || '—',
        getSecondary: (record) => record?.employee?.designation || '—',
      }),
      defineColumn({
        key: 'location',
        label: 'Location',
        render: (_, record) => (
          <span className="text-body-emphasis fs-12">
            {record?.employee?.location || '—'}
          </span>
        ),
      }),
      makeCurrencyColumn({
        key: is_processed ? 'amount_recovered' : 'expected_amount',
        label: is_processed ? 'Amount Recovered' : 'Expected Deduction',
        weight: 'bold',
      }),
      makeCurrencyColumn({
        key: is_processed ? 'balance_after' : 'remaining_after',
        label: is_processed ? 'Balance After' : 'Remaining Balance',
        tone: 'muted',
        weight: 'medium',
      }),
    ],
    [is_processed]
  );

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
      },
    ],
    [onView]
  );

  return {
    columns,
    actions,
  };
};

export default useRepaymentTableConfig;
