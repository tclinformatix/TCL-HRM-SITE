'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { Card, CardBody, Col, Row, Button } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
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
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <Card className="w-100">
          <CardBody className="text-center py-5">
            <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="fs-48 text-danger mb-3" />
            <h5 className="text-danger">Access Denied</h5>
            <p className="text-muted mb-3">
              You do not have permission to view any section of <strong>Cheque Management</strong>.
            </p>
            <p className="text-muted fs-13 mb-3">
              Contact your administrator to request access.
            </p>
            <Button
              variant="outline-primary"
              size="sm"
              onClick={() => window.history.back()}
            >
              <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
              Go Back
            </Button>
          </CardBody>
        </Card>
      </div>
    )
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
