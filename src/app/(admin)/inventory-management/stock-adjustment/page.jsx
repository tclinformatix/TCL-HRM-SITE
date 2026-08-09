'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import LoadingComponent from '@/components/ui/LoadingComponent'
import StockAdjustmentManagement from './components/StockAdjustmentManagement'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const StockAdjustmentPage = () => {
  const { loading: adjustmentLoading, can: adjustmentCan } = useModulePermissions('stock-adjustment', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'reverse', 'export'
  ])
  const { loading: physicalCountLoading, can: physicalCountCan } = useModulePermissions('physical-count', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  const permissionsLoading = adjustmentLoading || physicalCountLoading

  const uiPermissions = useMemo(() => {
    return {
      adjustment: {
        canView: adjustmentCan.view,
        canCreate: adjustmentCan.create,
        canUpdate: adjustmentCan.update,
        canDelete: adjustmentCan.delete,
        canAuditView: adjustmentCan.auditView,
        canAuditViewModel: adjustmentCan.auditViewModel,
        canSubmit: adjustmentCan.submit,
        canReverse: adjustmentCan.reverse,
        canExport: adjustmentCan.export,
      },
      physicalCount: {
        canView: physicalCountCan.view,
        canCreate: physicalCountCan.create,
        canUpdate: physicalCountCan.update,
        canDelete: physicalCountCan.delete,
        canAuditView: physicalCountCan.auditView,
        canAuditViewModel: physicalCountCan.auditViewModel,
      },
    }
  }, [adjustmentCan, physicalCountCan])

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type)
  }, [])

  if (permissionsLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Stock Adjustment & Count"
        message="Checking permissions..."
      />
    )
  }

  const hasAnyView = uiPermissions.adjustment.canView || uiPermissions.physicalCount.canView

  if (!hasAnyView) {
    return <AccessDeniedView featureName="Stock Adjustment" card />
  }

  return (
    <>
      <PageTitle title="Stock Adjustment & Count" />

      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Inventory Management" title="Stock Adjustment & Count" message="Loading…" />}>
                <StockAdjustmentManagement uiPermissions={uiPermissions} showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default StockAdjustmentPage
