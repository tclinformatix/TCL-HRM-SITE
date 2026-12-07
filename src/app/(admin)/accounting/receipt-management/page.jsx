'use client';

import React, { useMemo } from 'react';
import { CrudListPage, IconifyIcon, guideAnchor, useCrudList } from '@/core';
import { RECEIPT_MANAGEMENT_CONFIG } from './config/module.config';
import { receiptCrudApi } from './utils/receiptApi';
import ReceiptModal from './modals/ReceiptModal';
import { useReceiptTableConfig } from './hooks/useReceiptTableConfig';

export default function ReceiptManagementPage() {
  const crud = useCrudList(RECEIPT_MANAGEMENT_CONFIG, receiptCrudApi);

  const { columns, actions } = useReceiptTableConfig({
    onHistory: (row) => crud.onRowHistory?.(row),
  });

  const filteredReceipts = useMemo(() => {
    const q = (crud.searchText || '').trim().toLowerCase();
    const list = crud.records || [];
    if (!q) return list;
    return list.filter((p) =>
      [p.receipt_no, p.payer_display, p.payer_name, p.bank_account_number].some((v) =>
        v?.toLowerCase?.().includes(q)
      )
    );
  }, [crud.records, crud.searchText]);

  const hintBanner = (
    <div
      className="mb-3 border rounded p-2 bg-light d-flex align-items-center"
      {...guideAnchor('receipt-management.hint')}
    >
      <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-muted fs-18" />
      <small className="text-muted">
        Click a row to open the receipt, run its maker-checker approval lifecycle (submit → approve → post) and manage receivable allocations.
      </small>
    </div>
  );

  return (
    <CrudListPage
      config={RECEIPT_MANAGEMENT_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      title="Receipts"
      tableTitle="Receipt Register"
      titleIcon="solar:wallet-money-broken"
      createLabel="New Receipt"
      CreateModal={ReceiptModal}
      createModalProps={{
        companyId: crud.company,
        companies: crud.companies,
      }}
      beforeTable={hintBanner}
      tableProps={{
        data: filteredReceipts,
        searchPlaceholder: 'Search by receipt no, payer…',
        emptyText: 'No receipts found.',
        selectCompanyText: 'Select a company to view receipts.',
      }}
    />
  );
}
