'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import PaymentManagement from './components/PaymentManagement'
import { usePageSetup } from './utils/usePageSetup'

const PaymentManagementPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Payments (AP)" message="Checking permissions..." />
  }

  return (
    // Permission gating disabled for development — re-enable for production:
    // <PageAccessGuard featureName="payment-management" requiredAction="view">
    <>
      <PageTitle subName="Accounting" title="Payments (AP)" />

      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Accounting" title="Payments (AP)" message="Loading…" />}>
                <PaymentManagement uiPermissions={uiPermissions} showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
    // </PageAccessGuard>
  )
}

export default PaymentManagementPage
