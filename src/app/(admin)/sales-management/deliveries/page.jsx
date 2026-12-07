'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { deliveryCrudApi } from '../_shared/salesO2cApi';
import { DELIVERIES_CONFIG } from './config/module.config';
import { useDeliveryTableConfig } from './hooks/useDeliveryTableConfig';

/** Deliveries are raised from an open sales order ("Create Delivery" on the order). */
export default function DeliveriesPage() {
  const crud = useCrudList(DELIVERIES_CONFIG, deliveryCrudApi);
  const { columns } = useDeliveryTableConfig();

  return (
    <CrudListPage
      config={DELIVERIES_CONFIG}
      crud={crud}
      columns={columns}
    />
  );
}
