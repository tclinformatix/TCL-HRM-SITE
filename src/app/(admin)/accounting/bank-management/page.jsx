'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import AccessDeniedView from '@/components/AccessDeniedView'
import LoadingComponent from '@/components/LoadingComponent'
import BankManagement from './components/BankManagement'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'

const BankManagementPage = () => {
  const featuresConfig = useMemo(() => ({
    'bank-management': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
    'bank-accounts': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  }), [])

  const { loading: permissionsLoading, hasPermission, isSuperUser } = useBulkPagePermissions(featuresConfig)

  const uiPermissions = useMemo(() => {
    const getPermissions = (feature) => ({
      canView: hasPermission(feature, 'view'),
      canCreate: hasPermission(feature, 'create'),
      canUpdate: hasPermission(feature, 'update'),
      canDelete: hasPermission(feature, 'delete'),
      canAuditView: hasPermission(feature, 'audit-view'),
      canAuditViewModel: hasPermission(feature, 'audit-view-model'),
      isSuperUser,
    })

    return {
      banks: getPermissions('bank-management'),
      accounts: getPermissions('bank-accounts'),
    }
  }, [hasPermission, isSuperUser])

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type)
  }, [])

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Bank Management" message="Checking permissions..." />
  }

  const hasAnyView = uiPermissions.banks.canView || uiPermissions.accounts.canView

  if (!hasAnyView) {
    return <AccessDeniedView featureName="Bank Management" card />
  }

  return (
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
  )
}

export default BankManagementPage
