'use client';

import { FEATURE_KEYS, ModuleGuard } from '@/core';
import AiInsightsHubView from '../_features/ai-insights/AiInsightsHubView';

export default function ProjectAiInsightsHubPage() {
  return (
    <ModuleGuard feature={FEATURE_KEYS.PF_AI} action="view">
      <AiInsightsHubView />
    </ModuleGuard>
  );
}
