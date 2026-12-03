'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AppButton,
  CrudListPage,
  guideAnchor,
  useCrudList,
  useModal,
  useUrlFilter,
} from '@/core';

import { EMPLOYEE_DIRECTORY_CONFIG } from './config/module.config';
import { employeeApi, employeeBulkApi } from './utils/employeeApi';
import { useEmployeeTableConfig } from './hooks/useEmployeeTableConfig';
import ExportEmployeeReportModal from './modals/ExportEmployeeReportModal';

/**
 * Employee Directory Listing Page
 *
 * Enterprise `@/core` list page powered by `useCrudList` + `CrudListPage`.
 * Defaults to Active employees on first visit while letting users switch
 * or clear the status filter freely; Create routes to `/employees/add-employee`.
 */
export default function EmployeeListPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const crud = useCrudList(EMPLOYEE_DIRECTORY_CONFIG, employeeApi);
  const { columns } = useEmployeeTableConfig();
  const exportModal = useModal();

  // Initialize status filter to Active once on initial arrival
  const defaultStatusAppliedRef = useRef(false);
  useEffect(() => {
    if (defaultStatusAppliedRef.current) return;
    defaultStatusAppliedRef.current = true;
    if (!searchParams?.has('status')) {
      patchUrl({ status: 'Active' });
    }
  }, [searchParams, patchUrl]);

  // Preserve legacy `bulk_upload` fallback alongside per-format upload permissions
  const wrappedCrud = useMemo(() => {
    const can = crud.can || {};
    return {
      ...crud,
      can: {
        ...can,
        bulkUploadExcel: Boolean(can.bulkUploadExcel || can.bulk_upload),
        bulkUploadCsv: Boolean(can.bulkUploadCsv || can.bulk_upload),
        bulkUploadJson: Boolean(can.bulkUploadJson || can.bulk_upload),
      },
    };
  }, [crud]);

  const canExportAny = Boolean(
    crud.can?.export || crud.can?.excel_export || crud.can?.excelExport
  );

  return (
    <CrudListPage
      config={EMPLOYEE_DIRECTORY_CONFIG}
      crud={wrappedCrud}
      columns={columns}
      tableTitle="Employees List"
      titleIcon="solar:users-group-two-rounded-broken"
      emptyText={EMPLOYEE_DIRECTORY_CONFIG.emptyText}
      onCreateClick={() => router.push('/employees/add-employee')}
      alwaysDrawer
      bulkUpload={{
        api: employeeBulkApi,
        title: 'Bulk Upload Employees',
        historyTitle: 'Employee Bulk Upload History',
        inDrawer: true,
      }}
      extraActions={
        canExportAny ? (
          <AppButton
            variant="outline-primary"
            size="sm"
            icon="solar:download-minimalistic-broken"
            onClick={exportModal.show}
            disabled={!crud.company}
            {...guideAnchor('employee.export-button')}
          >
            Export Report
          </AppButton>
        ) : null
      }
    >
      <ExportEmployeeReportModal
        show={exportModal.open}
        onHide={exportModal.hide}
        guideId="employee.export"
        selectedCompany={crud.company}
        companies={crud.companies}
        uiPermissions={crud.can}
      />
    </CrudListPage>
  );
}
