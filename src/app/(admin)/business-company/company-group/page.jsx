'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useCrudList, CrudListPage } from '@/core';

import { COMPANY_GROUP_CONFIG } from './config/module.config';
import { companyGroupApi } from './utils/companyGroupApi';
import { useCompanyGroupTableConfig } from './hooks/useCompanyGroupTableConfig';
import CreateCompanyGroupModal from './modals/CreateCompanyGroupModal';

/**
 * Company Groups List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - SmartTableSection with row navigation to details page
 * - Integrated CreateModal
 */
export default function CompanyGroupManagementPage() {
  const router = useRouter();
  const crud = useCrudList(COMPANY_GROUP_CONFIG, companyGroupApi, {
    recordLabel: (row) => row?.name || 'Company Group',
  });

  const { columns, actions } = useCompanyGroupTableConfig();

  return (
    <CrudListPage
      config={COMPANY_GROUP_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      titleIcon="solar:buildings-3-broken"
      emptyText="No company groups found."
      guideId="company-group.list"
      tableProps={{ guideId: 'company-group.list' }}
      beforeTable={<span guideId="company-group.filters" className="d-none" />}
      CreateModal={(modalProps) => (
        <CreateCompanyGroupModal
          {...modalProps}
          onSuccess={(data) => {
            crud.refetch();
            if (data?.id) {
              router.push(`/business-company/company-group/${data.id}`);
            }
          }}
        />
      )}
    />
  );
}