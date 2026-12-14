'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { productionOrderApi } from '@/components/production/productionApi';
import { PRODUCTION_ORDERS_CONFIG } from './config/module.config';
import { useProductionOrderTableConfig } from './hooks/useProductionOrderTableConfig';
import ProductionOrderFormModal from './modals/ProductionOrderFormModal';

export default function ProductionOrderListPage() {
  const crud = useCrudList(PRODUCTION_ORDERS_CONFIG, productionOrderApi);
  const { columns } = useProductionOrderTableConfig();

  return (
    <CrudListPage
      config={PRODUCTION_ORDERS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={ProductionOrderFormModal}
      createModalProps={{
        companies: crud.companies,
      }}
    />
  );
}
