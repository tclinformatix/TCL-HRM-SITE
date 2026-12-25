'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import { TERMS_AND_CONDITIONS_CONFIG } from '../config/module.config';
import { TERMS_DETAIL_CONFIG } from '../config/detail.config';
import { termsAndConditionsApi } from '../utils/termsAndConditionsApi';
import CreateTermsAndConditionsModal from '../modals/CreateTermsAndConditionsModal';

export default function TermsAndConditionsDetailsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  return (
    <CrudDetailsPage
      config={TERMS_AND_CONDITIONS_CONFIG}
      detailsConfig={TERMS_DETAIL_CONFIG}
      api={termsAndConditionsApi}
      title={(record) => record?.title || 'Terms & Conditions Details'}
      subtitle={(record) => record?.company_name || ''}
      status={(record) => (record?.is_active ? 'Active' : 'Inactive')}
      EditModal={CreateTermsAndConditionsModal}
      onDeleteSuccess={() => {
        router.push(
          `/procurement-management/terms-and-conditions${
            urlCompany ? `?company_id=${urlCompany}` : ''
          }`
        );
      }}
    >
      <style jsx global>{`
        .ql-editor img {
          max-width: 100%;
        }
      `}</style>
    </CrudDetailsPage>
  );
}
