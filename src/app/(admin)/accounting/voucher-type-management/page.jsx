'use client';

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { BackButton, CrudListPage, useCrudList, useModal } from '@/core';
import { voucherTypeApi } from './utils/voucherTypeApi';
import { VOUCHER_TYPE_MANAGEMENT_CONFIG } from './config/module.config';
import { useVoucherTypeTableConfig } from './hooks/useVoucherTypeTableConfig';
import JournalModal from './modals/JournalModal';

export default function VoucherTypeManagementPage() {
  const router = useRouter();
  const crud = useCrudList(VOUCHER_TYPE_MANAGEMENT_CONFIG, voucherTypeApi);

  const viewModal = useModal();
  const [viewRecord, setViewRecord] = useState(null);

  const { data: staticUtils } = useQuery({
    queryKey: ['voucher-type-static-utils'],
    staleTime: 5 * 60 * 1000,
    queryFn: () => voucherTypeApi.getUtils({ static: 'true' }),
  });

  const navigateToVouchers = useCallback(
    (record) => {
      if (!record?.id) return;
      const comp = crud.company || record.company;
      router.push(
        `/accounting/voucher-management?company=${comp}&journal_id=${record.id}`
      );
    },
    [crud.company, router]
  );

  const handleViewRecord = useCallback(
    (record) => {
      setViewRecord(record);
      viewModal.show();
    },
    [viewModal]
  );

  const { columns } = useVoucherTypeTableConfig({
    onTypeClick: navigateToVouchers,
  });

  const modalSharedProps = {
    defaultCompany: crud.company,
    utilsData: staticUtils,
  };

  return (
    <CrudListPage
      config={VOUCHER_TYPE_MANAGEMENT_CONFIG}
      crud={crud}
      columns={columns}
      isNavigation={false}
      onRowClick={navigateToVouchers}
      onView={handleViewRecord}
      CreateModal={JournalModal}
      createModalProps={{ mode: 'create', ...modalSharedProps }}
      EditModal={JournalModal}
      editModalProps={{ mode: 'edit', ...modalSharedProps }}
      preActions={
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
    >
      <JournalModal
        show={viewModal.open}
        onHide={() => {
          viewModal.hide();
          setViewRecord(null);
        }}
        mode="view"
        record={viewRecord}
        {...modalSharedProps}
      />
    </CrudListPage>
  );
}
