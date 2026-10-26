'use client';

import { CrudDetailsPage } from '@/core';
import { MY_RESIGNATION_CONFIG } from '../config/module.config';
import { MY_RESIGNATION_DETAIL_CONFIG } from '../config/detail.config';
import { myResignationFormConfig } from '../config/form.config';
import { myResignationRequestApi } from '../utils/myResignationRequestApi';
import EditMyResignationRequestModal from '../modals/EditMyResignationRequestModal';

/**
 * My Resignation Requests Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Config-driven title, subtitle, status, sections, and actions from detail.config.js
 * - Built-in edit modal and automated workflow actions (edit, submit, cancel, history)
 * - Signatory workflow tracking auto-rendered via DetailsHeader
 */
export default function MyResignationDetailsPage() {
  return (
    <CrudDetailsPage
      config={MY_RESIGNATION_CONFIG}
      detailConfig={MY_RESIGNATION_DETAIL_CONFIG}
      formConfig={myResignationFormConfig}
      api={myResignationRequestApi}
      EditModal={EditMyResignationRequestModal}
    />
  );
}
