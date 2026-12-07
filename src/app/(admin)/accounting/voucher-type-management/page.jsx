'use client';

import { Suspense, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { BackButton, CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { voucherTypeApi } from './utils/voucherTypeApi';
import { VOUCHER_TYPE_MANAGEMENT_CONFIG } from './config/module.config';
import { VOUCHER_TYPE_FORM_CONFIG } from './config/form.config';
import { VOUCHER_TYPE_DETAIL_CONFIG } from './config/detail.config';
import { useVoucherTypeTableConfig } from './hooks/useVoucherTypeTableConfig';

function VoucherTypeManagementContent() {
  const router = useRouter();
  const crud = useCrudList(VOUCHER_TYPE_MANAGEMENT_CONFIG, voucherTypeApi);

  const navigateToVouchers = useCallback(
    (record) => {
      if (!record?.id) return;
      const comp = crud.company || record.company;
      router.push(
        `/accounting/voucher-management?company=${comp}&journal_id=${record.id}&from=voucher-types`
      );
    },
    [crud.company, router]
  );

  const { columns } = useVoucherTypeTableConfig({
    onTypeClick: navigateToVouchers,
  });

  return (
    <CrudListPage
      config={VOUCHER_TYPE_MANAGEMENT_CONFIG}
      crud={crud}
      columns={columns}
      isNavigation={false}
      formConfig={VOUCHER_TYPE_FORM_CONFIG}
      detailConfig={VOUCHER_TYPE_DETAIL_CONFIG}
      onRowClick={navigateToVouchers}
      createLabel="Create Voucher Type"
      titleIcon="solar:notebook-broken"
      tableTitle="Voucher Types"
      leadingActions={
        <BackButton
          onClick={() =>
            router.push(
              `/accounting/accounting-configuration${
                crud.company ? `?company=${crud.company}` : ''
              }`
            )
          }
          text="Back to Accounting Setup"
        />
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Voucher Types.',
      }}
    />
  );
}

export default function VoucherTypeManagementPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Accounting"
          title="Voucher Type Management"
          message="Loading voucher types…"
        />
      }
    >
      <VoucherTypeManagementContent />
    </Suspense>
  );
}
