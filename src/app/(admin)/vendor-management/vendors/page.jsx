'use client'

import { Suspense } from 'react'
import { Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import VendorManagement from './components/VendorManagement'
import { usePageSetup } from './utils/usePageSetup'

const FEATURE_NAME = 'supplier'

const VendorsPage = () => {
  const { uiPermissions, permissionsLoading } = usePageSetup(FEATURE_NAME)

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      {permissionsLoading ? (
        <LoadingComponent subName="Vendor Management" title="Vendors" message="Loading details…" />
      ) : (
        <>
          <PageTitle title="Vendors" subName="Vendor Management" />
          <Row>
            <Col xl={12}>
              <Suspense fallback={<LoadingComponent subName="Vendor Management" title="Vendors" message="Loading details…" />}>
                <VendorManagement uiPermissions={uiPermissions} />
              </Suspense>
            </Col>
          </Row>
        </>
      )}
    </PageAccessGuard>
  )
}

export default VendorsPage
