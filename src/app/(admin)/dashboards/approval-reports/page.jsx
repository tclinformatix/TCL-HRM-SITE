'use client';

import ReportHub from '@/components/reports/ReportHub';
import { APPROVAL_REPORTS_CONFIG } from './config/module.config';
import { approvalReportApi } from './utils/approvalReportApi';

/**
 * Approval Reports hub (Archetype C: Report Hub).
 *
 * The Approval Center panel answers "what is waiting on me". This answers the management
 * question beside it: who the organisation is waiting on.
 */
export default function ApprovalReportsPage() {
  return (
    <ReportHub
      reportApi={approvalReportApi}
      featureName={APPROVAL_REPORTS_CONFIG.featureKey}
      title={APPROVAL_REPORTS_CONFIG.title}
      subName={APPROVAL_REPORTS_CONFIG.subName}
      companyNameKey={APPROVAL_REPORTS_CONFIG.companyNameKey}
      catalogueBlurb={APPROVAL_REPORTS_CONFIG.catalogueBlurb}
    />
  );
}
