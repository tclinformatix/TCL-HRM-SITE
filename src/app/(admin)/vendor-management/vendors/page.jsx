'use client'

import { Suspense } from 'react'
import { Col, Row } from 'react-bootstrap'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import VendorManagement from './components/VendorManagement'
import { usePageSetup } from './utils/usePageSetup'

const VendorsPage = () => {
  const { uiPermissions, permissionsLoading, can } = usePageSetup('supplier')

  return (
    <ModuleStateGuard
      canView={can.view}
      initLoading={permissionsLoading}
      title="Vendors"
      subName="Vendor Management"
    >
      <PageTitle title="Vendors" subName="Vendor Management" />
      <Row>
        <Col xl={12}>
          <Suspense fallback={<LoadingComponent subName="Vendor Management" title="Vendors" message="Loading details…" />}>
            <VendorManagement uiPermissions={uiPermissions} />
          </Suspense>
        </Col>
      </Row>
    </ModuleStateGuard>
  )
}

export default VendorsPage

