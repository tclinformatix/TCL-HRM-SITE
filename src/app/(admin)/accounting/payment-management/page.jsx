'use client';

import React, { useMemo } from 'react';
import { CrudListPage, IconifyIcon, guideAnchor, useCrudList } from '@/core';
import { PAYMENT_MANAGEMENT_CONFIG } from './config/module.config';
import { paymentCrudApi } from './utils/paymentApi';
import PaymentModal from './modals/PaymentModal';
import { usePaymentTableConfig } from './hooks/usePaymentTableConfig';

export default function PaymentManagementPage() {
  const crud = useCrudList(PAYMENT_MANAGEMENT_CONFIG, paymentCrudApi);

  const { columns, actions } = usePaymentTableConfig({
    onHistory: (row) => crud.onRowHistory?.(row),
  });

  const filteredPayments = useMemo(() => {
    const q = (crud.searchText || '').trim().toLowerCase();
    const list = crud.records || [];
    if (!q) return list;
    return list.filter((p) =>
      [p.payment_no, p.payee_name, p.supplier_name].some((v) =>
        v?.toLowerCase?.().includes(q)
      )
    );
  }, [crud.records, crud.searchText]);

  const hintBanner = (
    <div
      className="mb-3 border rounded p-2 bg-light d-flex align-items-center"
      {...guideAnchor('payment-management.hint')}
    >
      <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-muted fs-18" />
      <small className="text-muted">
        Click a row to open the payment, run its lifecycle (submit → release → post) and view the signatory approval chain. Sensitive actions are confirmed before they run.
      </small>
    </div>
  );

  return (
    <CrudListPage
      config={PAYMENT_MANAGEMENT_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      title="Payments (AP)"
      tableTitle="Payment Register"
      titleIcon="solar:wallet-money-broken"
      createLabel="New Payment"
      CreateModal={PaymentModal}
      createModalProps={{
        companyId: crud.company,
        companies: crud.companies,
      }}
      beforeTable={hintBanner}
      tableProps={{
        data: filteredPayments,
        searchPlaceholder: 'Search by payment no, payee…',
        emptyText: 'No payments found.',
        selectCompanyText: 'Select a company to view payments.',
      }}
    />
  );
}
