'use client'

import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import VendorBillDetail from '../components/VendorBillDetail'
import { usePageSetup } from '../utils/usePageSetup'

const VendorBillDetailPage = () => {
  const { billId } = useParams()
  const searchParams = useSearchParams()
  const company = searchParams.get('company_id') || searchParams.get('company') || ''
  const router = useRouter()
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  const handleBack = useCallback(() => {
    router.push(`/procurement-management/vendor-bill${company ? `?company_id=${company}` : ''}`)
  }, [router, company])

  if (permissionsLoading) {
    return <LoadingComponent subName="Procurement" title="Vendor Bill Details" message="Checking permissions..." />
  }

  return (
    <>
      <PageTitle title="Vendor Bill Details" />
      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <VendorBillDetail
                billId={billId}
                uiPermissions={uiPermissions}
                showAlert={showAlert}
                onBack={handleBack}
              />
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default VendorBillDetailPage
