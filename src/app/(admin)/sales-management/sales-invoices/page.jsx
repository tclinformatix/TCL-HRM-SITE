'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, useCrudList } from '@/core';
import DirectInvoiceModal from '@/components/sales/DirectInvoiceModal';
import NewInvoiceModal from '@/components/sales/NewInvoiceModal';
import { salesInvoiceCrudApi } from '../_shared/salesO2cApi';
import { SALES_INVOICES_CONFIG } from './config/module.config';
import { useSalesInvoiceTableConfig } from './hooks/useSalesInvoiceTableConfig';

function CreateInvoice({ show, onHide, companyId }) {
  const router = useRouter();
  const [direct, setDirect] = useState(false);

  const open = (invoice) => {
    if (!invoice?.id) {
      onHide?.();
      return;
    }
    router.push(
      `/sales-management/sales-invoices/${invoice.id}?company=${companyId}`
    );
  };

  return (
    <>
      <NewInvoiceModal
        show={show && !direct}
        onHide={() => {
          setDirect(false);
          onHide?.();
        }}
        companyId={companyId}
        onCreated={open}
        onDirect={() => setDirect(true)}
        guideId="sales-invoices.create"
      />
      <DirectInvoiceModal
        show={show && direct}
        onHide={() => {
          setDirect(false);
          onHide?.();
        }}
        companyId={companyId}
        onSaved={(res) => {
          setDirect(false);
          const created = res?.data ?? res;
          if (created?.id) open(created);
          else onHide?.();
        }}
      />
    </>
  );
}

export default function SalesInvoicesPage() {
  const crud = useCrudList(SALES_INVOICES_CONFIG, salesInvoiceCrudApi);
  const { columns } = useSalesInvoiceTableConfig();

  return (
    <CrudListPage
      config={SALES_INVOICES_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CreateInvoice}
      createModalProps={{
        companyId: crud.company,
      }}
    />
  );
}
