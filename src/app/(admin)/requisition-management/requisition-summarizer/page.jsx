'use client'

import { useEffect, useMemo, useCallback } from 'react'
import { Card } from 'react-bootstrap'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'

import TopSheetTab from './components/TopSheetTab'
import SummarizerFilterBar from './components/SummarizerFilterBar'
import SummarizerAnalyticsSection from './components/analytics/SummarizerAnalyticsSection'
import useSummarizerFilters, { DAILY_SITE_REQUISITIONS_PATH, summarizerHref } from './hooks/useSummarizerFilters'

const TOP_SHEET_ACTIONS = ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export', 'excel_export']
const DAILY_SITE_ACTIONS = ['view']

const TopSheetPage = () => {
  const filters = useSummarizerFilters()
  const { companyId, date } = filters

  const { loading: permLoading, hasPermission, isSuperUser } = usePagePermissions('top-sheet', TOP_SHEET_ACTIONS)
  const { loading: dsPermLoading, hasPermission: hasDsPermission } = usePagePermissions('daily-site-requisitions', DAILY_SITE_ACTIONS)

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

  if (permLoading || dsPermLoading) {
    return <LoadingComponent />
  }

  const dailySiteLink = hasDsPermission('view') ? (
    <AppButton
      as={Link}
      href={summarizerHref(DAILY_SITE_REQUISITIONS_PATH, { companyId, date })}
      variant="soft-secondary"
      size="sm"
      icon="solar:buildings-bold-duotone"
    >
      Daily Site Requisitions
    </AppButton>
  ) : null

  return (
    <PageAccessGuard featureName="requisition-summarizer" requiredAction="view">
      <div className="container-fluid px-0 requisition-summarizer-page">
        <PageTitle title="Requisition Summarizer" />
        <SummarizerFilterBar filters={filters} aside={dailySiteLink} />

        {permissions.canView ? (
          <>
            <SummarizerAnalyticsSection companyId={companyId} date={date} />
            <TopSheetTab
              companyId={companyId}
              date={date}
              permissions={permissions}
              showAlert={showAlert}
              dailySiteHref={dailySiteLink ? summarizerHref(DAILY_SITE_REQUISITIONS_PATH, { companyId, date }) : null}
            />
          </>
        ) : (
          <Card className="rs-card">
            <Card.Body>
              <div className="rs-state-box">
                <div className="rs-state-icon-container">
                  <IconifyIcon icon="solar:lock-keyhole-minimalistic-bold-duotone" className="fs-36" />
                </div>
                <h5 className="rs-state-title">Top Sheet access required</h5>
                <p className="rs-state-desc">
                  You can open the summarizer, but you don&apos;t have view access to the Top Sheet. Ask an administrator to grant it.
                </p>
              </div>
            </Card.Body>
          </Card>
        )}
      </div>
    </PageAccessGuard>
  )
}

const RequisitionSummarizerPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const legacyDailySiteTab = searchParams.get('tab') === 'daily-site-requisitions'

  // Daily Site Requisitions used to be a tab here; old links and bookmarks go to its own page.
  // The page itself isn't mounted meanwhile, so its own URL updates can't race the redirect.
  useEffect(() => {
    if (!legacyDailySiteTab) return
    const params = new URLSearchParams(searchParams.toString())
    params.delete('tab')
    router.replace(`${DAILY_SITE_REQUISITIONS_PATH}?${params.toString()}`)
  }, [legacyDailySiteTab, searchParams, router])

  return legacyDailySiteTab ? <LoadingComponent /> : <TopSheetPage />
}

export default RequisitionSummarizerPage
