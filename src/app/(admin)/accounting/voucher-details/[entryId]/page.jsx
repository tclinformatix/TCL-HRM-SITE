'use client'

import { useParams, useSearchParams } from 'next/navigation'
import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import { Card, CardBody, Col, Row, Button } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import { useMemo } from 'react'
import JournalDetailsTab from './component/JournalDetailsTab'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const JournalDetailsPage = () => {
  const { entryId } = useParams()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('comp') || null
  const router = useRouter()

  const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
    'voucher-management',
    ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'override', 'export', 'submit', 'resubmit']
  )

  const uiPermissions = useMemo(() => ({
    canView:           hasPermission('view'),
    canCreate:         hasPermission('create'),
    canUpdate:         hasPermission('update'),
    canDelete:         hasPermission('delete'),
    canAuditView:      hasPermission('audit-view'),
    canAuditViewModel: hasPermission('audit-view-model'),
    canApprove:        hasPermission('approve'),
    canReject:         hasPermission('reject'),
    canOverride:       hasPermission('override'),
    canExport:         hasPermission('export'),
    canSubmit:         hasPermission('submit'),
    canResubmit:       hasPermission('resubmit'),
    isSuperUser,
  }), [hasPermission, isSuperUser])

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type)
  }, [])

  const handleBack = useCallback(() => {
    router.replace(`/accounting/voucher-management`)
  }, [router])

  // Guard: if permissions are loading
  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Voucher Details" message="Checking permissions..." />
  }

  // Guard: if somehow params are missing
  if (!entryId) {
    return (
      <>
        <Button variant="outline-secondary" size="sm" onClick={handleBack}>
          <IconifyIcon icon="solar:arrow-left-broken" className="me-1" /> Back
        </Button>
        <LoadingComponent subName="Accounting" title="Voucher Details" message="Invalid entry..." />
      </>
    )
  }

  return (
    <PageAccessGuard featureName="voucher-management" requiredAction="view">
      <>
        <PageTitle subName="Accounting" title="Voucher Details" />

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
