'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, showToast, useCrudList } from '@/core';
import { RFQ_CONFIG } from './config/module.config';
import { rfqApi } from './utils/rfqApi';
import { useRfqTableConfig } from './hooks/useRfqTableConfig';
import CreateRfqModal from './components/CreateRfqModal';

export default function RfqsPage() {
  const router = useRouter();
  const crud = useCrudList(RFQ_CONFIG, rfqApi);
  const { columns } = useRfqTableConfig();

  const handleCreateSubmit = useCallback(
    async (submission, { createModal }) => {
      const mode = submission?.__mode;
      const body = submission?.payload || submission;
      const targetCompany = submission?.__companyId || crud.company;
      const res =
        mode === 'po'
          ? await rfqApi.raiseFromPo(body)
          : await rfqApi.raiseFromRequisition(body);
      const created = res?.data || res;
      showToast(res?.message || 'RFQ created successfully!', 'success');
      createModal?.hide?.();
      if (created?.id) {
        router.push(
          `/procurement-management/request-for-quotation/${created.id}${targetCompany ? `?company_id=${targetCompany}` : ''}`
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
      config={RFQ_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="All RFQs"
      titleIcon="solar:clipboard-list-broken"
      CreateModal={CreateRfqModal}
      createModalProps={{ companies: crud.companies }}
      onCreateSubmit={handleCreateSubmit}
      tableProps={{
        searchPlaceholder: 'Search by RFQ No, Requisition No…',
        emptyText: 'No RFQs found.',
        selectCompanyText: 'Select a company to load RFQs.',
      }}
    />
  );
}
