'use client';

import { FEATURE_KEYS, ModuleGuard } from '@/core';
import RiskInsightsView from '../../_features/ai-insights/risk/RiskInsightsView';

export default function RiskAiInsightsPage() {
  return (
    <ModuleGuard feature={FEATURE_KEYS.PF_AI} action="view">
      <RiskInsightsView />
    </ModuleGuard>
  );
}
