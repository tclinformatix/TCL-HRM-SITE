'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { PAYMENT_TERMS_CONFIG } from './config/module.config';
import { paymentTermsCrudApi } from '../customers/utils/customerApi';
import { usePaymentTermTableConfig } from './hooks/usePaymentTermTableConfig';
import PaymentTermModal from './modals/PaymentTermModal';

export default function PaymentTermsPage() {
  const crud = useCrudList(PAYMENT_TERMS_CONFIG, paymentTermsCrudApi);
  const { columns } = usePaymentTermTableConfig();

  return (
    <CrudListPage
      config={PAYMENT_TERMS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={PaymentTermModal}
      createModalProps={{
        companyId: crud.company,
      }}
      EditModal={PaymentTermModal}
      editModalProps={{
        companyId: crud.company,
      }}
    />
  );
}
