'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import LoadingComponent from '@/components/ui/LoadingComponent'
import ChequeManagement from './components/ChequeManagement'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ChequeManagementPage = () => {
  const { loading: regLoading, can: canReg } = useModulePermissions('cheque-management', [
    'view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model'
  ])
  const { loading: pdcLoading, can: canPdc } = useModulePermissions('pdc-register', [
    'view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model'
  ])
  const { loading: bookLoading, can: canBook } = useModulePermissions('cheque-book', [
    'view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model'
  ])
  const { loading: slipLoading, can: canSlip } = useModulePermissions('deposit-slip', [
    'view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model'
  ])
  const { loading: tempLoading, can: canTemp } = useModulePermissions('print-templates', [
    'view', 'create', 'update', 'delete', 'export'
  ])

  const permissionsLoading = regLoading || pdcLoading || bookLoading || slipLoading || tempLoading

  const uiPermissions = useMemo(() => {
    // Print/reprint endpoints check cheque-management "create" — on the PDC tab too.
    const canPrint = !!canReg.create
    return {
      register: {
        canView: canReg.view,
        canCreate: canReg.create,
        canUpdate: canReg.update,
        canDelete: canReg.delete,
        canExport: canReg.export,
        canPrint,
        canAuditView: canReg['audit-view'],
        canAuditViewModel: canReg['audit-view-model'],
      },
      pdc: {
        canView: canPdc.view,
        canCreate: canPdc.create,
        canUpdate: canPdc.update,
        canDelete: canPdc.delete,
        canExport: canPdc.export,
        canPrint,
        canAuditView: canPdc['audit-view'],
        canAuditViewModel: canPdc['audit-view-model'],
      },
      books: {
        canView: canBook.view,
        canCreate: canBook.create,
        canUpdate: canBook.update,
        canDelete: canBook.delete,
        canExport: canBook.export,
        canAuditView: canBook['audit-view'],
        canAuditViewModel: canBook['audit-view-model'],
      },
      slips: {
        canView: canSlip.view,
        canCreate: canSlip.create,
        canUpdate: canSlip.update,
        canDelete: canSlip.delete,
        canExport: canSlip.export,
        canAuditView: canSlip['audit-view'],
        canAuditViewModel: canSlip['audit-view-model'],
      },
      templates: {
        canView: canTemp.view,
        canCreate: canTemp.create,
        canUpdate: canTemp.update,
        canDelete: canTemp.delete,
        canExport: canTemp.export,
      },
    }
  }, [canReg, canPdc, canBook, canSlip, canTemp])

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type)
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
      <PageTitle title="Cheque Management" />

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
