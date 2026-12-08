'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, useCrudList } from '@/core';
import { salesInvoiceCrudApi } from '../_shared/salesO2cApi';
import { SALES_INVOICES_CONFIG } from './config/module.config';
import { useSalesInvoiceTableConfig } from './hooks/useSalesInvoiceTableConfig';
import DirectInvoiceFormModal from './modals/DirectInvoiceFormModal';
import NewSalesInvoiceModal from './modals/NewSalesInvoiceModal';

function CreateInvoice({ show, onHide, companies }) {
  const router = useRouter();
  const [direct, setDirect] = useState(false);

  const openInvoice = (invoice, resolvedCompany) => {
    if (!invoice?.id) {
      onHide?.();
      return;
    }
    const comp = invoice.company || resolvedCompany || '';
    router.push(
      comp
        ? `/sales-management/sales-invoices/${invoice.id}?company=${comp}`
        : `/sales-management/sales-invoices/${invoice.id}`
    );
  };

  return (
    <>
      <NewSalesInvoiceModal
        show={show && !direct}
        onHide={() => {
          setDirect(false);
          onHide?.();
        }}
        companies={companies}
        onCreated={openInvoice}
        onDirect={() => setDirect(true)}
        guideId="sales-invoices.create"
      />
      <DirectInvoiceFormModal
        show={show && direct}
        onHide={() => {
          setDirect(false);
          onHide?.();
        }}
        companies={companies}
        onSaved={(res) => {
          setDirect(false);
          const created = res?.data ?? res;
          if (created?.id) openInvoice(created);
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
        companies: crud.companies,
      }}
    />
  );
}
