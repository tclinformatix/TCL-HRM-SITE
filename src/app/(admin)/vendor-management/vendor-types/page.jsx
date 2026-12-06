'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CrudListPage, useCrudList, useModal } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { vendorTypeApi, withCompanyScope } from '../vendors/utils/vendorApi';
import { VENDOR_TYPES_CONFIG } from './config/module.config';
import { useVendorTypeTableConfig } from './hooks/useVendorTypeTableConfig';
import VendorTypeModal from './modals/VendorTypeModal';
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
  const { columns } = useVendorTypeTableConfig();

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

  const actions = useMemo(
    () => [
      {
        key: 'attributes',
        label: 'Attributes',
        icon: 'solar:list-broken',
        variant: 'soft-info',
        title: 'Manage attributes',
        visible: () => Boolean(crud.can?.view),
        onClick: handleOpenAttributes,
      },
      'edit',
      'history',
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => Boolean(crud.can?.delete),
        disabled: (record) => Boolean(record?.is_system),
        title: (record) => (record?.is_system ? 'System types cannot be deleted' : 'Delete'),
        onClick: (record) => crud.recordActions.openDelete(record),
      },
    ],
    [crud.can?.view, crud.can?.delete, crud.recordActions, handleOpenAttributes]
  );

  return (
    <>
      <CrudListPage
        config={VENDOR_TYPES_CONFIG}
        crud={crud}
        columns={columns}
        actions={actions}
        isNavigation={false}
        onRowClick={handleRowClick}
        CreateModal={VendorTypeModal}
        EditModal={VendorTypeModal}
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
        companyId={crud.company}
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
