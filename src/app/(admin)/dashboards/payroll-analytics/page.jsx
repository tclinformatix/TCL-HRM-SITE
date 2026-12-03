'use client';

import DashboardAnalyticsPage from '../_shared/DashboardAnalyticsPage';
import { PAYROLL_ANALYTICS_CONFIG } from './config/module.config';

export default function PayrollAnalyticsPage() {
  return <DashboardAnalyticsPage config={PAYROLL_ANALYTICS_CONFIG} />;
}
