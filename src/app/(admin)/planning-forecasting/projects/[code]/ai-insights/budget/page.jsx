'use client';

import { CrudWorkbenchPage, FEATURE_KEYS, defineModuleConfig } from '@/core';
import BudgetInsightsView from '../../_features/ai-insights/budget/BudgetInsightsView';

const BUDGET_AI_INSIGHTS_CONFIG = defineModuleConfig(FEATURE_KEYS.PF_AI, {
  title: 'Budget AI Insights',
  subName: 'Planning & Forecasting',
  isHrm: false,
});

export default function BudgetAiInsightsPage() {
  return (
    <CrudWorkbenchPage config={BUDGET_AI_INSIGHTS_CONFIG} header={null}>
      <BudgetInsightsView />
    </CrudWorkbenchPage>
  );
}
