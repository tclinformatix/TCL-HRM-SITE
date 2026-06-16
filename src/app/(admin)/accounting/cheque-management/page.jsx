'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import PageTitle from '@/components/PageTitle'
import AccessDeniedView from '@/components/AccessDeniedView'
import LoadingComponent from '@/components/LoadingComponent'
import ChequeManagement from './components/ChequeManagement'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const ChequeManagementPage = () => {
  const featuresConfig = useMemo(() => ({
    'cheque-management': ['view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model'],
    'pdc-register': ['view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model'],
    'cheque-book': ['view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model'],
    'deposit-slip': ['view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model'],
    'print-templates': ['view', 'create', 'update', 'delete', 'export'],
  }), [])

  const { loading: permissionsLoading, hasPermission, isSuperUser } = useBulkPagePermissions(featuresConfig)

  const uiPermissions = useMemo(() => {
    const getPermissions = (feature) => ({
      canView: hasPermission(feature, 'view'),
      canCreate: hasPermission(feature, 'create'),
      canUpdate: hasPermission(feature, 'update'),
      canDelete: hasPermission(feature, 'delete'),
      canExport: hasPermission(feature, 'export'),
      canAuditView: hasPermission(feature, 'audit-view'),
      canAuditViewModel: hasPermission(feature, 'audit-view-model'),
      isSuperUser,
    })

    return {
      register: getPermissions('cheque-management'),
      pdc: getPermissions('pdc-register'),
      books: getPermissions('cheque-book'),
      slips: getPermissions('deposit-slip'),
      templates: getPermissions('print-templates'),
    }
  }, [hasPermission, isSuperUser])

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type === 'danger' ? 'danger' : type === 'warning' ? 'warning' : 'success')
  }, [])

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Cheque Management" message="Checking permissions..." />
  }

  const hasAnyView =
    uiPermissions.register.canView ||
    uiPermissions.pdc.canView ||
    uiPermissions.books.canView ||
    uiPermissions.slips.canView ||
    uiPermissions.templates.canView

  if (!hasAnyView) {
    return <AccessDeniedView featureName="Cheque Management" card />
  }

  return (
    <>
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
    </>
  )
}

export default ChequeManagementPage
