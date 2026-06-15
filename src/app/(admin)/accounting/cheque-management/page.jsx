'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import ChequeManagement from './components/ChequeManagement'
import { usePageSetup } from './utils/usePageSetup'

const ChequeManagementPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Cheque Management" message="Checking permissions..." />
  }

  return (
    // Permission gating disabled for development — re-enable for production:
    // <PageAccessGuard featureName="cheque-management" requiredAction="view">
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
    // </PageAccessGuard>
  )
}

export default ChequeManagementPage
