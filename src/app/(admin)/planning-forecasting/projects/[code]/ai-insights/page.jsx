'use client';

import { CrudWorkbenchPage, FEATURE_KEYS, defineModuleConfig } from '@/core';
import AiInsightsHubView from '../_features/ai-insights/AiInsightsHubView';

const AI_INSIGHTS_HUB_CONFIG = defineModuleConfig(FEATURE_KEYS.PF_AI, {
  title: 'AI Insights Hub',
  subName: 'Planning & Forecasting',
  isHrm: false,
});

export default function ProjectAiInsightsHubPage() {
  return (
    <CrudWorkbenchPage config={AI_INSIGHTS_HUB_CONFIG} header={null}>
      <AiInsightsHubView />
    </CrudWorkbenchPage>
  );
}
