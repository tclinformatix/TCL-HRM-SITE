'use client';

import { useMemo } from 'react';
import { CrudTabTable } from '@/core';
import { batchApi } from '@/app/(admin)/inventory-management/batch/utils/batchApi';
import { useBatchTableConfig } from '@/app/(admin)/inventory-management/batch/hooks/useBatchTableConfig';
import {
  buildBatchFormConfig,
  getDefaultBatchValues,
} from '@/app/(admin)/inventory-management/batch/config/form.config';
import { ITEM_BATCHES_TAB } from '../config/module.config';

export default function ItemBatchesTab({ companyId, itemId, item }) {
  const { columns } = useBatchTableConfig({ hideItemColumn: true });

  const parentRecord = useMemo(
    () => ({ ...(item || {}), id: itemId, company: companyId, company_id: companyId }),
    [item, itemId, companyId]
  );

  const formConfig = useMemo(() => {
    const base = buildBatchFormConfig({ item_id: String(itemId || '') });
    const itemLabel = item?.sku
      ? `${item.sku}${item?.name ? ` — ${item.name}` : ''}`
      : item?.name || String(itemId || '');

    return {
      ...base,
      defaultValues: {
        ...base.defaultValues,
        company: String(companyId || ''),
        item: String(itemId || ''),
      },
      initialValues: (rec) => ({
        ...getDefaultBatchValues(rec, { fixedItemId: itemId }),
        company: String(companyId || ''),
      }),
      fields: base.fields.map((field) => {
        if (field.name === 'company') {
          return { ...field, disabled: true };
        }
        if (field.name === 'item') {
          return {
            ...field,
            disabled: true,
            initialOption: () =>
              itemId ? { value: String(itemId), label: itemLabel } : undefined,
          };
        }
        return field;
      }),
    };
  }, [companyId, itemId, item?.sku, item?.name]);

  const tabApi = useMemo(
    () => ({
      ...batchApi,
      create: ({ item_id, ...body }) =>
        batchApi.create({
          ...body,
          item: Number(body.item || item_id || itemId),
        }),
    }),
    [itemId]
  );

  return (
    <CrudTabTable
      config={ITEM_BATCHES_TAB}
      api={tabApi}
      parentRecord={parentRecord}
      columns={columns}
      formConfig={formConfig}
      colProps={false}
    />
  );
}
