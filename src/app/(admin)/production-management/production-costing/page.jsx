'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { productionCostingApi } from '@/components/production/productionApi';
import { PRODUCTION_COSTING_CONFIG } from './config/module.config';
import { useProductionCostingTableConfig } from './hooks/useProductionCostingTableConfig';

export default function ProductionCostingPage() {
  const crud = useCrudList(PRODUCTION_COSTING_CONFIG, productionCostingApi);
  const { columns } = useProductionCostingTableConfig();

  return (
    <CrudListPage
      config={PRODUCTION_COSTING_CONFIG}
      crud={crud}
      columns={columns}
    />
  );
}
