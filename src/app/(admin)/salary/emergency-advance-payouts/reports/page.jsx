'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { advanceReportApi } from '../../salary-advance-reports/utils/advanceReportApi';
import { EMERGENCY_PAYOUT_REPORTS_CONFIG } from './config/module.config';

/**
 * Emergency Advance & Early Payouts reports. The register lives in the salary advance report
 * catalogue; this page shows only it, behind the emergency module's own permission, so people
 * who work emergency records can report on them without the whole advance report hub.
 */
export default function EmergencyPayoutReportsPage() {
  return (
    <ReportHubPage
      config={EMERGENCY_PAYOUT_REPORTS_CONFIG}
      reportApi={advanceReportApi}
      exportAction="view"
    />
  );
}
