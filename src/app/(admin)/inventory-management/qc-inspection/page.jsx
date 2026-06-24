'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import AccessDeniedView from '@/components/AccessDeniedView'
import LoadingComponent from '@/components/LoadingComponent'
import QcInspectionManagement from './components/QcInspectionManagement'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'

const QcInspectionPage = () => {
  const featuresConfig = useMemo(() => ({
    'qc-inspection': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit'],
    'debit-note': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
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
      qc: {
        ...getPermissions('qc-inspection'),
        canSubmit: hasPermission('qc-inspection', 'submit'),
      },
      debitNote: {
        ...getPermissions('debit-note'),
        // Since debit-note is a mock dummy tab right now, we default view access to true
        // so that the tab is visible and usable in development.
        canView: true,
      },
    }
  }, [hasPermission, isSuperUser])

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type)
  }, [])

  if (permissionsLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Quality Control Inspection"
        message="Checking permissions..."
      />
    )
  }

  const hasAnyView = uiPermissions.qc.canView || uiPermissions.debitNote.canView

  if (!hasAnyView) {
    return <AccessDeniedView featureName="Quality Control Inspection" card />
  }

  return (
    <>
      <PageTitle title="Quality Control Inspection" />

      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Inventory Management" title="Quality Control Inspection" message="Loading…" />}>
                <QcInspectionManagement uiPermissions={uiPermissions} showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default QcInspectionPage
