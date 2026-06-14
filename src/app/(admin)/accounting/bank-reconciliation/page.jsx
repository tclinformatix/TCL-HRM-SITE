'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import ReconciliationManagement from './components/ReconciliationManagement'
import { usePageSetup } from './utils/usePageSetup'

const BankReconciliationPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Bank Reconciliation" message="Checking permissions..." />
  }

  return (
    <>
      <PageTitle subName="Accounting" title="Bank Reconciliation" />
      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Accounting" title="Bank Reconciliation" message="Loading…" />}>
                <ReconciliationManagement uiPermissions={uiPermissions} showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default BankReconciliationPage
