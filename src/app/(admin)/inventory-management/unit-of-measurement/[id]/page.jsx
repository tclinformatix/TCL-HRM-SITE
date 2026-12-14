'use client';

import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import { uomApi } from '../utils/uomApi';
import { UOM_CONFIG } from '../config/module.config';
import { UOM_DETAIL_CONFIG } from '../config/detail.config';
import { UOM_FORM_CONFIG } from '../config/form.config';

export default function UomDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company');
    return {
      ...UOM_DETAIL_CONFIG,
      fallbackUrl: company
        ? `/inventory-management/unit-of-measurement?company=${encodeURIComponent(company)}`
        : '/inventory-management/unit-of-measurement',
    };
  }, [searchParams]);

  return (
    <CrudDetailsPage
      config={UOM_CONFIG}
      detailConfig={detailConfig}
      api={uomApi}
      recordId={id}
      formConfig={UOM_FORM_CONFIG}
    />
  );
}
