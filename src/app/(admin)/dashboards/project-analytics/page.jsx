'use client';

import DashboardAnalyticsPage from '../_shared/DashboardAnalyticsPage';
import { PROJECT_ANALYTICS_CONFIG } from './config/module.config';

export default function ProjectAnalyticsPage() {
  return <DashboardAnalyticsPage config={PROJECT_ANALYTICS_CONFIG} />;
}
