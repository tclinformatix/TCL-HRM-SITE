'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { LOAN_REPORTS_CONFIG } from './config/module.config';
import { loanReportApi } from './utils/loanReportApi';

/**
 * Loan Reports Hub Container (Archetype C).
 *
 * The catalogue, every filter panel and every preview are rendered from the backend registry
 * at `service_payroll/reports/catalogue/registry.py`, and the on-screen numbers come from the
 * same `build()` the PDF and Excel exports use — so a preview can never disagree with the
 * document a manager prints from it.
 */
export default function LoanReportsPage() {
  return <ReportHubPage config={LOAN_REPORTS_CONFIG} reportApi={loanReportApi} />;
}
