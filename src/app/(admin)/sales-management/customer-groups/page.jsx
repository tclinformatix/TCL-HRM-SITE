'use client';

import { Suspense } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { CUSTOMER_GROUPS_CONFIG } from './config/module.config';
import { CUSTOMER_GROUP_FORM_CONFIG } from './config/form.config';
import { CUSTOMER_GROUP_DETAIL_CONFIG } from './config/detail.config';
import { customerGroupsCrudApi } from '../customers/utils/customerApi';
import { useCustomerGroupTableConfig } from './hooks/useCustomerGroupTableConfig';

function CustomerGroupsContent() {
  const crud = useCrudList(CUSTOMER_GROUPS_CONFIG, customerGroupsCrudApi);
  const { columns } = useCustomerGroupTableConfig();

  return (
    <CrudListPage
      config={CUSTOMER_GROUPS_CONFIG}
      crud={crud}
      columns={columns}
      isNavigation={false}
      formConfig={CUSTOMER_GROUP_FORM_CONFIG}
      detailConfig={CUSTOMER_GROUP_DETAIL_CONFIG}
      createLabel="Create Group"
      titleIcon="solar:users-group-rounded-broken"
      tableTitle="Customer Groups"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Customer Groups.',
      }}
    />
  );
}

export default function CustomerGroupsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Sales Management"
          title="Customer Groups"
          message="Loading customer groups…"
        />
      }
    >
      <CustomerGroupsContent />
    </Suspense>
  );
}
