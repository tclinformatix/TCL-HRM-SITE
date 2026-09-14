'use client'

import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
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
    <ModuleStateGuard
      canView={uiPermissions.canView}
      initLoading={permissionsLoading}
      title="Vendor Bill Details"
      subName="Procurement Management"
    >
      <PageTitle title="Vendor Bill Details" />
      <VendorBillDetail
        billId={billId}
        uiPermissions={uiPermissions}
        permissionsLoading={permissionsLoading}
        showAlert={showAlert}
        onBack={handleBack}
      />
    </ModuleStateGuard>
  )
}

export default VendorBillDetailPage
