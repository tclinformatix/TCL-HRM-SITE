'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import LoadingComponent from '@/components/ui/LoadingComponent';

function PhysicalCountRedirect() {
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

export default function PhysicalCountPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent subName="Inventory" title="Physical Count" message="Redirecting…" />
      }
    >
      <PhysicalCountRedirect />
    </Suspense>
  );
}
