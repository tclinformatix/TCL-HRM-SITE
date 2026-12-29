'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import { CrudWorkbenchPage, useModal } from '@/core';

import { ADD_EMPLOYEE_CONFIG } from './config/module.config';
import { employeeApi } from '@/app/(admin)/employees/employee-list/utils/employeeApi';
import AddEmployee from './components/AddEmployee';
import { employeeBulkApi } from './utils/onboardingApi';
import { ONBOARDING_REQUESTS_CONFIG } from '../onboarding-requests/config/module.config';

const BulkUploadModal = dynamic(() => import('@/components/bulk/BulkUploadModal'), { ssr: false });
const BulkJobHistoryModal = dynamic(() => import('@/components/bulk/BulkJobHistoryModal'), {
  ssr: false,
});

const ADD_EMPLOYEE_FEATURES = {
  [ADD_EMPLOYEE_CONFIG.featureName]: [
    'view',
    'create',
    'bulk-upload-excel',
    'bulk-upload-csv',
    'bulk-upload-json',
  ],
};

const ADD_EMPLOYEE_COMPANY_SCOPE = {
  utilsApi: employeeApi.getUtils,
  autoSelectSingle: true,
  syncUrl: false,
  showSelector: false,
};

/** Bulk upload for the company chosen in the form. Its rows become onboarding requests. */
function BulkOnboarding({ company, can }) {
  const router = useRouter();
  const uploadModal = useModal();
  const historyModal = useModal();
  return (
    <div className="d-flex align-items-center justify-content-end gap-2 mb-3">
      <BulkActionsDropdown
        can={can}
        onUpload={uploadModal.show}
        onHistory={historyModal.show}
        disabled={!company}
        guideId="add-employee.bulk"
        uploadGuideId="add-employee.bulk_upload"
        extraItems={[
          {
            label: 'Onboarding Requests',
            subtitle: 'What was submitted, and its approval',
            icon: 'solar:clipboard-check-broken',
            iconVariant: 'info',
            onClick: () =>
              router.push(
                `${ONBOARDING_REQUESTS_CONFIG.basePath}${company ? `?company=${company}` : ''}`
              ),
            visible: true,
          },
        ]}
      />
      {uploadModal.open && (
        <BulkUploadModal
          show={uploadModal.open}
          onHide={uploadModal.hide}
          api={employeeBulkApi}
          company={company}
          can={can}
          title="Bulk Upload Employees"
        />
      )}
      {historyModal.open && (
        <BulkJobHistoryModal
          show={historyModal.open}
          onHide={historyModal.hide}
          api={employeeBulkApi}
          company={company}
          title="Employee Bulk Upload History"
        />
      )}
    </div>
  );
}

function AddEmployeeWorkbench({ companies, companyId, can }) {
  const [formCompany, setFormCompany] = useState('');
  const uiPermissions = useMemo(() => {
    const canView = Boolean(can?.view);
    const canCreate = Boolean(can?.create);
    return {
      canView,
      canCreate,
      isReadOnly: !canCreate,
    };
  }, [can]);

  return (
    <>
      <BulkOnboarding company={formCompany || companyId} can={can} />
      <AddEmployee
        companies={companies}
        company={companyId}
        uiPermissions={uiPermissions}
        onCompanyChange={setFormCompany}
      />
    </>
  );
}

/**
 * Add Employee Onboarding Page
 *
 * Arch H workbench wrapper supplying permission guards and auto-selected company scope.
 */
export default function AddEmployeePage() {
  return (
    <CrudWorkbenchPage
      config={ADD_EMPLOYEE_CONFIG}
      features={ADD_EMPLOYEE_FEATURES}
      companyScope={ADD_EMPLOYEE_COMPANY_SCOPE}
      filterContainer={false}
      className="position-relative"
    >
      {({ companies, companyId, can }) => (
        <AddEmployeeWorkbench companies={companies} companyId={companyId} can={can} />
      )}
    </CrudWorkbenchPage>
  );
}
