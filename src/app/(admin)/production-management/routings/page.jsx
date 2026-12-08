'use client';

import { useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { routingApi } from '@/components/production/productionApi';
import RoutingModal from '@/components/production/RoutingModal';
import { ROUTINGS_CONFIG } from './config/module.config';
import { useRoutingTableConfig } from './hooks/useRoutingTableConfig';

export default function RoutingsPage() {
  const crud = useCrudList(ROUTINGS_CONFIG, routingApi);
  const { columns } = useRoutingTableConfig();

  const createModalProps = useMemo(
    () => (crud.company ? { company: crud.company } : {}),
    [crud.company]
  );

  return (
    <CrudListPage
      config={ROUTINGS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={RoutingModal}
      createModalProps={createModalProps}
    />
  );
}
