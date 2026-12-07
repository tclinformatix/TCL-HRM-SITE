'use client';

import React, { useCallback, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BackButton,
  CrudListPage,
  IconifyIcon,
  guideAnchor,
  showToast,
  useCrudList,
} from '@/core';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { VOUCHER_MANAGEMENT_CONFIG } from './config/module.config';
import { voucherApi, voucherCrudApi } from './utils/voucherApi';
import JournalEntryModal from './modals/JournalEntryModal';
import { useVoucherTableConfig } from './hooks/useVoucherTableConfig';

export default function JournalManagementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromVoucherTypes = searchParams.get('from') === 'voucher-types';
  const crud = useCrudList(VOUCHER_MANAGEMENT_CONFIG, voucherCrudApi);
  const [exportingId, setExportingId] = useState(null);

  const handleOpenVoucher = useCallback(
    (row) => {
      if (!row?.id) return;
      const comp = crud.company || row.company || '';
      window.open(`/accounting/voucher-details/${row.id}/?comp=${comp}`, '_blank');
    },
    [crud.company]
  );

  const handleExport = useCallback((vou) => {
    if (!vou) return;
    setExportingId(vou.id);
    try {
      openPdfPreview({
        source: voucherApi.pdfPreviewSource,
        id: vou.id,
      });
      showToast('Voucher report opened in a new tab.', 'success');
    } catch (error) {
      showToast(error?.message || 'Failed to export voucher', 'danger');
    } finally {
      setExportingId(null);
    }
  }, []);

  const { columns, actions } = useVoucherTableConfig({
    canExport: Boolean(crud.can?.export),
    exportingId,
    onView: handleOpenVoucher,
    onDelete: (row) => crud.onDelete?.(row),
    onExport: handleExport,
    onHistory: (row) => crud.onRowHistory?.(row),
  });

  const handleCreateVoucher = useCallback(
    async (payload, { createModal }) => {
      try {
        const created = await voucherApi.create(payload);
        showToast('Voucher entry created successfully.', 'success');
        createModal.hide();
        crud.refetch();
        if (created?.id) {
          const targetComp = payload.company || crud.company || '';
          router.replace(`/accounting/voucher-details/${created.id}/?comp=${targetComp}`);
        }
      } catch (err) {
        showToast(err?.message || 'Failed to save voucher entry', 'danger');
      }
    },
    [crud, router]
  );

  const hintBanner = (
    <div
      className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-center"
      {...guideAnchor('voucher-management.hint')}
    >
      <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-16 flex-shrink-0" />
      <span>
        Click on a voucher entry to view its lines &amp; details. Use the filters to narrow down entries by company, voucher, date, or status. You can also search by document number or voucher name.
      </span>
    </div>
  );

  return (
    <CrudListPage
      config={VOUCHER_MANAGEMENT_CONFIG}
      crud={crud}
      leadingActions={
        fromVoucherTypes ? (
          <BackButton
            onClick={() =>
              router.push(
                `/accounting/voucher-type-management${crud.company ? `?company=${crud.company}` : ''}`
              )
            }
            text="Back to Voucher Types"
          />
        ) : null
      }
      columns={columns}
      actions={actions}
      tableTitle="All Vouchers"
      titleIcon="solar:clipboard-list-broken"
      isNavigation={false}
      onRowClick={handleOpenVoucher}
      onView={handleOpenVoucher}
      CreateModal={JournalEntryModal}
      createModalProps={{
        mode: 'create',
        defaultCompany: crud.company,
        companies: crud.companies,
        companiesLoading: crud.companyLoading,
      }}
      onCreateSubmit={handleCreateVoucher}
      beforeTable={hintBanner}
      tableProps={{
        searchPlaceholder: 'Search by Doc No, Voucher Name…',
        emptyText: 'No Voucher Entries Found.',
        selectCompanyText: 'Select A Company To Load Voucher Entries.',
      }}
    />
  );
}
