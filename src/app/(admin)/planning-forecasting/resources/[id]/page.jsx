'use client'

import { useMemo } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { CrudDetailsPage } from '@/core'
import { resourceApi } from '../utils/resourceApi'
import { RESOURCE_DETAIL_MODULE_CONFIG } from './config/module.config'
import { RESOURCE_DETAIL_CONFIG } from './config/detail.config'
import { buildResourceEditFormConfig } from './config/form.config'
import ResourceTabsSection from './components/ResourceTabsSection'

export default function ResourceDetailPage() {
  const { id } = useParams()
  const searchParams = useSearchParams()
  const urlCompany = searchParams.get('company_id') || ''

  const detailConfig = useMemo(
    () => ({
      ...RESOURCE_DETAIL_CONFIG,
      fallbackUrl: urlCompany
        ? `/planning-forecasting/resources?company_id=${encodeURIComponent(urlCompany)}`
        : '/planning-forecasting/resources',
    }),
    [urlCompany]
  )

  const formConfig = useMemo(
    () => buildResourceEditFormConfig({ companyId: urlCompany }),
    [urlCompany]
  )

  return (
    <CrudDetailsPage
      config={RESOURCE_DETAIL_MODULE_CONFIG}
      detailConfig={detailConfig}
      api={resourceApi}
      recordId={id}
      formConfig={formConfig}
      afterSections={({ record, can, reload }) => (
        <ResourceTabsSection resource={record} can={can} reload={reload} />
      )}
    />
  )
}
