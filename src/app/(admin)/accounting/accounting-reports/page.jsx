'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
// import PageAccessGuard from '@/components/PageAccessGuard' // re-enable for production
import LoadingComponent from '@/components/LoadingComponent'
import AccountMovementTab from './components/AccountMovementTab'
import { usePageSetup } from './utils/usePageSetup'

const AccountingReportsPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Financial Reports" message="Checking permissions..." />
  }

  return (
    // Permission gating disabled for development — re-enable for production:
    // <PageAccessGuard featureName="accounting-reports" requiredAction="view">
    <>
      <PageTitle subName="Accounting" title="Financial Reports" />

      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Accounting" title="Financial Reports" message="Loading…" />}>
                <AccountMovementTab uiPermissions={uiPermissions} showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
    // </PageAccessGuard>
  )
}

export default AccountingReportsPage
