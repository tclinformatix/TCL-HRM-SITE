'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
// import PageAccessGuard from '@/components/PageAccessGuard' // re-enable for production
import LoadingComponent from '@/components/LoadingComponent'
import BankManagement from './components/BankManagement'
import { usePageSetup } from './utils/usePageSetup'

const BankManagementPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Bank Management" message="Checking permissions..." />
  }

  return (
    // Permission gating disabled for development — re-enable for production:
    // <PageAccessGuard featureName="bank-management" requiredAction="view">
    <>
      <PageTitle subName="Accounting" title="Bank Management" />

      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Accounting" title="Bank Management" message="Loading…" />}>
                <BankManagement uiPermissions={uiPermissions} showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
    // </PageAccessGuard>
  )
}

export default BankManagementPage
