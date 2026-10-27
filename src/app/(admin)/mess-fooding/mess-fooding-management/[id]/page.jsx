'use client';

import { CrudDetailsPage } from '@/core';
import { MESS_FOODING_MANAGEMENT_CONFIG } from '../config/module.config';
import { messFoodingManagementDetailConfig } from '../config/detail.config';
import { messFoodingHeaderFormConfig } from '../config/form.config';
import { messFoodingManagementApi } from '../utils/messFoodingManagementApi';

/**
 * Mess Fooding Management Details Page
 *
 * Implemented with universal CrudDetailsPage (Archetype A):
 * - Declarative DetailsPageHeader with full workflow actions (Submit, Finalize, Export PDF, Delete, History)
 * - Declarative KPI summary cards (Credited, Debited, Collected, Status)
 * - Contextual details sections
 * - Declarative multi-tab engine mounting CollectionRecordsTab and DisbursementsTab
 */
export default function MessFoodingManagementDetailsPage() {
  return (
    <CrudDetailsPage
      config={MESS_FOODING_MANAGEMENT_CONFIG}
      detailConfig={messFoodingManagementDetailConfig}
      formConfig={messFoodingHeaderFormConfig}
      api={messFoodingManagementApi}
    />
  );
}
