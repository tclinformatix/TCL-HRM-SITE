'use client';

import { CrudDetailsPage } from '@/core';
import { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } from '../config/module.config';
import { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG } from '../config/detail.config';
import { salaryIncrementManagementApi } from '../utils/salaryIncrementManagementApi';
import AssignmentComparisonCard from '@/components/salary-appraisal/AssignmentComparisonCard';
import EditSalaryIncrementModal from '../modals/EditSalaryIncrementModal';

/**
 * Employee Salary Increment Management Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - Fully declarative RBAC permission guard & TanStack Query lifecycle
 * - Config-driven title, subtitle, status, sections, and actions from detail.config.js
 * - Side-by-side assignment progression comparison in afterSections slot
 * - Built-in edit modal and automated workflow actions (edit, submit, cancel, history)
 * - Signatory workflow tracking auto-rendered via DetailsHeader
 */
export default function EmployeeSalaryIncrementDetailsPage() {
  return (
    <CrudDetailsPage
      config={EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG}
      detailConfig={EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG}
      api={salaryIncrementManagementApi}
      EditModal={EditSalaryIncrementModal}
      afterSections={({ record }) => (
        <AssignmentComparisonCard
          details={record}
          colProps={{ xl: 12 }}
          guideAnchor="employee-salary-increment-management/detail.comparison"
        />
      )}
    />
  );
}
