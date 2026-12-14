'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { VENDOR_ADJUSTMENT_CONFIG } from './config/module.config';
import { vendorAdjustmentApi } from './utils/vendorAdjustmentApi';
import { useVendorAdjustmentTableConfig } from './hooks/useVendorAdjustmentTableConfig';
import AdjustmentModal from './modals/AdjustmentModal';

export default function VendorAdjustmentPage() {
  const crud = useCrudList(VENDOR_ADJUSTMENT_CONFIG, vendorAdjustmentApi);
  const { columns } = useVendorAdjustmentTableConfig();

  return (
    <CrudListPage
      config={VENDOR_ADJUSTMENT_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={AdjustmentModal}
      createModalProps={{
        companies: crud.companies,
      }}
      EditModal={AdjustmentModal}
      editModalProps={{
        companies: crud.companies,
      }}
    />
  );
}
