'use client';

import DashboardAnalyticsPage from '../_shared/DashboardAnalyticsPage';
import { PRODUCTION_ANALYTICS_CONFIG } from './config/module.config';

export default function ProductionAnalyticsPage() {
  return <DashboardAnalyticsPage config={PRODUCTION_ANALYTICS_CONFIG} />;
}
