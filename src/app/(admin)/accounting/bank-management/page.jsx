'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import BankManagement from './components/BankManagement'
import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'

const BankManagementPage = () => {
  const { loading: permissionsLoading, hasPermission } = usePagePermissions(
    'bank-management',
    ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
  )

  const uiPermissions = useMemo(() => ({
    canView: hasPermission('view'),
    canCreate: hasPermission('create'),
    canUpdate: hasPermission('update'),
    canDelete: hasPermission('delete'),
    canAuditView: hasPermission('audit-view'),
    canAuditViewModel: hasPermission('audit-view-model'),
  }), [hasPermission])

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type)
  }, [])

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Bank Management" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="bank-management" requiredAction="view">
      <>
        <PageTitle subName="Accounting" title="Bank Management" />

        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="p-0">
                <Suspense fallback={<LoadingComponent subName="Accounting" title="Bank Management" message="Loading…" />}>
                  <BankManagement uiPermissions={uiPermissions} showAlert={showAlert} />
                </Suspense>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default BankManagementPage
