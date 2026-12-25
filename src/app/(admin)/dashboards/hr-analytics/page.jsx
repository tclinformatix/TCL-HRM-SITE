'use client';

import DashboardAnalyticsPage from '../_shared/DashboardAnalyticsPage';
import { HR_ANALYTICS_CONFIG } from './config/module.config';

export default function HRAnalyticsPage() {
  return <DashboardAnalyticsPage config={HR_ANALYTICS_CONFIG} />;
}
