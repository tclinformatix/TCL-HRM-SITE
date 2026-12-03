'use client';

import DashboardAnalyticsPage from '../_shared/DashboardAnalyticsPage';
import { INVENTORY_ANALYTICS_CONFIG } from './config/module.config';

export default function InventoryAnalyticsPage() {
  return <DashboardAnalyticsPage config={INVENTORY_ANALYTICS_CONFIG} />;
}
