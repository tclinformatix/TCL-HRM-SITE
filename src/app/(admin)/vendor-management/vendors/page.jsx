'use client';

import { Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { vendorCrudApi, withCompanyScope } from './utils/vendorApi';
import { VENDORS_CONFIG } from './config/module.config';
import { useVendorTableConfig } from './hooks/useVendorTableConfig';
import VendorModal from './modals/VendorModal';

function VendorsContent() {
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company') || searchParams.get('company_id') || '';

  const scopedApi = useMemo(
    () => withCompanyScope(vendorCrudApi, urlCompany),
    [urlCompany]
  );

  const crud = useCrudList(VENDORS_CONFIG, scopedApi);
  const { columns } = useVendorTableConfig();

  const modalProps = useMemo(
    () => ({ companyId: crud.company }),
    [crud.company]
  );

  return (
    <CrudListPage
      config={VENDORS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={VendorModal}
      EditModal={VendorModal}
      createModalProps={modalProps}
      editModalProps={modalProps}
      createLabel="Add Vendor"
      titleIcon="solar:buildings-2-broken"
      tableTitle="All Vendors"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Vendors.',
      }}
    />
  );
}

export default function VendorsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Vendor Management"
          title="Vendors"
          message="Loading vendors..."
        />
      }
    >
      <VendorsContent />
    </Suspense>
  );
}
