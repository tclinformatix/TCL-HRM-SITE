'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { PRICE_LISTS_CONFIG } from './config/module.config';
import { priceListApi } from './utils/priceListApi';
import { usePriceListTableConfig } from './hooks/usePriceListTableConfig';
import PriceListModal from './modals/PriceListModal';

export default function PriceListsPage() {
  const crud = useCrudList(PRICE_LISTS_CONFIG, priceListApi);
  const { columns } = usePriceListTableConfig();

  return (
    <CrudListPage
      config={PRICE_LISTS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={PriceListModal}
      createModalProps={{
        companies: crud.companies,
      }}
      EditModal={PriceListModal}
      editModalProps={{
        companies: crud.companies,
      }}
    />
  );
}
