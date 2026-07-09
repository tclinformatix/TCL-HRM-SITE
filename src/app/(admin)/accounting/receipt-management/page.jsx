'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import ReceiptManagement from './components/ReceiptManagement'
import { usePageSetup } from './utils/usePageSetup'

const ReceiptManagementPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Receipts (AR)" message="Checking permissions..." />
  }

  return (
    // Permission gating disabled for development — re-enable for production:
    // <PageAccessGuard featureName="receipt-management" requiredAction="view">
    <>
      <PageTitle title="Receipts (AR)" />

      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Accounting" title="Receipts (AR)" message="Loading…" />}>
                <ReceiptManagement uiPermissions={uiPermissions} showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
    // </PageAccessGuard>
  )
}

export default ReceiptManagementPage
