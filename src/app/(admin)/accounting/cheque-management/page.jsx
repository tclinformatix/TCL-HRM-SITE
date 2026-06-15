'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import ChequeManagement from './components/ChequeManagement'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import PageAccessGuard from '@/components/PageAccessGuard'

const ChequeManagementPage = () => {
  const featuresConfig = useMemo(() => ({
    'cheque-management': ['view', 'create', 'update', 'delete', 'export']
  }), [])

  const { loading: permissionsLoading, hasPermission, isSuperUser } = useBulkPagePermissions(featuresConfig)

  const uiPermissions = useMemo(() => ({
    canView: hasPermission('cheque-management', 'view'),
    canCreate: hasPermission('cheque-management', 'create'),
    canUpdate: hasPermission('cheque-management', 'update'),
    canDelete: hasPermission('cheque-management', 'delete'),
    canExport: hasPermission('cheque-management', 'export'),
    isSuperUser,
  }), [hasPermission, isSuperUser])

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type === 'danger' ? 'danger' : type === 'warning' ? 'warning' : 'success')
  }, [])

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Cheque Management" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="cheque-management" requiredAction="view">
      <PageTitle subName="Accounting" title="Cheque Management" />

      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Accounting" title="Cheque Management" message="Loading…" />}>
                <ChequeManagement uiPermissions={uiPermissions} showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </PageAccessGuard>
  )
}

export default ChequeManagementPage
