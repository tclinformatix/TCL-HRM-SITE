'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import VendorManagement from './components/VendorManagement'
import { usePageSetup } from './utils/usePageSetup'

const VendorsPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Vendor Management" title="Vendors" message="Checking permissions..." />
  }

  return (
    <>
      <PageTitle title="Vendors" subName="Vendor Management" />
      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Vendor Management" title="Vendors" message="Loading…" />}>
                <VendorManagement uiPermissions={uiPermissions} showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default VendorsPage
