'use client'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import BudgetInsightsView from '../../_features/ai-insights/budget/BudgetInsightsView'

export default function BudgetAiInsightsPage() {
  return (
    <PageAccessGuard featureName="project-ai-insights" requiredAction="view">
      <BudgetInsightsView />
    </PageAccessGuard>
  )
}
