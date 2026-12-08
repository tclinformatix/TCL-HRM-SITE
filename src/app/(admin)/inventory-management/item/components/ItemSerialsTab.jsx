'use client';

import { useMemo } from 'react';
import { CrudTabTable } from '@/core';
import { serialApi } from '@/app/(admin)/inventory-management/serial/utils/serialApi';
import { useSerialTableConfig } from '@/app/(admin)/inventory-management/serial/hooks/useSerialTableConfig';
import {
  buildSerialFormConfig,
  getDefaultSerialValues,
} from '@/app/(admin)/inventory-management/serial/config/form.config';
import { ITEM_SERIALS_TAB } from '../config/module.config';

export default function ItemSerialsTab({ companyId, itemId, item }) {
  const { columns } = useSerialTableConfig({ hideItemColumn: true });

  const parentRecord = useMemo(
    () => ({ ...(item || {}), id: itemId, company: companyId, company_id: companyId }),
    [item, itemId, companyId]
  );

  const formConfig = useMemo(() => {
    const base = buildSerialFormConfig({ item_id: String(itemId || '') });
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
        ...getDefaultSerialValues(rec, { fixedItemId: itemId }),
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
      ...serialApi,
      create: ({ item_id, ...body }) =>
        serialApi.create({
          ...body,
          item: Number(body.item || item_id || itemId),
        }),
    }),
    [itemId]
  );

  return (
    <CrudTabTable
      config={ITEM_SERIALS_TAB}
      api={tabApi}
      parentRecord={parentRecord}
      columns={columns}
      formConfig={formConfig}
      colProps={false}
    />
  );
}
