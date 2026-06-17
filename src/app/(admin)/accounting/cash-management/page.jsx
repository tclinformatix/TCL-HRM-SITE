'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import PageAccessGuard from '@/components/PageAccessGuard'
import CashDashboard from './components/CashDashboard'
import { usePageSetup } from './utils/usePageSetup'

const CashManagementPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Cash Management" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="cash-management" requiredAction="view">
      <>
        <PageTitle subName="Accounting" title="Cash Management" />
        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="p-0">
                <Suspense fallback={<LoadingComponent subName="Accounting" title="Cash Management" message="Loading…" />}>
                  <CashDashboard uiPermissions={uiPermissions} showAlert={showAlert} />
                </Suspense>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default CashManagementPage

