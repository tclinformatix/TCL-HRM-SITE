'use client';

import { CrudDetailsPage } from '@/core';
import { RESIGNATION_POLICY_CONFIG } from '../config/module.config';
import { resignationPolicyApi } from '../utils/resignationPolicyApi';
import { RESIGNATION_POLICY_DETAIL_CONFIG } from '../config/detail.config';
import { resignationPolicyFormConfig } from '../config/form.config';
import EditResignationPolicyModal from '../modals/EditResignationPolicyModal';

/**
 * Resignation Policy Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - DetailsStateGuard with declarative RBAC permissions and loading/error states
 * - DetailsHeader with decoupled, auto-partitioned primary and dropdown actions
 * - Declarative DetailsGrid rendering config-driven sections schema
 * - Fully managed EditModal lifecycle (open state, submission spinner, toast, refetch)
 * - ModuleActionModals for Delete confirmation, Record history, and Model history
 */
export default function ResignationPolicyDetailsPage() {
  return (
    <CrudDetailsPage
      config={RESIGNATION_POLICY_CONFIG}
      api={resignationPolicyApi}
      detailConfig={RESIGNATION_POLICY_DETAIL_CONFIG}
      formConfig={resignationPolicyFormConfig}
      EditModal={EditResignationPolicyModal}
    />
  );
}
