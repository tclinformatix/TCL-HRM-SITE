'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { routingApi } from '@/components/production/productionApi';
import RoutingModal from '@/components/production/RoutingModal';
import { ROUTINGS_CONFIG } from './config/module.config';
import { useRoutingTableConfig } from './hooks/useRoutingTableConfig';

export default function RoutingsPage() {
  const crud = useCrudList(ROUTINGS_CONFIG, routingApi);
  const { columns } = useRoutingTableConfig();

  return (
    <CrudListPage
      config={ROUTINGS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={RoutingModal}
      createModalProps={{
        companyId: crud.company,
      }}
    />
  );
}
