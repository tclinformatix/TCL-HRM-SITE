'use client';

import { CrudDetailsPage } from '@/core';
import { TERMINATION_CONFIG } from '../config/module.config';
import { terminationApi } from '../utils/terminationApi';
import { TERMINATION_DETAIL_CONFIG } from '../config/detail.config';
import EditTerminationModal from '../modals/EditTerminationModal';

/**
 * Employee Termination Management Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - DetailsStateGuard with declarative RBAC permissions and loading/error states
 * - DetailsHeader with decoupled, auto-partitioned primary and dropdown actions
 * - Declarative DetailsGrid rendering config-driven sections schema
 * - Fully managed EditModal lifecycle (open state, submission spinner, toast, refetch)
 * - ModuleActionModals for Record history and Model history
 */
export default function TerminationDetailsPage() {
  return (
    <CrudDetailsPage
      config={TERMINATION_CONFIG}
      api={terminationApi}
      detailConfig={TERMINATION_DETAIL_CONFIG}
      EditModal={EditTerminationModal}
    />
  );
}
