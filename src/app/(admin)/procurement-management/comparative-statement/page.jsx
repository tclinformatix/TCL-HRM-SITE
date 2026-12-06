'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, showToast, useCrudList } from '@/core';
import { COMPARATIVE_STATEMENT_CONFIG } from './config/module.config';
import { comparativeStatementApi } from './utils/comparativeStatementApi';
import { useComparativeStatementTableConfig } from './hooks/useComparativeStatementTableConfig';
import CreateComparativeStatementModal from './components/CreateComparativeStatementModal';

export default function ComparativeStatementsPage() {
  const router = useRouter();
  const crud = useCrudList(
    COMPARATIVE_STATEMENT_CONFIG,
    comparativeStatementApi
  );
  const { columns } = useComparativeStatementTableConfig();

  const handleCreateSubmit = useCallback(
    async (payload, { createModal }) => {
      const res = await comparativeStatementApi.create(payload);
      const created = res?.data || res;
      showToast(
        res?.message || 'Comparative Statement created successfully!',
        'success'
      );
      createModal?.hide?.();
      if (created?.id) {
        router.push(
          `/procurement-management/comparative-statement/${created.id}?company_id=${crud.company}`
        );
      } else {
        crud.refetch();
      }
      return created;
    },
    [crud, router]
  );

  return (
    <CrudListPage
      config={COMPARATIVE_STATEMENT_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="All Comparative Statements"
      titleIcon="solar:clipboard-list-broken"
      CreateModal={CreateComparativeStatementModal}
      createModalProps={{ companyId: crud.company }}
      onCreateSubmit={handleCreateSubmit}
      tableProps={{
        searchPlaceholder: 'Search by Comparison No, RFQ No, Status…',
        emptyText: 'No Comparative Statements found.',
        selectCompanyText: 'Select a company to load Comparative Statements.',
      }}
    />
  );
}
