'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { LEAVE_REPORTS_CONFIG } from './config/module.config';
import { leaveReportApi } from './utils/leaveReportApi';

/**
 * Leave Reports Hub Container (Archetype C).
 *
 * Balances come from `EmployeeLeaveBalance.get_available_balance()` rather than being
 * recomputed — the rule differs for earned, special and standard leave, and applying the
 * standard one to all three would overstate every earned-leave balance by a full year's
 * entitlement. Liability is valued at the same per-day rate an approved encashment is
 * actually paid at.
 */
export default function LeaveReportsPage() {
  return <ReportHubPage config={LEAVE_REPORTS_CONFIG} reportApi={leaveReportApi} />;
}
