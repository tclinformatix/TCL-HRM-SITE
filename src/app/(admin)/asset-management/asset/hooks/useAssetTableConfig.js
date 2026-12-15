import { useMemo } from 'react';
import {
  defineColumn,
  formatAmount,
  makeDateColumn,
  makeStatusColumn,
} from '@/core';
import { truncateText } from '@/utils/text';

export const useAssetTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'asset_code',
        label: 'Code',
        copyable: true,
        render: (value) => (
          <div className="text-wrap text-secondary font-monospace">{value ?? '—'}</div>
        ),
      }),
      defineColumn({
        key: 'name',
        label: 'Name',
        underlineOnHover: true,
        render: (value) => (
          <span className="fw-medium text-dark">{truncateText(value || '—', 25)}</span>
        ),
      }),
      defineColumn({
        key: 'category_name',
        label: 'Category',
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-medium">{truncateText(value || '—', 20)}</span>
            <small className="text-muted">
              {truncateText(row?.sub_category_name || row?.sub_category || '—', 16)}
            </small>
          </div>
        ),
      }),
      defineColumn({
        key: 'custodian',
        label: 'Custodian',
        render: (value, row) => truncateText(row?.custodian_name || value || '—', 16),
      }),
      defineColumn({
        key: 'current_location',
        label: 'Location',
        render: (value, row) => truncateText(row?.current_location_name || value || '—', 16),
      }),
      makeDateColumn({
        key: 'purchase_date',
        label: 'Purchase Date',
        align: 'center',
      }),
      defineColumn({
        key: 'purchase_cost',
        label: 'Cost',
        align: 'end',
        render: (value) => {
          if (value === null || value === undefined || value === '') return '—';
          return <span className="font-monospace text-dark">{formatAmount(value)}</span>;
        },
      }),
      makeStatusColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        displayKey: null,
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'delete',
        visibleWhen: (row) => Boolean(row?.can_delete),
      },
      { key: 'history' },
    ],
    []
  );

  return { columns, actions };
};

export default useAssetTableConfig;
