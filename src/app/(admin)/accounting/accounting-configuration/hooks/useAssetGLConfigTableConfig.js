import { useMemo } from 'react';
import { makeTextColumn } from '@/core';

export const useAssetGLConfigTableConfig = ({ onEdit } = {}) => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'category_name',
        label: 'Asset Category',
        weight: 'medium',
        tone: 'emphasis',
        fallbackKeys: ['category'],
      }),
      makeTextColumn({
        key: 'asset_account_name',
        label: 'Asset Account',
      }),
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
