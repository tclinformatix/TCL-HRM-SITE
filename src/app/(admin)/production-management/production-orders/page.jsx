'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { productionOrderApi } from '@/components/production/productionApi';
import OrderModal from '@/components/production/OrderModal';
import { PRODUCTION_ORDERS_CONFIG } from './config/module.config';
import { useProductionOrderTableConfig } from './hooks/useProductionOrderTableConfig';

export default function ProductionOrderListPage() {
  const crud = useCrudList(PRODUCTION_ORDERS_CONFIG, productionOrderApi);
  const { columns } = useProductionOrderTableConfig();

  return (
    <CrudListPage
      config={PRODUCTION_ORDERS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={OrderModal}
      createModalProps={{
        companyId: crud.company,
      }}
    />
  );
}
