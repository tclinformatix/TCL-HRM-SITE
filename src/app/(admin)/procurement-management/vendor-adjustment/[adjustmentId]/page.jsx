'use client'

import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import AdjustmentDetail from '../components/AdjustmentDetail'

const FEATURE_NAME = 'vendor-adjustment'

const VendorAdjustmentDetailPage = () => {
  const { adjustmentId } = useParams()
  const searchParams = useSearchParams()
  const company = searchParams.get('company') || searchParams.get('company_id') || ''
  const router = useRouter()
  const { loading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'submit', 'approve', 'reject', 'cancel', 'post', 'reverse', 'audit-view',
  ])

  const handleBack = useCallback(() => {
    router.push(`/procurement-management/vendor-adjustment${company ? `?company=${company}` : ''}`)
  }, [router, company])

  if (loading) return <LoadingComponent subName="Procurement" title="Vendor Adjustment" message="Checking permissions..." />

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <PageTitle title="Vendor Adjustment" />
      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <AdjustmentDetail adjustmentId={adjustmentId} companyId={company} can={can}
                showAlert={showToast} onBack={handleBack} />
            </CardBody>
          </Card>
        </Col>
      </Row>
    </PageAccessGuard>
  )
}

export default VendorAdjustmentDetailPage
