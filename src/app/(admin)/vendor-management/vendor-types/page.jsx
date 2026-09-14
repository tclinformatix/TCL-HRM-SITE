'use client'

import { Suspense } from 'react'
import { Col, Row } from 'react-bootstrap'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import VendorTypeManagement from './components/VendorTypeManagement'
import { usePageSetup } from '../vendors/utils/usePageSetup'

const VendorTypesPage = () => {
  const { uiPermissions, permissionsLoading, can } = usePageSetup('vendor-type')

  return (
    <ModuleStateGuard
      canView={can.view}
      initLoading={permissionsLoading}
      title="Vendor Types"
      subName="Vendor Management"
    >
      <PageTitle title="Vendor Types" subName="Vendor Management" />
      <Row>
        <Col xl={12}>
          <Suspense fallback={<LoadingComponent subName="Vendor Management" title="Vendor Types" message="Loading details…" />}>
            <VendorTypeManagement uiPermissions={uiPermissions} />
          </Suspense>
        </Col>
      </Row>
    </ModuleStateGuard>
  )
}

export default VendorTypesPage

