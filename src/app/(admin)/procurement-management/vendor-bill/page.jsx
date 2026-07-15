'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import VendorBillManagement from './components/VendorBillManagement'
import { usePageSetup } from './utils/usePageSetup'

const VendorBillPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Procurement" title="Vendor Bills" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="vendor-bill" requiredAction="view">
      <PageTitle title="Vendor Bills" />
      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Procurement" title="Vendor Bills" message="Loading…" />}>
                <VendorBillManagement uiPermissions={uiPermissions} showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </PageAccessGuard>
  )
}

export default VendorBillPage
