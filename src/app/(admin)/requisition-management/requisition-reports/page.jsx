'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { REQUISITION_REPORTS_CONFIG } from './config/module.config';
import { requisitionReportApi } from './utils/requisitionReportApi';

export default function RequisitionReportsPage() {
  return (
    <ReportHubPage config={REQUISITION_REPORTS_CONFIG} reportApi={requisitionReportApi} />
  );
}
