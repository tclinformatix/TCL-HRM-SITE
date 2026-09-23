'use client'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import AiInsightsHubView from '../_features/ai-insights/AiInsightsHubView'

export default function ProjectAiInsightsHubPage() {
  return (
    <PageAccessGuard featureName='pf-ai' requiredAction="view">
      <AiInsightsHubView />
    </PageAccessGuard>
  )
}
