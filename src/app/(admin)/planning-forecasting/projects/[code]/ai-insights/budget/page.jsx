'use client';

import { FEATURE_KEYS, ModuleGuard } from '@/core';
import BudgetInsightsView from '../../_features/ai-insights/budget/BudgetInsightsView';

export default function BudgetAiInsightsPage() {
  return (
    <ModuleGuard feature={FEATURE_KEYS.PF_AI} action="view">
      <BudgetInsightsView />
    </ModuleGuard>
  );
}
