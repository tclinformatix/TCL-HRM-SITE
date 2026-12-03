'use client';

import DashboardAnalyticsPage from '../_shared/DashboardAnalyticsPage';
import { SALES_ANALYTICS_CONFIG } from './config/module.config';

export default function SalesAnalyticsPage() {
  return <DashboardAnalyticsPage config={SALES_ANALYTICS_CONFIG} />;
}
