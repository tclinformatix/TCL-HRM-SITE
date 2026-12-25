'use client';

import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  CrudTabTable,
  FEATURE_KEYS,
  showToast,
  useFeaturePermissions,
} from '@/core';
import { ITEM_SUPPLIERS_TAB } from '../config/module.config';
import { buildSupplierLinkFormConfig } from '../config/form.config';
import { itemApi } from '../utils/itemApi';
import { useItemSupplierTableConfig } from '../hooks/useItemSupplierTableConfig';

export default function ItemSuppliersTab({ companyId, itemId, parentRecord: rawParent }) {
  const queryClient = useQueryClient();
  const { can } = useFeaturePermissions(FEATURE_KEYS.ITEM, ['update']);

  const parentRecord = useMemo(
    () => ({ ...(rawParent || {}), id: itemId, company: companyId, company_id: companyId }),
    [rawParent, itemId, companyId]
  );

  const formConfig = useMemo(
    () => buildSupplierLinkFormConfig({ defaultCompanyId: String(companyId || '') }),
    [companyId]
  );

  const tabApi = useMemo(
    () => ({
      get: (params) => itemApi.listSuppliers(itemId, params),
      create: ({ item_id: _ignored, ...payload }) => itemApi.addSupplier(itemId, payload),
      update: (_linkId, payload) => itemApi.updateSupplier(itemId, payload),
      delete: (linkId) => itemApi.removeSupplier(itemId, linkId),
    }),
    [itemId]
  );

  const handleTogglePreferred = useCallback(
    async (record) => {
      if (!can?.update || !record?.id) return;
      try {
        await itemApi.setPreferredSupplier(itemId, record.id);
        showToast(`${record.supplier_name || 'Supplier'} set as preferred.`, 'success');
        await queryClient.invalidateQueries({ queryKey: [ITEM_SUPPLIERS_TAB.queryKey] });
      } catch (err) {
        showToast(err?.message || 'Failed to update preferred supplier.', 'danger');
      }
    },
    [can?.update, itemId, queryClient]
  );

  const { columns } = useItemSupplierTableConfig({
    canUpdate: Boolean(can?.update),
    onTogglePreferred: handleTogglePreferred,
  });

  return (
    <CrudTabTable
      config={ITEM_SUPPLIERS_TAB}
      api={tabApi}
      parentRecord={parentRecord}
      columns={columns}
      formConfig={formConfig}
      colProps={false}
    />
  );
}
