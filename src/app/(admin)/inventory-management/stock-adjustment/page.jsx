'use client';

import { PageTitle } from '@/core';
import StockAdjustmentManagement from './components/StockAdjustmentManagement';

export default function StockAdjustmentPage() {
  return (
    <>
      <PageTitle title="Stock Adjustment & Count" />
      <StockAdjustmentManagement />
    </>
  );
}
