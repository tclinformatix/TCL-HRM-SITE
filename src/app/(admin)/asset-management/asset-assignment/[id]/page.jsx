'use client';

import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import { assetAssignmentApi } from '../utils/assetAssignmentApi';
import { ASSET_ASSIGNMENT_CONFIG } from '../config/module.config';
import { ASSET_ASSIGNMENT_DETAIL_CONFIG } from '../config/detail.config';
import { ASSET_ASSIGNMENT_FORM_CONFIG } from '../config/form.config';

export default function AssetAssignmentDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ASSET_ASSIGNMENT_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/asset-assignment?${qs}`
        : '/asset-management/asset-assignment',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      { key: 'edit', visibleWhen: (r) => Boolean(r?.can_edit) },
      {
        key: 'delete',
        label: 'Remove',
        icon: 'solar:minus-circle-broken',
        visibleWhen: (r) => Boolean(r?.can_remove_assignment),
      },
      { key: 'history' },
    ],
    []
  );

  return (
    <CrudDetailsPage
      config={ASSET_ASSIGNMENT_CONFIG}
      detailConfig={detailConfig}
      api={assetAssignmentApi}
      recordId={id}
      actions={actions}
      formConfig={ASSET_ASSIGNMENT_FORM_CONFIG}
    />
  );
}
