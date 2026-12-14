'use client';

import React, { useCallback } from 'react';
import { Alert } from 'react-bootstrap';
import { CrudDetailsPage } from '@/core';
import { VENDOR_ADJUSTMENT_CONFIG } from '../config/module.config';
import { VENDOR_ADJUSTMENT_DETAIL_CONFIG } from '../config/detail.config';
import { vendorAdjustmentApi } from '../utils/vendorAdjustmentApi';
import AdjustmentModal from '../modals/AdjustmentModal';
import { VendorAdjustmentLinesAndHistory } from '../components/detailRenderers';

export default function VendorAdjustmentDetailPage() {
  const detailTitle = useCallback(
    (rec) =>
      rec?.is_system_suggested
        ? `${rec?.adjustment_no || 'Vendor Adjustment'} (Suggested by system)`
        : rec?.adjustment_no || 'Vendor Adjustment',
    []
  );

  const detailSubtitle = useCallback(
    (rec) =>
      rec?.supplier_name
        ? `Supplier: ${rec.supplier_name} · Procurement Management`
        : 'Procurement Management',
    []
  );

  return (
    <CrudDetailsPage
      config={VENDOR_ADJUSTMENT_CONFIG}
      api={vendorAdjustmentApi}
      detailsConfig={VENDOR_ADJUSTMENT_DETAIL_CONFIG}
      title={detailTitle}
      subtitle={detailSubtitle}
      EditModal={AdjustmentModal}
      beforeSections={({ record }) =>
        record?.rejection_reason && record?.status === 'DRAFT' ? (
          <Alert variant="warning" className="mb-3">
            Sent back: {record.rejection_reason}
          </Alert>
        ) : null
      }
      afterSections={({ record }) => (
        <VendorAdjustmentLinesAndHistory record={record} />
      )}
    />
  );
}
