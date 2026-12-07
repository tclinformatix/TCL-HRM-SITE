'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import InfoAlert from '@/components/ui/InfoAlert';
import { reasonAccountApi } from './utils/reasonAccountApi';
import { ADJUSTMENT_REASON_ACCOUNTS_CONFIG } from './config/module.config';
import { REASON_ACCOUNT_DETAIL_CONFIG } from './config/detail.config';
import { REASON_ACCOUNT_FORM_CONFIG } from './config/form.config';
import { useReasonAccountTableConfig } from './hooks/useReasonAccountTableConfig';

function AdjustmentReasonAccountsContent() {
  const scopedReasonApi = useMemo(
    () => ({
      ...reasonAccountApi,
      update: async (id, payload) => {
        if (!id || (payload?.reason_code && payload?.company_id)) {
          return reasonAccountApi.create(payload);
        }
        return reasonAccountApi.update(id, payload);
      },
    }),
    []
  );

  const crud = useCrudList(ADJUSTMENT_REASON_ACCOUNTS_CONFIG, scopedReasonApi);
  const { columns, actions } = useReasonAccountTableConfig({
    can: crud.can,
    recordActions: crud.recordActions,
  });

  return (
    <CrudListPage
      config={ADJUSTMENT_REASON_ACCOUNTS_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      isNavigation={false}
      formConfig={REASON_ACCOUNT_FORM_CONFIG}
      detailConfig={REASON_ACCOUNT_DETAIL_CONFIG}
      titleIcon="solar:book-bookmark-broken"
      tableTitle="Reason → GL Account"
      beforeTable={
        <InfoAlert className="mb-3">
          <strong>Adjustment Reason Overrides:</strong> Map a reason code to post its gain/loss leg
          to a dedicated GL account. Unmapped reasons fall back to the item category adjustment
          account.
        </InfoAlert>
      }
      tableProps={{
        showSerial: true,
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Configure Reason Accounts.',
      }}
    />
  );
}

export default function AdjustmentReasonAccountsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Adjustment Reason Accounts"
          message="Loading reason mappings…"
        />
      }
    >
      <AdjustmentReasonAccountsContent />
    </Suspense>
  );
}
