'use client'

import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import ReceiptDetail from '../components/ReceiptDetail'

const FEATURE_NAME = 'receipt-management'

const ReceiptDetailPage = () => {
  const { receiptId } = useParams()
  const searchParams = useSearchParams()
  const company = searchParams.get('company') || ''
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'allocate', 'submit', 'approve', 'reject', 'post', 'cancel', 'reverse', 'audit-view',
  ])

  const handleBack = useCallback(() => {
    router.push(`/accounting/receipt-management${company ? `?company=${company}` : ''}`)
  }, [router, company])

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Receipt Details" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <PageTitle title="Receipt Details" />
      <Row>
        <Col xl={12}>
          <ReceiptDetail
            receiptId={receiptId}
            can={can}
            showAlert={showToast}
            onBack={handleBack}
          />
        </Col>
      </Row>
    </PageAccessGuard>
  )
}

export default ReceiptDetailPage
