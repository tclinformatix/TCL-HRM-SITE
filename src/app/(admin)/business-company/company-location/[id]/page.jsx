'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';
import { COMPANY_LOCATION_CONFIG } from '../config/module.config';
import { COMPANY_LOCATION_DETAIL_CONFIG } from '../config/detail.config';
import { companyLocationApi } from '../utils/companyLocationApi';
import EditCompanyLocationModal from '../modals/EditCompanyLocationModal';

/**
 * Company Location Details Page
 * Powered by @/core CrudDetailsPage & COMPANY_LOCATION_DETAIL_CONFIG.
 */
export default function CompanyLocationDetailsPage() {
  return (
    <CrudDetailsPage
      config={COMPANY_LOCATION_CONFIG}
      detailConfig={COMPANY_LOCATION_DETAIL_CONFIG}
      api={companyLocationApi}
      EditModal={EditCompanyLocationModal}
    />
  );
}
