'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { CUSTOMER_GROUPS_CONFIG } from './config/module.config';
import { customerGroupsCrudApi } from '../customers/utils/customerApi';
import { useCustomerGroupTableConfig } from './hooks/useCustomerGroupTableConfig';
import CustomerGroupModal from './modals/CustomerGroupModal';

export default function CustomerGroupsPage() {
  const crud = useCrudList(CUSTOMER_GROUPS_CONFIG, customerGroupsCrudApi);
  const { columns } = useCustomerGroupTableConfig();

  return (
    <CrudListPage
      config={CUSTOMER_GROUPS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CustomerGroupModal}
      createModalProps={{
        companyId: crud.company,
      }}
      EditModal={CustomerGroupModal}
      editModalProps={{
        companyId: crud.company,
      }}
    />
  );
}
