'use client'

import { useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import LoadingComponent from '@/components/ui/LoadingComponent'

const PhysicalCountRedirect = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const company = searchParams.get('company') || ''
    router.replace(`/inventory-management/stock-adjustment?tab=physical-count${company ? `&company=${company}` : ''}`)
  }, [router, searchParams])

  return <LoadingComponent subName="Inventory" title="Physical Count" message="Redirecting..." />
}

export default function PhysicalCountPage() {
  return (
    <Suspense fallback={<LoadingComponent subName="Inventory" title="Physical Count" message="Redirecting..." />}>
      <PhysicalCountRedirect />
    </Suspense>
  )
}
