'use client';

import { useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { CUSTOMERS_CONFIG } from './config/module.config';
import { customerBulkApi, customersCrudApi } from './utils/customerApi';
import { useCustomerTableConfig } from './hooks/useCustomerTableConfig';
import CustomerModal from './modals/CustomerModal';

export default function CustomersPage() {
  const crud = useCrudList(CUSTOMERS_CONFIG, customersCrudApi);
  const { columns } = useCustomerTableConfig();

  const modalProps = useMemo(
    () => (crud.company ? { company: crud.company } : {}),
    [crud.company]
  );

  const bulkUpload = useMemo(
    () => ({
      api: customerBulkApi,
      title: 'Bulk Upload Customers',
      historyTitle: 'Customer Bulk Upload History',
    }),
    []
  );

  return (
    <CrudListPage
      config={CUSTOMERS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CustomerModal}
      createModalProps={modalProps}
      EditModal={CustomerModal}
      editModalProps={modalProps}
      bulkUpload={bulkUpload}
    />
  );
}
