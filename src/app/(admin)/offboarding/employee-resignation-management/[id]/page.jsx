'use client';

import { CrudDetailsPage } from '@/core';
import { RESIGNATION_CONFIG } from '../config/module.config';
import { RESIGNATION_DETAIL_CONFIG } from '../config/detail.config';
import { resignationFormConfig } from '../config/form.config';
import { resignationApi } from '../utils/resignationApi';
import EditResignationModal from '../modals/EditResignationModal';

/**
 * Employee Resignation Management Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Config-driven title, subtitle, status, sections, and actions from detail.config.js
 * - Built-in edit modal and automated workflow actions (edit, submit, cancel, history)
 * - Signatory workflow tracking auto-rendered via DetailsHeader
 */
export default function ResignationDetailsPage() {
  return (
    <CrudDetailsPage
      config={RESIGNATION_CONFIG}
      detailConfig={RESIGNATION_DETAIL_CONFIG}
      formConfig={resignationFormConfig}
      api={resignationApi}
      EditModal={EditResignationModal}
    />
  );
}
