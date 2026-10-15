'use client';

import { useCrudList, CrudListPage } from '@/core';
import { HR_SALARY_APPRAISAL_CONFIG } from './config/module.config';
import { hrSalaryAppraisalApi } from './utils/hrSalaryAppraisalApi';
import { useHrSalaryAppraisalTableConfig } from './hooks/useHrSalaryAppraisalTableConfig';
import CreateSalaryAppraisalModal from './modals/CreateSalaryAppraisalModal';

/**
 * Employee Salary Appraisal Management List Page
 *
 * Implemented with universal CrudListPage:
 * - Fully declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create, Export, & Model History
 * - Dedicated collapsible CrudFilterPanel
 * - SmartTableSection with listActions from module.config.js
 */
export default function HrSalaryAppraisalPage() {
  const crud = useCrudList(
    HR_SALARY_APPRAISAL_CONFIG,
    hrSalaryAppraisalApi
  );

  const { columns } = useHrSalaryAppraisalTableConfig();

  return (
    <CrudListPage
      config={HR_SALARY_APPRAISAL_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={(modalProps) => (
        <CreateSalaryAppraisalModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={crud.company}
        />
      )}
      emptyText="No salary appraisal records found."
    />
  );
}

