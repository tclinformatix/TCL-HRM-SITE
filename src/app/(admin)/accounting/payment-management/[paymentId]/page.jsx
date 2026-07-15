'use client'

import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PaymentDetail from '../components/PaymentDetail'
import { usePageSetup } from '../utils/usePageSetup'

const PaymentDetailPage = () => {
  const { paymentId } = useParams()
  const searchParams = useSearchParams()
  const company = searchParams.get('company') || ''
  const router = useRouter()
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  const handleBack = useCallback(() => {
    router.push(`/accounting/payment-management${company ? `?company=${company}` : ''}`)
  }, [router, company])

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Payment Details" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="payment-management" requiredAction="view">
      <PageTitle title="Payment Details" />
      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <PaymentDetail
                paymentId={paymentId}
                uiPermissions={uiPermissions}
                showAlert={showAlert}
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
