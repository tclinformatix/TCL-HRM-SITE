'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { PROCUREMENT_REPORTS_CONFIG } from './config/module.config';
import { procurementReportApi } from './utils/procurementReportApi';

export default function ProcurementReportsPage() {
  return (
    <ReportHubPage config={PROCUREMENT_REPORTS_CONFIG} reportApi={procurementReportApi} />
  );
}
