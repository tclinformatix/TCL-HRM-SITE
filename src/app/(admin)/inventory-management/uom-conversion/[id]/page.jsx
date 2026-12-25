'use client';

import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import { uomConversionApi } from '../utils/uomConversionApi';
import { UOM_CONVERSION_CONFIG } from '../config/module.config';
import { UOM_CONVERSION_DETAIL_CONFIG } from '../config/detail.config';
import CreateUomConversionModal from '../modals/CreateUomConversionModal';

export default function UomConversionDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company');
    return {
      ...UOM_CONVERSION_DETAIL_CONFIG,
      fallbackUrl: company
        ? `/inventory-management/uom-conversion?company=${encodeURIComponent(company)}`
        : '/inventory-management/uom-conversion',
    };
  }, [searchParams]);

  return (
    <CrudDetailsPage
      config={UOM_CONVERSION_CONFIG}
      detailConfig={detailConfig}
      api={uomConversionApi}
      recordId={id}
      EditModal={CreateUomConversionModal}
    />
  );
}
