'use client'

import { useParams, useSearchParams } from 'next/navigation'
import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import BackButton from '@/components/ui/BackButton'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import { useMemo } from 'react'
import JournalDetailsTab from './component/JournalDetailsTab'

const JournalDetailsPage = () => {
  const { entryId } = useParams()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('comp') || null
  const router = useRouter()

  const { loading: permissionsLoading, can } = useModulePermissions(
    'voucher-management',
    [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'approve',
      'reject',
      'override',
      'export',
      'excel_export',
      'submit',
      'resubmit',
      'bulk_upload',
    ]
  )

  const resolvedCan = useMemo(() => ({
    ...can,
    reverse: can.override,
    bulkUpload: can.bulk_upload,
  }), [can])

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type)
  }, [])

  const handleBack = useCallback(() => {
    const from = searchParams.get('from')
    const issueId = searchParams.get('issueId')
    const company = searchParams.get('company') || ''
    if ((from === 'material-issue' || issueId) && issueId) {
      router.push(`/inventory-management/material-issue/${issueId}?company=${company}`)
    } else {
      router.replace(`/accounting/voucher-management`)
    }
  }, [router, searchParams])

  // Guard: if permissions are loading
  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Voucher Details" message="Checking permissions..." />
  }

  // Guard: if somehow params are missing
  if (!entryId) {
    return (
      <>
        <BackButton />
        <LoadingComponent subName="Accounting" title="Voucher Details" message="Invalid entry..." />
      </>
    )
  }

  return (
    <PageAccessGuard featureName="voucher-management" requiredAction="view">
      <>
        <PageTitle title="Voucher Details" />
        <JournalDetailsTab
          can={resolvedCan}
          entryId={entryId}
          compId={companyId}
          onBack={handleBack}
          showAlert={showAlert}
        />
      </>
    </PageAccessGuard>
  )
}

export default JournalDetailsPage
