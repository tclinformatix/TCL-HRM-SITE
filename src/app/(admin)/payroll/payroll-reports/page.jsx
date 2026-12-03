'use client';

import ReportHub from '@/components/reports/ReportHub';
import { PAYROLL_REPORTS_CONFIG } from './config/module.config';
import { payrollReportApi } from './utils/payrollReportApi';

/**
 * Payroll Reports hub (Archetype C: Report Hub).
 */
export default function PayrollReportsPage() {
  return (
    <ReportHub
      reportApi={payrollReportApi}
      featureName={PAYROLL_REPORTS_CONFIG.featureKey}
      title={PAYROLL_REPORTS_CONFIG.title}
      subName={PAYROLL_REPORTS_CONFIG.subName}
      companyNameKey={PAYROLL_REPORTS_CONFIG.companyNameKey}
      catalogueBlurb={PAYROLL_REPORTS_CONFIG.catalogueBlurb}
    />
  );
}
