'use client'

import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import PaymentDetail from '../components/PaymentDetail'

const FEATURE_NAME = 'payment-management'

const PaymentDetailPage = () => {
  const { paymentId } = useParams()
  const searchParams = useSearchParams()
  const company = searchParams.get('company') || ''
  const router = useRouter()

  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'submit', 'approve', 'reject', 'release', 'post', 'cancel', 'reverse', 'audit-view',
  ])

  const handleBack = useCallback(() => {
    router.push(`/accounting/payment-management${company ? `?company=${company}` : ''}`)
  }, [router, company])

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Payment Details" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <PageTitle title="Payment Details" />
      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <PaymentDetail
                paymentId={paymentId}
                can={can}
                showAlert={showToast}
                onBack={handleBack}
              />
            </CardBody>
          </Card>
        </Col>
      </Row>
    </PageAccessGuard>
  )
}

export default PaymentDetailPage
