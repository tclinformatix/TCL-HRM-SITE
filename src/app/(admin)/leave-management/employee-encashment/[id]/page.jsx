'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';
import { HR_ENCASHMENT_CONFIG } from '../config/module.config';
import { hrEncashmentDetailConfig } from '../config/detail.config';
import { hrEncashmentApi } from '../utils/hrEncashmentApi';
import EditHREncashmentModal from '../modals/EditHREncashmentModal';

/**
 * Employee Encashment Request Details Page Container (Archetype A).
 * Declarative details view driven by universal CrudDetailsPage:
 * - Auto-wired summary stats and grid sections
 * - Auto-wired workflow actions (submit, cancel, edit, audit history)
 * - Automatic permission checks and error handling
 */
export default function HREncashmentDetailsPage() {
  return (
    <CrudDetailsPage
      config={HR_ENCASHMENT_CONFIG}
      detailConfig={hrEncashmentDetailConfig}
      api={hrEncashmentApi}
      EditModal={EditHREncashmentModal}
    />
  );
}
