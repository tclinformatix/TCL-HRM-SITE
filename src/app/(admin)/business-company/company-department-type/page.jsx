'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';

import { COMPANY_DEPARTMENT_TYPE_CONFIG } from './config/module.config';
import { companyDepartmentTypeApi } from './utils/companyDepartmentTypeApi';
import { useCompanyDepartmentTypeTableConfig } from './hooks/useCompanyDepartmentTypeTableConfig';
import CreateCompanyDepartmentTypeModal from './modals/CreateCompanyDepartmentTypeModal';
import EditCompanyDepartmentTypeModal from './modals/EditCompanyDepartmentTypeModal';

/**
 * Company Department Type Management List Page
 *
 * Powered by @/core useCrudList & CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Company selector synced to URL state
 * - Integrated Create, Edit, Delete, and Audit History modals
 */
export default function CompanyDepartmentTypeManagementPage() {
  const crud = useCrudList(COMPANY_DEPARTMENT_TYPE_CONFIG, companyDepartmentTypeApi);
  const { columns } = useCompanyDepartmentTypeTableConfig();

  return (
    <CrudListPage
      config={COMPANY_DEPARTMENT_TYPE_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="Department Types"
      titleIcon="solar:tag-bold-duotone"
      emptyText="No department types found for this company."
      CreateModal={CreateCompanyDepartmentTypeModal}
      EditModal={EditCompanyDepartmentTypeModal}
      createModalProps={{ defaultCompany: crud.company }}
    />
  );
}
