'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import LoadingComponent from '@/components/ui/LoadingComponent';

export default function PhysicalCountPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const company = searchParams.get('company') || searchParams.get('company_id') || '';
    router.replace(
      `/inventory-management/stock-adjustment?tab=physical-count${
        company ? `&company=${encodeURIComponent(company)}` : ''
      }`
    );
  }, [router, searchParams]);

  return (
    <LoadingComponent subName="Inventory" title="Physical Count" message="Redirecting…" />
  );
}
