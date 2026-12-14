'use client';

import { CrudWorkbenchPage, FEATURE_KEYS, defineModuleConfig } from '@/core';
import RiskInsightsView from '../../_features/ai-insights/risk/RiskInsightsView';

const RISK_AI_INSIGHTS_CONFIG = defineModuleConfig(FEATURE_KEYS.PF_AI, {
  title: 'Risk AI Insights',
  subName: 'Planning & Forecasting',
  isHrm: false,
});

export default function RiskAiInsightsPage() {
  return (
    <CrudWorkbenchPage config={RISK_AI_INSIGHTS_CONFIG} header={null}>
      <RiskInsightsView />
    </CrudWorkbenchPage>
  );
}
