'use client';

import React, { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  AppButton,
  CrudListPage,
  IconifyIcon,
  showToast,
  useCrudList,
} from '@/core';
import { openPdfPreview } from '@/utils/openPdfPreview';
import bankAdviceApi, { bankAdviceTemplateApi } from '@/utils/bankAdviceApi';
import { BANK_ADVICE_CONFIG } from './config/module.config';
import { useBankAdviceTableConfig } from './hooks/useBankAdviceTableConfig';

const bankAdviceListApi = {
  get: ({ page: _page, page_size: _pageSize, ...rest } = {}) => bankAdviceApi.list(rest),
  getUtils: () => bankAdviceTemplateApi.getUtils(),
};

/**
 * Every salary advice a company has raised.
 *
 * Advices are generated from an approved payroll run rather than created here,
 * so the schedule always matches what payroll calculated.
 */
export default function BankAdviceListPage() {
  const router = useRouter();
  const crud = useCrudList(BANK_ADVICE_CONFIG, bankAdviceListApi);

  const openAdvice = useCallback(
    (row) => {
      if (!row?.id) return;
      const query = crud.company ? `?company_id=${crud.company}` : '';
      router.push(`/payroll/bank-advice/${row.id}${query}`);
    },
    [router, crud.company]
  );

  const openPdf = useCallback((row) => {
    if (!row?.id) return;
    try {
      openPdfPreview({ path: bankAdviceApi.pdfPath(row.id) });
    } catch (err) {
      showToast(err?.message || 'Could not open the letter.', 'danger');
    }
  }, []);

  const { columns, actions } = useBankAdviceTableConfig({
    onView: openAdvice,
    onOpenLetter: openPdf,
  });

  const extraActions = (
    <AppButton
      variant="outline-primary"
      size="sm"
      icon="solar:document-add-broken"
      onClick={() => router.push('/payroll/bank-advice-templates')}
    >
      Templates
    </AppButton>
  );

  return (
    <CrudListPage
      config={BANK_ADVICE_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      tableTitle="Bank Advices"
      titleIcon="solar:letter-broken"
      emptyText="No advices match these filters."
      onView={openAdvice}
      onRowClick={openAdvice}
      extraActions={extraActions}
      viewportLocked={false}
    >
      {crud.company && (
        <div className="text-muted fs-12 mt-2 d-flex align-items-center gap-1">
          <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
          An advice is raised from an approved payroll run — open the run and use Generate Bank
          Advice, so the schedule matches what payroll calculated.
        </div>
      )}
    </CrudListPage>
  );
}
