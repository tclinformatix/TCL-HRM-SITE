'use client';

import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import { warehouseApi } from '../utils/warehouseApi';
import { WAREHOUSE_CONFIG } from '../config/module.config';
import { WAREHOUSE_DETAIL_CONFIG } from '../config/detail.config';
import { buildWarehouseFormConfig } from '../config/form.config';
import WarehouseDetailDashboard from './components/WarehouseDetailDashboard';
import WarehouseBinLocationsSection from './components/WarehouseBinLocationsSection';

export default function WarehouseDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company') || '';

  const detailConfig = useMemo(() => {
    return {
      ...WAREHOUSE_DETAIL_CONFIG,
      fallbackUrl: urlCompany
        ? `/inventory-management/warehouse-management?company=${encodeURIComponent(urlCompany)}`
        : '/inventory-management/warehouse-management',
    };
  }, [urlCompany]);

  const formConfig = useMemo(
    () => buildWarehouseFormConfig({ defaultCompanyId: urlCompany }),
    [urlCompany]
  );

  return (
    <CrudDetailsPage
      config={WAREHOUSE_CONFIG}
      detailConfig={detailConfig}
      api={warehouseApi}
      recordId={id}
      formConfig={formConfig}
      afterSections={({ record }) => {
        if (!record) return null;
        const companyId =
          record?.company?.id ?? record?.company ?? searchParams.get('company') ?? '';
        return (
          <div className="mt-3 d-flex flex-column gap-3">
            <WarehouseDetailDashboard company={companyId} warehouseId={id} />
            <WarehouseBinLocationsSection
              warehouseId={id}
              companyId={companyId}
              warehouseCode={record?.code || ''}
              warehouseName={record?.name || ''}
            />
          </div>
        );
      }}
    />
  );
}
