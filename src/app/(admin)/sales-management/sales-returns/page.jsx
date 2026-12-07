'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { salesReturnCrudApi } from '../_shared/salesO2cApi';
import { SALES_RETURNS_CONFIG } from './config/module.config';
import { useSalesReturnTableConfig } from './hooks/useSalesReturnTableConfig';

/** Returns are raised from a delivery or an invoice ("Return Goods"). */
export default function SalesReturnsPage() {
  const crud = useCrudList(SALES_RETURNS_CONFIG, salesReturnCrudApi);
  const { columns } = useSalesReturnTableConfig();

  return (
    <CrudListPage
      config={SALES_RETURNS_CONFIG}
      crud={crud}
      columns={columns}
    />
  );
}
