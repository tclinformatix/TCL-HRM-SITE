'use client';

import DashboardAnalyticsPage from '../_shared/DashboardAnalyticsPage';
import { ANALYTICS_WORKSPACE_CONFIG } from './config/module.config';

export default function EmployeeWorkspacePage() {
  return <DashboardAnalyticsPage config={ANALYTICS_WORKSPACE_CONFIG} />;
}
