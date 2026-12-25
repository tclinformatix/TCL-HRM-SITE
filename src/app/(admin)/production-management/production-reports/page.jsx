'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { PRODUCTION_REPORTS_CONFIG } from './config/module.config';
import { productionReportApi } from './utils/productionReportApi';

export default function ProductionReportsPage() {
  return (
    <ReportHubPage config={PRODUCTION_REPORTS_CONFIG} reportApi={productionReportApi} />
  );
}
