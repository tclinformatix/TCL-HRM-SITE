'use client'

import { useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

export default function MessFoodingDetailsRedirect() {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const query = searchParams.toString()
    router.replace(`/mess-fooding/mess-fooding-config${query ? `?${query}` : ''}`)
  }, [router, searchParams])

  return null
}
