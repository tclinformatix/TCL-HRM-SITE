'use client';

import { CrudListPage, useCrudList } from '@/core';
import { SUPPLIER_QUOTATION_CONFIG } from './config/module.config';
import { supplierQuotationApi } from './utils/supplierQuotationApi';
import { useSupplierQuotationTableConfig } from './hooks/useSupplierQuotationTableConfig';

export default function SupplierQuotationsPage() {
  const crud = useCrudList(SUPPLIER_QUOTATION_CONFIG, supplierQuotationApi);
  const { columns } = useSupplierQuotationTableConfig();

  return (
    <CrudListPage
      config={SUPPLIER_QUOTATION_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="All Supplier Quotations"
      titleIcon="solar:clipboard-list-broken"
      tableProps={{
        searchPlaceholder: 'Search by Quotation No, Requisition No, Status…',
        emptyText: 'No Supplier Quotations found.',
        selectCompanyText: 'Select a company to load Supplier Quotations.',
      }}
    />
  );
}
