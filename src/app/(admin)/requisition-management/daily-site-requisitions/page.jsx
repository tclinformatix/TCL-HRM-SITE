'use client'

import { useMemo, useCallback } from 'react'
import Link from 'next/link'
import AppButton from '@/components/ui/AppButton'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'

import DailySiteRequisitionsTab from '../requisition-summarizer/components/DailySiteRequisitionsTab'
import SummarizerFilterBar from '../requisition-summarizer/components/SummarizerFilterBar'
import useSummarizerFilters, { SUMMARIZER_PATH, summarizerHref } from '../requisition-summarizer/hooks/useSummarizerFilters'

const DAILY_SITE_ACTIONS = ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export', 'excel_export']
const SUMMARIZER_ACTIONS = ['view']

const DailySiteRequisitionsPage = () => {
  const filters = useSummarizerFilters()
  const { companyId, date } = filters

  const { loading: permLoading, hasPermission, isSuperUser } = usePagePermissions('daily-site-requisitions', DAILY_SITE_ACTIONS)
  const { loading: summarizerPermLoading, hasPermission: hasSummarizerPermission } = usePagePermissions('requisition-summarizer', SUMMARIZER_ACTIONS)

  const permissions = useMemo(
    () => ({
      canView: hasPermission('view'),
      canCreate: hasPermission('create'),
      canUpdate: hasPermission('update'),
      canDelete: hasPermission('delete'),
      canAuditView: hasPermission('audit-view'),
      canAuditViewModel: hasPermission('audit-view-model'),
      canExport: hasPermission('export') || hasPermission('excel_export'),
      isSuperUser,
    }),
    [hasPermission, isSuperUser],
  )

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type)
  }, [])

  if (permLoading || summarizerPermLoading) {
    return <LoadingComponent />
  }

  const summarizerLink = hasSummarizerPermission('view') ? (
    <AppButton
      as={Link}
      href={summarizerHref(SUMMARIZER_PATH, { companyId, date })}
      variant="soft-primary"
      size="sm"
      icon="solar:magic-stick-3-bold-duotone"
    >
      Requisition Summarizer
    </AppButton>
  ) : null

  return (
    <PageAccessGuard featureName="daily-site-requisitions" requiredAction="view">
      <div className="container-fluid px-0 requisition-summarizer-page">
        <PageTitle title="Daily Site Requisitions" />
        <SummarizerFilterBar filters={filters} aside={summarizerLink} />
        <DailySiteRequisitionsTab companyId={companyId} date={date} permissions={permissions} showAlert={showAlert} />
      </div>
    </PageAccessGuard>
  )
}

export default DailySiteRequisitionsPage
