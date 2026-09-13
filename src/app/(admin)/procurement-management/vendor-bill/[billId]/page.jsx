'use client'

import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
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

  return (
    <>
      <PageTitle title="Vendor Bill Details" />
      <VendorBillDetail
        billId={billId}
        uiPermissions={uiPermissions}
        permissionsLoading={permissionsLoading}
        showAlert={showAlert}
        onBack={handleBack}
      />
    </>
  )
}

export default VendorBillDetailPage
