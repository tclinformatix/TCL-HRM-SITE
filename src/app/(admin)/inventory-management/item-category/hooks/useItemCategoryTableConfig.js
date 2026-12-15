import { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeStatusColumn,
} from '@/core';

export const useItemCategoryTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'code',
        label: 'Category Code',
        width: 120,
        copyable: true,
        render: (_, record) => (
          <div
            className="text-secondary text-wrap fw-semibold font-monospace fs-13"
            style={{ whiteSpace: 'normal', minWidth: '100px' }}
          >
            {record.code || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'name',
        label: 'Category Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div
            className="text-wrap fw-semibold text-dark fs-13"
            style={{ whiteSpace: 'normal', minWidth: '180px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'valuation_method_display',
        label: 'Valuation Method',
        width: 120,
        render: (value, row) => (
          <div
            className="text-wrap text-muted"
            style={{ whiteSpace: 'normal', minWidth: '110px' }}
          >
            {value || row.valuation_method || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'inventory_account_name',
        label: 'Inventory Account',
        width: 150,
        render: (value) => (
          <div
            className="text-wrap text-muted"
            style={{ whiteSpace: 'normal', minWidth: '140px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'cogs_account_name',
        label: 'COGS Account',
        width: 150,
        render: (value) => (
          <div
            className="text-wrap text-muted"
            style={{ whiteSpace: 'normal', minWidth: '140px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'adjustment_account_name',
        label: 'Adjustment Account',
        width: 150,
        render: (value) => (
          <div
            className="text-wrap text-muted"
            style={{ whiteSpace: 'normal', minWidth: '140px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      makeBadgeColumn({
        key: 'category_priority',
        label: 'Priority',
        align: 'center',
        width: 80,
        variant: 'light',
        badgeClassName: 'text-dark border font-monospace',
        getValue: (row) => row?.category_priority ?? 0,
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 90,
        displayKey: null,
        getValue: (row) => (row?.is_active ? 'Active' : 'Inactive'),
      }),
    ],
    []
  );

  return { columns };
};

export default useItemCategoryTableConfig;
