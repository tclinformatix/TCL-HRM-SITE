'use client';

import DashboardAnalyticsPage from '../_shared/DashboardAnalyticsPage';
import { REQUISITION_ANALYTICS_CONFIG } from './config/module.config';

export default function RequisitionAnalyticsPage() {
  return <DashboardAnalyticsPage config={REQUISITION_ANALYTICS_CONFIG} />;
}
