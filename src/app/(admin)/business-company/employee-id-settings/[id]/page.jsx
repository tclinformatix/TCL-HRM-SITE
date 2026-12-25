'use client';

import React from 'react';
import { CrudDetailsPage, AppButton, useModal } from '@/core';

import { EMPLOYEE_ID_SETTINGS_CONFIG } from '../config/module.config';
import { EMPLOYEE_ID_SETTINGS_DETAIL_CONFIG } from '../config/detail.config';
import { employeeIdSettingsApi } from '../utils/employeeIdSettingsApi';
import EditEmployeeIdSettingsModal from '../modals/EditEmployeeIdSettingsModal';
import PreviewEmployeeIdModal from '../modals/PreviewEmployeeIdModal';
import GenerateEmployeeIdModal from '../modals/GenerateEmployeeIdModal';
import AnalyzeEmployeeIdModal from '../modals/AnalyzeEmployeeIdModal';
import EmployeeIdSandboxSection from '../components/EmployeeIdSandboxSection';

/**
 * Employee ID Settings Details Page
 * Powered by @/core CrudDetailsPage, EmployeeIdSandboxSection, and diagnostic modals.
 */
export default function EmployeeIdSettingsDetailsPage() {
  const previewModal = useModal();
  const generateModal = useModal();
  const analyzeModal = useModal();

  return (
    <CrudDetailsPage
      config={EMPLOYEE_ID_SETTINGS_CONFIG}
      detailConfig={EMPLOYEE_ID_SETTINGS_DETAIL_CONFIG}
      api={employeeIdSettingsApi}
      EditModal={EditEmployeeIdSettingsModal}
      headerExtra={({ can }) => (
        <div className="d-flex flex-wrap gap-2">
          {can.preview !== false && (
            <AppButton
              variant="outline-primary"
              size="sm"
              icon="solar:eye-scan-broken"
              onClick={previewModal.show}
            >
              Test Preview
            </AppButton>
          )}
          {can.generate !== false && (
            <AppButton
              variant="outline-success"
              size="sm"
              icon="solar:magic-stick-3-broken"
              onClick={generateModal.show}
            >
              Generate ID
            </AppButton>
          )}
          {can.analysis !== false && (
            <AppButton
              variant="outline-warning"
              size="sm"
              icon="solar:chart-square-broken"
              onClick={analyzeModal.show}
            >
              Analyze Sequences
            </AppButton>
          )}
        </div>
      )}
      afterSections={({ record, can, reload }) => (
        <EmployeeIdSandboxSection details={record} can={can} onReload={reload} />
      )}
      extraModals={({ record, reload }) => (
        <>
          <PreviewEmployeeIdModal
            show={previewModal.open}
            onHide={previewModal.hide}
            setting={record}
          />
          <GenerateEmployeeIdModal
            show={generateModal.open}
            onHide={generateModal.hide}
            setting={record}
            onGenerated={reload}
          />
          <AnalyzeEmployeeIdModal
            show={analyzeModal.open}
            onHide={analyzeModal.hide}
            setting={record}
          />
        </>
      )}
    />
  );
}
