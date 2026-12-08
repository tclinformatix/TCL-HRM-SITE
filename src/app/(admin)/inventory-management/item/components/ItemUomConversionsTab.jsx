'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudTabTable } from '@/core';
import { uomConversionApi } from '@/app/(admin)/inventory-management/uom-conversion/utils/uomConversionApi';
import { useUomConversionTableConfig } from '@/app/(admin)/inventory-management/uom-conversion/hooks/useUomConversionTableConfig';
import CreateUomConversionModal from '@/app/(admin)/inventory-management/uom-conversion/modals/CreateUomConversionModal';
import { ITEM_UOM_CONVERSIONS_TAB } from '../config/module.config';

export default function ItemUomConversionsTab({ companyId }) {
  const router = useRouter();
  const { columns } = useUomConversionTableConfig();

  const parentRecord = useMemo(
    () => ({ id: companyId, company: companyId, company_id: companyId }),
    [companyId]
  );

  const tabApi = useMemo(
    () => ({
      ...uomConversionApi,
      get: (params) => uomConversionApi.get({ ...params, company_id: companyId }),
    }),
    [companyId]
  );

  const rowActions = useMemo(
    () => (baseActions) => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        permission: 'view',
        onClick: (row) =>
          router.push(
            `/inventory-management/uom-conversion/${row.id}?company=${encodeURIComponent(companyId || '')}`
          ),
      },
      ...baseActions.filter((a) => a.key !== 'view'),
    ],
    [router, companyId]
  );

  return (
    <CrudTabTable
      config={ITEM_UOM_CONVERSIONS_TAB}
      api={tabApi}
      parentRecord={parentRecord}
      columns={columns}
      CreateModal={CreateUomConversionModal}
      rowActions={rowActions}
      onRowClick={(row) =>
        router.push(
          `/inventory-management/uom-conversion/${row.id}?company=${encodeURIComponent(companyId || '')}`
        )
      }
      colProps={false}
    />
  );
}
