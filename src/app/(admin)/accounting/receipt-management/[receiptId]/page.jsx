'use client'

import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ReceiptDetail from '../components/ReceiptDetail'
import { usePageSetup } from '../utils/usePageSetup'

const ReceiptDetailPage = () => {
  const { receiptId } = useParams()
  const searchParams = useSearchParams()
  const company = searchParams.get('company') || ''
  const router = useRouter()
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  const handleBack = useCallback(() => {
    router.push(`/accounting/receipt-management${company ? `?company=${company}` : ''}`)
  }, [router, company])

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Receipt Details" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="receipt-management" requiredAction="view">
      <PageTitle title="Receipt Details" />
      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <ReceiptDetail
                receiptId={receiptId}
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

export default ReceiptDetailPage
