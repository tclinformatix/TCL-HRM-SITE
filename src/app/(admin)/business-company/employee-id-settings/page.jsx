'use client';

import React, { useState } from 'react';
import { useCrudList, CrudListPage, useModal } from '@/core';

import { EMPLOYEE_ID_SETTINGS_CONFIG } from './config/module.config';
import { employeeIdSettingsApi } from './utils/employeeIdSettingsApi';
import { useEmployeeIdSettingsTableConfig } from './hooks/useEmployeeIdSettingsTableConfig';
import CreateEmployeeIdSettingsModal from './modals/CreateEmployeeIdSettingsModal';
import PreviewEmployeeIdModal from './modals/PreviewEmployeeIdModal';
import GenerateEmployeeIdModal from './modals/GenerateEmployeeIdModal';
import AnalyzeEmployeeIdModal from './modals/AnalyzeEmployeeIdModal';

/**
 * Employee ID Settings Management List Page
 */
export default function EmployeeIdSettingsManagementPage() {
  const crud = useCrudList(EMPLOYEE_ID_SETTINGS_CONFIG, employeeIdSettingsApi);

  const previewModal = useModal();
  const generateModal = useModal();
  const analyzeModal = useModal();
  const [activeRecord, setActiveRecord] = useState(null);

  const { columns, actions } = useEmployeeIdSettingsTableConfig({
    can: crud.can,
    onView: crud.handleView,
    onPreview: (row) => {
      setActiveRecord(row);
      previewModal.show();
    },
    onGenerate: (row) => {
      setActiveRecord(row);
      generateModal.show();
    },
    onAnalyze: (row) => {
      setActiveRecord(row);
      analyzeModal.show();
    },
    onHistory: crud.recordActions.recordHistoryModal.show,
  });

  return (
    <CrudListPage
      config={EMPLOYEE_ID_SETTINGS_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      tableTitle="Employee ID Formats & Sequence Rules"
      titleIcon="solar:user-id-bold-duotone"
      emptyText="No employee ID settings found for this company."
      CreateModal={CreateEmployeeIdSettingsModal}
      createModalProps={{ defaultCompany: crud.company }}
    >
      <PreviewEmployeeIdModal
        show={previewModal.open}
        onHide={previewModal.hide}
        setting={activeRecord}
      />

      <GenerateEmployeeIdModal
        show={generateModal.open}
        onHide={generateModal.hide}
        setting={activeRecord}
        onGenerated={crud.refetch}
      />

      <AnalyzeEmployeeIdModal
        show={analyzeModal.open}
        onHide={analyzeModal.hide}
        setting={activeRecord}
      />
    </CrudListPage>
  );
}
