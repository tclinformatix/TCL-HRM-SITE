'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { bomApi } from '@/components/production/productionApi';
import { BOM_CONFIG } from './config/module.config';
import { useBomTableConfig } from './hooks/useBomTableConfig';
import BomFormModal from './modals/BomFormModal';

export default function BomListPage() {
  const crud = useCrudList(BOM_CONFIG, bomApi);
  const { columns } = useBomTableConfig();

  return (
    <CrudListPage
      config={BOM_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={BomFormModal}
      createModalProps={{
        companies: crud.companies,
      }}
    />
  );
}
