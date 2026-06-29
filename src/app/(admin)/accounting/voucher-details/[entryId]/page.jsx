'use client'

import { useParams, useSearchParams } from 'next/navigation'
import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import BackButton from '@/components/ui/BackButton'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import { useMemo } from 'react'
import JournalDetailsTab from './component/JournalDetailsTab'

const JournalDetailsPage = () => {
  const { entryId } = useParams()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('comp') || null
  const router = useRouter()

  const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
    'voucher-management',
    ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'override', 'export', 'submit', 'resubmit', 'bulk_upload']
  )

  const uiPermissions = useMemo(() => ({
    canView: hasPermission('view'),
    canCreate: hasPermission('create'),
    canUpdate: hasPermission('update'),
    canDelete: hasPermission('delete'),
    canAuditView: hasPermission('audit-view'),
    canAuditViewModel: hasPermission('audit-view-model'),
    canApprove: hasPermission('approve'),
    canReject: hasPermission('reject'),
    canOverride: hasPermission('override'),
    canExport: hasPermission('export'),
    canSubmit: hasPermission('submit'),
    canResubmit: hasPermission('resubmit'),
    canBulkUpload: hasPermission('bulk_upload'),
    isSuperUser,
  }), [hasPermission, isSuperUser])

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
        <BackButton onClick={handleBack} />
        <LoadingComponent subName="Accounting" title="Voucher Details" message="Invalid entry..." />
      </>
    )
  }

  return (
    <PageAccessGuard featureName="voucher-management" requiredAction="view">
      <>
        <PageTitle title="Voucher Details" />

        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="p-0">
                <JournalDetailsTab
                  uiPermissions={uiPermissions}
                  entryId={entryId}
                  compId={companyId}
                  //actionId={actionId}
                  onBack={handleBack}
                  showAlert={showAlert}
                />
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default JournalDetailsPage
