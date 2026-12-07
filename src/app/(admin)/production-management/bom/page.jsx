'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { bomApi } from '@/components/production/productionApi';
import BomModal from '@/components/production/BomModal';
import { BOM_CONFIG } from './config/module.config';
import { useBomTableConfig } from './hooks/useBomTableConfig';

export default function BomListPage() {
  const crud = useCrudList(BOM_CONFIG, bomApi);
  const { columns } = useBomTableConfig();

  return (
    <CrudListPage
      config={BOM_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={BomModal}
      createModalProps={{
        companyId: crud.company,
      }}
    />
  );
}
