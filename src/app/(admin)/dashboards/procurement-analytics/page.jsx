'use client';

import DashboardAnalyticsPage from '../_shared/DashboardAnalyticsPage';
import { PROCUREMENT_ANALYTICS_CONFIG } from './config/module.config';

export default function ProcurementAnalyticsPage() {
  return <DashboardAnalyticsPage config={PROCUREMENT_ANALYTICS_CONFIG} />;
}
