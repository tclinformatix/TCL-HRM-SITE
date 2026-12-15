import React, { useMemo } from 'react';

export const useAssetGLConfigTableConfig = ({ onEdit } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'category_name',
        label: 'Asset Category',
        render: (_, r) => <span className="fw-medium">{r.category_name || r.category}</span>,
      },
      {
        key: 'asset_account_name',
        label: 'Asset Account',
        render: (_, r) => r.asset_account_name || '—',
      },
    ],
    []
  );

  const actions = useMemo(
    () => [{ key: 'edit', title: 'Edit GL accounts', onClick: onEdit }],
    [onEdit]
  );

  return { columns, actions };
};

export default useAssetGLConfigTableConfig;
