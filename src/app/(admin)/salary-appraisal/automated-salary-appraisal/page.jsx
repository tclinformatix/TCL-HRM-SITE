'use client';

import { useCrudList, CrudListPage } from '@/core';
import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from './config/module.config';
import { automatedSalaryAppraisalApi } from './utils/automatedSalaryAppraisalApi';
import { useAutomatedSalaryAppraisalTableConfig } from './hooks/useAutomatedSalaryAppraisalTableConfig';

/**
 * Automated Salary Appraisal List Page
 *
 * Implemented with universal CrudListPage:
 * - Fully declarative RBAC permission guard & TanStack Query lifecycle
 * - Built-in export engine (PDF & Excel) auto-wired from module.config.js headerActions
 * - Decoupled action toolbar in PageTitle via CrudHeaderActions
 * - Dedicated collapsible CrudFilterPanel (isolated from action buttons)
 * - SmartTableSection with listActions from module.config.js
 */
export default function AutomatedSalaryAppraisalPage() {
  const crud = useCrudList(
    AUTOMATED_SALARY_APPRAISAL_CONFIG,
    automatedSalaryAppraisalApi
  );

  const { columns } = useAutomatedSalaryAppraisalTableConfig();

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
    />
  );
}
