'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import VendorTypeManagement from './VendorTypeManagement'
import { usePageSetup } from '../vendors/utils/usePageSetup'

const VendorTypesPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()
  if (permissionsLoading) {
    return <LoadingComponent subName="Vendor Management" title="Vendor Types" message="Checking permissions..." />
  }
  return (
    <>
      <PageTitle title="Vendor Types" subName="Vendor Management" />
      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Vendor Management" title="Vendor Types" message="Loading…" />}>
                <VendorTypeManagement uiPermissions={uiPermissions} showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default VendorTypesPage
