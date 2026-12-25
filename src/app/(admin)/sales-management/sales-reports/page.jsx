'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { SALES_REPORTS_CONFIG } from './config/module.config';
import { salesReportApi } from './utils/salesReportApi';

export default function SalesReportsPage() {
  return <ReportHubPage config={SALES_REPORTS_CONFIG} reportApi={salesReportApi} />;
}
