'use client';

import { Suspense } from 'react';
import { PageTitle } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import StockAdjustmentManagement from './components/StockAdjustmentManagement';

export default function StockAdjustmentPage() {
  return (
    <>
      <PageTitle title="Stock Adjustment & Count" />
      <Suspense
        fallback={
          <LoadingComponent
            subName="Inventory Management"
            title="Stock Adjustment & Count"
            message="Loading stock adjustments…"
          />
        }
      >
        <StockAdjustmentManagement />
      </Suspense>
    </>
  );
}
