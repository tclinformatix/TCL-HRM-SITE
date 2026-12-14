'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { quotationCrudApi } from '../_shared/salesO2cApi';
import { QUOTATIONS_CONFIG } from './config/module.config';
import { useQuotationTableConfig } from './hooks/useQuotationTableConfig';
import QuotationFormModal from './modals/QuotationFormModal';

export default function QuotationsPage() {
  const crud = useCrudList(QUOTATIONS_CONFIG, quotationCrudApi);
  const { columns } = useQuotationTableConfig();

  return (
    <CrudListPage
      config={QUOTATIONS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={QuotationFormModal}
      createModalProps={{
        companies: crud.companies,
      }}
    />
  );
}
