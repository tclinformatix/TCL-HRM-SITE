'use client';

import { Suspense } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { PAYMENT_TERMS_CONFIG } from './config/module.config';
import { PAYMENT_TERM_FORM_CONFIG } from './config/form.config';
import { PAYMENT_TERM_DETAIL_CONFIG } from './config/detail.config';
import { paymentTermsCrudApi } from '../customers/utils/customerApi';
import { usePaymentTermTableConfig } from './hooks/usePaymentTermTableConfig';

function PaymentTermsContent() {
  const crud = useCrudList(PAYMENT_TERMS_CONFIG, paymentTermsCrudApi);
  const { columns } = usePaymentTermTableConfig();

  return (
    <CrudListPage
      config={PAYMENT_TERMS_CONFIG}
      crud={crud}
      columns={columns}
      isNavigation={false}
      formConfig={PAYMENT_TERM_FORM_CONFIG}
      detailConfig={PAYMENT_TERM_DETAIL_CONFIG}
      createLabel="Create Term"
      titleIcon="solar:calendar-mark-broken"
      tableTitle="Payment Terms"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Payment Terms.',
      }}
    />
  );
}

export default function PaymentTermsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Sales Management"
          title="Payment Terms"
          message="Loading payment terms…"
        />
      }
    >
      <PaymentTermsContent />
    </Suspense>
  );
}
