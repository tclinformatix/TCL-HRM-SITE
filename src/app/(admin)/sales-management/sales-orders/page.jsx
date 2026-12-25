'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { salesOrderCrudApi } from '../_shared/salesO2cApi';
import { SALES_ORDERS_CONFIG } from './config/module.config';
import { useSalesOrderTableConfig } from './hooks/useSalesOrderTableConfig';
import SalesOrderFormModal from './modals/SalesOrderFormModal';

export default function SalesOrdersPage() {
  const crud = useCrudList(SALES_ORDERS_CONFIG, salesOrderCrudApi);
  const { columns } = useSalesOrderTableConfig();

  return (
    <CrudListPage
      config={SALES_ORDERS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={SalesOrderFormModal}
      createModalProps={{
        companies: crud.companies,
      }}
    />
  );
}
