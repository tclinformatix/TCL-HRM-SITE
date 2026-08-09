'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import LoadingComponent from '@/components/ui/LoadingComponent'
import QcInspectionManagement from './components/QcInspectionManagement'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const QcInspectionPage = () => {
  const { loading: qcLoading, can: qcCan } = useModulePermissions('qc-inspection', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit',
    'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json', 'bulk-submit', 'export'
  ])
  const { loading: debitNoteLoading, can: debitNoteCan } = useModulePermissions('debit-note', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  const permissionsLoading = qcLoading || debitNoteLoading

  const uiPermissions = useMemo(() => {
    return {
      qc: {
        canView: qcCan.view,
        canCreate: qcCan.create,
        canUpdate: qcCan.update,
        canDelete: qcCan.delete,
        canAuditView: qcCan.auditView,
        canAuditViewModel: qcCan.auditViewModel,
        canSubmit: qcCan.submit,
        canBulkUploadExcel: qcCan.bulkUploadExcel,
        canBulkUploadCsv: qcCan.bulkUploadCsv,
        canBulkUploadJson: qcCan.bulkUploadJson,
        canBulkSubmit: qcCan.bulkSubmit,
        canExport: qcCan.export,
      },
      debitNote: {
        canView: debitNoteCan.view,
        canCreate: debitNoteCan.create,
        canUpdate: debitNoteCan.update,
        canDelete: debitNoteCan.delete,
        canAuditView: debitNoteCan.auditView,
        canAuditViewModel: debitNoteCan.auditViewModel,
      },
    }
  }, [qcCan, debitNoteCan])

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
