import { useMemo } from 'react';
import { defineColumn } from '@/core';

export const useItemSubCategoryTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'code',
        label: 'Sub Category Code',
        width: 150,
        copyable: true,
        render: (_, record) => (
          <div
            className="text-secondary text-wrap fw-semibold font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '120px' }}
          >
            {record.code || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'name',
        label: 'Subcategory Name',
        underlineOnHover: true,
        width: 200,
        render: (value) => (
          <div
            className="text-wrap fw-semibold text-dark"
            style={{ whiteSpace: 'normal', minWidth: '180px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'category_name',
        label: 'Category Name',
        width: 200,
        render: (value) => (
          <div
            className="text-wrap text-muted"
            style={{ whiteSpace: 'normal', minWidth: '180px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      { key: 'view' },
      { key: 'delete', visibleWhen: (record) => record?.is_active !== false },
      { key: 'history' },
    ],
    []
  );

  return { columns, actions };
};

export default useItemSubCategoryTableConfig;
