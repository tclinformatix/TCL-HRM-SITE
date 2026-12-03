'use client';

import DashboardAnalyticsPage from '../_shared/DashboardAnalyticsPage';
import { FINANCE_ANALYTICS_CONFIG } from './config/module.config';

export default function FinanceAnalyticsPage() {
  return <DashboardAnalyticsPage config={FINANCE_ANALYTICS_CONFIG} />;
}
