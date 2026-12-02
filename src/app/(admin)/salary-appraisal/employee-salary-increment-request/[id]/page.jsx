'use client';

import { CrudDetailsPage } from '@/core';
import { EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG } from '../config/module.config';
import { EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG } from '../config/detail.config';
import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import AssignmentComparisonCard from '@/components/salary-appraisal/AssignmentComparisonCard';
import EditSalaryIncrementRequestModal from '../modals/EditSalaryIncrementRequestModal';

/**
 * My Salary Increment Request Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - Fully declarative RBAC permission guard & TanStack Query lifecycle
 * - Config-driven title, subtitle, status, sections, and actions from detail.config.js
 * - Side-by-side assignment comparison card in afterSections slot
 * - Built-in edit modal and automated workflow actions (submit, cancel, history)
 * - Signatory workflow tracking auto-rendered via DetailsHeader
 */
export default function EmployeeSalaryIncrementRequestDetailsPage() {
  return (
    <CrudDetailsPage
      config={EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG}
      detailConfig={EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG}
      api={employeeSalaryIncrementRequestApi}
      EditModal={EditSalaryIncrementRequestModal}
      afterSections={({ record }) => (
        <AssignmentComparisonCard
          details={record}
          colProps={{ xl: 12 }}
          title="Assignment Comparison"
          attributeLabel="Parameter"
          icon="solar:transfer-horizontal-bold"
          guideAnchor="employee-salary-increment-request/detail.comparison"
        />
      )}
    />
  );
}
