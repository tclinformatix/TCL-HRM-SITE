'use client';

import { CrudDetailsPage } from '@/core';
import { TERMINATION_POLICY_CONFIG } from '../config/module.config';
import { terminationPolicyApi } from '../utils/terminationPolicyApi';
import { TERMINATION_POLICY_DETAIL_CONFIG } from '../config/detail.config';
import { terminationPolicyFormConfig } from '../config/form.config';
import EditTerminationPolicyModal from '../modals/EditTerminationPolicyModal';

/**
 * Termination Policy Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - DetailsStateGuard with declarative RBAC permissions and loading/error states
 * - DetailsHeader with decoupled, auto-partitioned primary and dropdown actions
 * - Declarative DetailsGrid rendering config-driven sections schema
 * - Fully managed EditModal lifecycle (open state, submission spinner, toast, refetch)
 * - ModuleActionModals for Delete confirmation, Record history, and Model history
 */
export default function TerminationPolicyDetailsPage() {
  return (
    <CrudDetailsPage
      config={TERMINATION_POLICY_CONFIG}
      api={terminationPolicyApi}
      detailConfig={TERMINATION_POLICY_DETAIL_CONFIG}
      formConfig={terminationPolicyFormConfig}
      EditModal={EditTerminationPolicyModal}
    />
  );
}

