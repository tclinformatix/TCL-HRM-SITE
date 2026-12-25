'use client';

import { CrudDetailsPage } from '@/core';
import { HR_SALARY_APPRAISAL_CONFIG } from '../config/module.config';
import { HR_SALARY_APPRAISAL_DETAIL_CONFIG } from '../config/detail.config';
import { hrSalaryAppraisalApi } from '../utils/hrSalaryAppraisalApi';
import AppraisalTransitionCard from '../components/AppraisalTransitionCard';
import EditSalaryAppraisalModal from '../modals/EditSalaryAppraisalModal';

/**
 * Employee Promotion and Appraisals Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - Fully declarative RBAC permission guard & TanStack Query lifecycle
 * - Config-driven title, subtitle, status, sections, and actions from detail.config.js
 * - Side-by-side transition comparison in afterSections slot
 * - Built-in edit modal and automated workflow actions (edit, delete, history, approve, reject)
 * - Signatory workflow tracking auto-rendered via DetailsHeader
 */
export default function HrSalaryAppraisalDetailsPage() {
  return (
    <CrudDetailsPage
      config={HR_SALARY_APPRAISAL_CONFIG}
      detailConfig={HR_SALARY_APPRAISAL_DETAIL_CONFIG}
      api={hrSalaryAppraisalApi}
      EditModal={EditSalaryAppraisalModal}
      afterSections={({ record }) => (
        <AppraisalTransitionCard
          details={record}
          colProps={{ xl: 12 }}
          guideAnchor="hr-salary-appraisal/detail.transition"
        />
      )}
    />
  );
}
