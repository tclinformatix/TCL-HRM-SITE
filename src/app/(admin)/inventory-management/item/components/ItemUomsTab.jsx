'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudTabTable } from '@/core';
import { uomApi } from '@/app/(admin)/inventory-management/unit-of-measurement/utils/uomApi';
import { buildUomFormConfig } from '@/app/(admin)/inventory-management/unit-of-measurement/config/form.config';
import { useUomTableConfig } from '@/app/(admin)/inventory-management/unit-of-measurement/hooks/useUomTableConfig';
import { ITEM_UOMS_TAB } from '../config/module.config';

export default function ItemUomsTab({ companyId }) {
  const router = useRouter();
  const { columns } = useUomTableConfig();

  const parentRecord = useMemo(
    () => ({ id: companyId, company: companyId, company_id: companyId }),
    [companyId]
  );

  const formConfig = useMemo(
    () => buildUomFormConfig({ defaultCompanyId: String(companyId || ''), lockCompany: true }),
    [companyId]
  );

  const tabApi = useMemo(
    () => ({
      ...uomApi,
      get: (params) => uomApi.get({ ...params, company_id: companyId }),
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
            `/inventory-management/unit-of-measurement/${row.id}?company=${encodeURIComponent(companyId || '')}`
          ),
      },
      ...baseActions.filter((a) => a.key !== 'view'),
    ],
    [router, companyId]
  );

  return (
    <CrudTabTable
      config={ITEM_UOMS_TAB}
      api={tabApi}
      parentRecord={parentRecord}
      columns={columns}
      formConfig={formConfig}
      rowActions={rowActions}
      onRowClick={(row) =>
        router.push(
          `/inventory-management/unit-of-measurement/${row.id}?company=${encodeURIComponent(companyId || '')}`
        )
      }
      colProps={false}
    />
  );
}
