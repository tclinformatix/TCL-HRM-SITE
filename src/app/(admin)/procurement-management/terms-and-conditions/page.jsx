'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, showToast, useCrudList } from '@/core';
import { TERMS_AND_CONDITIONS_CONFIG } from './config/module.config';
import { termsAndConditionsApi } from './utils/termsAndConditionsApi';
import { useTermsAndConditionsTableConfig } from './hooks/useTermsAndConditionsTableConfig';
import CreateTermsAndConditionsModal from './modals/CreateTermsAndConditionsModal';

export default function TermsAndConditionsPage() {
  const router = useRouter();
  const crud = useCrudList(TERMS_AND_CONDITIONS_CONFIG, termsAndConditionsApi);
  const { columns } = useTermsAndConditionsTableConfig();

  const handleCreateSubmit = useCallback(
    async (payload, { createModal }) => {
      const res = await termsAndConditionsApi.create(payload);
      showToast('Terms & Conditions created successfully.', 'success');
      createModal?.hide?.();
      const createdId = res?.id || res?.data?.id;
      if (createdId) {
        router.push(
          `/procurement-management/terms-and-conditions/${createdId}?company_id=${crud.company}`
        );
      } else {
        crud.refetch();
      }
      return res;
    },
    [crud, router]
  );

  return (
    <CrudListPage
      config={TERMS_AND_CONDITIONS_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="All Terms & Conditions"
      titleIcon="solar:clipboard-list-broken"
      CreateModal={CreateTermsAndConditionsModal}
      createModalProps={{ company: crud.company }}
      onCreateSubmit={handleCreateSubmit}
      tableProps={{
        selectCompanyText: 'Select a company to load Terms & Conditions.',
      }}
    />
  );
}
