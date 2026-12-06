'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { warehouseApi } from '../utils/warehouseApi';
import { WAREHOUSE_CONFIG } from '../config/module.config';
import { WAREHOUSE_DETAIL_CONFIG } from '../config/detail.config';
import CreateWarehouseModal from '../modals/CreateWarehouseModal';
import WarehouseDetailDashboard from './components/WarehouseDetailDashboard';
import WarehouseBinLocationsSection from './components/WarehouseBinLocationsSection';

function WarehouseDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company');
    return {
      ...WAREHOUSE_DETAIL_CONFIG,
      fallbackUrl: company
        ? `/inventory-management/warehouse-management?company=${encodeURIComponent(company)}`
        : '/inventory-management/warehouse-management',
    };
  }, [searchParams]);

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudDetailsPage
      config={WAREHOUSE_CONFIG}
      detailConfig={detailConfig}
      api={warehouseApi}
      recordId={id}
      actions={actions}
      EditModal={CreateWarehouseModal}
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

export default function WarehouseDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Warehouse Details"
          message="Loading warehouse details…"
        />
      }
    >
      <WarehouseDetailContent />
    </Suspense>
  );
}
