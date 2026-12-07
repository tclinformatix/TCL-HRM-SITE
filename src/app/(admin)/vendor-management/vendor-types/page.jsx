'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CrudListPage, useCrudList, useModal } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { vendorTypeApi, withCompanyScope } from '../vendors/utils/vendorApi';
import { VENDOR_TYPES_CONFIG } from './config/module.config';
import { VENDOR_TYPE_FORM_CONFIG } from './config/form.config';
import { VENDOR_TYPE_DETAIL_CONFIG } from './config/detail.config';
import { useVendorTypeTableConfig } from './hooks/useVendorTypeTableConfig';
import VendorTypeAttributesModal from './modals/VendorTypeAttributesModal';

function VendorTypesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company') || searchParams.get('company_id') || '';

  const scopedApi = useMemo(
    () => withCompanyScope(vendorTypeApi, urlCompany),
    [urlCompany]
  );

  const crud = useCrudList(VENDOR_TYPES_CONFIG, scopedApi);

  const [activeTypeId, setActiveTypeId] = useState(null);
  const attrModal = useModal();

  const handleOpenAttributes = useCallback(
    (record) => {
      setActiveTypeId(record.id);
      attrModal.show();
    },
    [attrModal]
  );

  const handleRowClick = useCallback(
    (record) => {
      if (!record?.code) return;
      const params = new URLSearchParams();
      if (crud.company) params.set('company', crud.company);
      params.set('type_code', record.code);
      router.push(`/vendor-management/vendors?${params.toString()}`);
    },
    [crud.company, router]
  );

  const { columns, actions } = useVendorTypeTableConfig({
    can: crud.can,
    recordActions: crud.recordActions,
    onOpenAttributes: handleOpenAttributes,
  });

  return (
    <>
      <CrudListPage
        config={VENDOR_TYPES_CONFIG}
        crud={crud}
        columns={columns}
        actions={actions}
        isNavigation={false}
        onRowClick={handleRowClick}
        formConfig={VENDOR_TYPE_FORM_CONFIG}
        detailConfig={VENDOR_TYPE_DETAIL_CONFIG}
        createLabel="Create Vendor Type"
        titleIcon="solar:tag-broken"
        tableTitle="All Vendor Types"
        tableProps={{
          rowClassName: 'entity-list-row cursor-pointer',
          selectCompanyText: 'Select A Company To Load Vendor Types.',
        }}
      />

      <VendorTypeAttributesModal
        show={attrModal.open}
        onHide={() => {
          attrModal.hide();
          setActiveTypeId(null);
        }}
        vendorTypeId={activeTypeId}
        companyId={urlCompany}
        canUpdate={Boolean(crud.can?.update)}
        onChanged={crud.refetch}
        guideId="vendor-types.attributes"
      />
    </>
  );
}

export default function VendorTypesPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Vendor Management"
          title="Vendor Types"
          message="Loading vendor types..."
        />
      }
    >
      <VendorTypesContent />
    </Suspense>
  );
}
