'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import ReconciliationManagement from './components/ReconciliationManagement'
import { usePageSetup } from './utils/usePageSetup'

const BankReconciliationPage = () => {
  const { uiPermissions, permissionsLoading } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Bank Reconciliation" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="bank-reconciliation" requiredAction="view">
      <>
        <PageTitle title="Bank Reconciliation" />
        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="p-0">
                <Suspense fallback={<LoadingComponent subName="Accounting" title="Bank Reconciliation" message="Loading…" />}>
                  <ReconciliationManagement uiPermissions={uiPermissions} />
                </Suspense>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default BankReconciliationPage

