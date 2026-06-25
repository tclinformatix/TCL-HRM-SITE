'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import AccessDeniedView from '@/components/AccessDeniedView'
import LoadingComponent from '@/components/LoadingComponent'
import StockAdjustmentManagement from './components/StockAdjustmentManagement'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'

const StockAdjustmentPage = () => {
  const featuresConfig = useMemo(() => ({
    'stock-adjustment': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'reverse'],
    'physical-count': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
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
      adjustment: {
        ...getPermissions('stock-adjustment'),
        canSubmit: hasPermission('stock-adjustment', 'submit'),
        canReverse: hasPermission('stock-adjustment', 'reverse'),
      },
      physicalCount: {
        ...getPermissions('physical-count'),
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
