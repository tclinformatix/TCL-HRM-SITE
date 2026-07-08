'use client'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import RiskInsightsView from '../../_features/ai-insights/risk/RiskInsightsView'

export default function RiskAiInsightsPage() {
  return (
    <PageAccessGuard featureName="project-ai-insights" requiredAction="view">
      <RiskInsightsView />
    </PageAccessGuard>
  )
}
