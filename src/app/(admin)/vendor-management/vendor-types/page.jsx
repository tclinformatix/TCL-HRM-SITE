'use client'

import { Suspense } from 'react'
import { Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import VendorTypeManagement from './components/VendorTypeManagement'
import { usePageSetup } from '../vendors/utils/usePageSetup'

const FEATURE_NAME = 'vendor-type'

const VendorTypesPage = () => {
  const { uiPermissions, permissionsLoading } = usePageSetup(FEATURE_NAME)
  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      {permissionsLoading ? (
        <LoadingComponent subName="Vendor Management" title="Vendor Types" message="Loading details…" />
      ) : (
        <>
          <PageTitle title="Vendor Types" subName="Vendor Management" />
          <Row>
            <Col xl={12}>
              <Suspense fallback={<LoadingComponent subName="Vendor Management" title="Vendor Types" message="Loading details…" />}>
                <VendorTypeManagement uiPermissions={uiPermissions} />
              </Suspense>
            </Col>
          </Row>
        </>
      )}
    </PageAccessGuard>
  )
}

export default VendorTypesPage
