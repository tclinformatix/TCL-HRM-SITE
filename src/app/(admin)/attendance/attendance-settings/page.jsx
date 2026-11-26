'use client';

import React, { useMemo, useCallback } from 'react';
import { Card, CardBody } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ModuleGuard,
  IconifyIcon,
  useFeaturePermissions,
  useModal,
  useRecordActions,
  ModuleActionModals,
  useCompanySolver,
} from '@/core';
import PageTitle from '@/components/ui/PageTitle';

import { ATTENDANCE_SETTINGS_CONFIG } from './config/module.config';
import { attendanceSettingsApi } from './utils/attendanceSettingsApi';
import AttendanceSettingsToolbar from './components/AttendanceSettingsToolbar';
import AttendanceSettingsDashboard from './components/AttendanceSettingsDashboard';
import EmptyAttendanceSettings from './components/EmptyAttendanceSettings';
import CreateAttendanceSettingsModal from './modals/CreateAttendanceSettingsModal';
import EditAttendanceSettingsModal from './modals/EditAttendanceSettingsModal';

export default function AttendanceSettingsPage() {
  const queryClient = useQueryClient();

  // 1. Declarative RBAC Permissions via Unified Store
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    ATTENDANCE_SETTINGS_CONFIG
  );

  // 2. Modals Control
  const createModal = useModal();
  const editModal = useModal();

  // 3. Single Static Utils Query via TanStack Query (drives both choices & company solver)
  const { data: utilsData, isLoading: utilsLoading } = useQuery({
    queryKey: [ATTENDANCE_SETTINGS_CONFIG.queryKey, 'utils'],
    queryFn: () => attendanceSettingsApi.getUtils({ static: 'true' }),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const utilsCompanies = useMemo(
    () => (Array.isArray(utilsData?.companies) ? utilsData.companies : []),
    [utilsData]
  );

  const choices = useMemo(
    () => ({
      tracking_methods: utilsData?.tracking_methods || {},
      day_choices: utilsData?.day_choices || {},
    }),
    [utilsData]
  );

  // 4. Unified Company Context via @/core useCompanySolver (URL-synced, zero duplicate fetch)
  const { companies, companyId, handleCompanyChange } = useCompanySolver({
    companies: utilsCompanies,
    syncUrl: true,
    autoSelectFirst: true,
    enabled: !utilsLoading,
  });

  // 5. Reactive Company Settings Query
  const {
    data: settings,
    isLoading: settingsLoading,
    error: apiError,
  } = useQuery({
    queryKey: [ATTENDANCE_SETTINGS_CONFIG.queryKey, 'settings', companyId],
    queryFn: () => attendanceSettingsApi.getCompanySettings(companyId),
    enabled: Boolean(companyId && can?.view !== false),
    refetchOnWindowFocus: false,
  });

  // 6. Record Actions (Auditing, Reset/Deletion)
  const recordActions = useRecordActions({
    modelName: ATTENDANCE_SETTINGS_CONFIG.modelName,
    selectedCompany: companyId,
    deleteApiFn: attendanceSettingsApi.delete,
    historyApiFn: attendanceSettingsApi.getHistory,
    modelHistoryApiFn: attendanceSettingsApi.getModelHistory,
    recordLabel: (row) => row?.company_name || 'Attendance Settings',
    onDeleteSuccess: () => {
      queryClient.setQueryData(
        [ATTENDANCE_SETTINGS_CONFIG.queryKey, 'settings', companyId],
        null
      );
      queryClient.invalidateQueries({
        queryKey: [ATTENDANCE_SETTINGS_CONFIG.queryKey, 'settings'],
      });
    },
  });

  const handleRefresh = useCallback(() => {
    queryClient.invalidateQueries({
      queryKey: [ATTENDANCE_SETTINGS_CONFIG.queryKey, 'settings'],
    });
  }, [queryClient]);

  const hasCompany = Boolean(companyId);

  return (
    <ModuleGuard
      config={ATTENDANCE_SETTINGS_CONFIG}
      can={can}
      loading={permissionsLoading || utilsLoading}
      apiError={apiError}
    >
      <PageTitle
        title={ATTENDANCE_SETTINGS_CONFIG.title}
        guideKey={ATTENDANCE_SETTINGS_CONFIG.guideId}
      />

      {/* Top Filter and Action Toolbar */}
      <AttendanceSettingsToolbar
        companies={companies}
        companyId={companyId}
        onCompanyChange={handleCompanyChange}
        settings={hasCompany ? settings : null}
        can={can}
        loading={settingsLoading}
        onCreate={createModal.show}
        onEdit={editModal.show}
        onReset={() => recordActions.deleteConfirmModal.show(settings)}
        onRecordHistory={() => recordActions.recordHistoryModal.show(settings)}
        onModelHistory={recordActions.modelHistoryModal.show}
      />

      {/* Prompt when no company is selected */}
      {!hasCompany && !utilsLoading && (
        <div className="d-flex justify-content-center my-5">
          <Card className="border-0 text-center py-4 shadow-sm" style={{ maxWidth: '520px' }}>
            <CardBody className="px-4 py-4">
              <div
                className="d-flex align-items-center justify-content-center mx-auto mb-3 bg-primary-subtle text-primary rounded-circle"
                style={{ width: '56px', height: '56px' }}
              >
                <IconifyIcon icon="solar:buildings-2-broken" className="fs-28" />
              </div>
              <h5 className="fw-semibold mb-2 text-body">Select a Company</h5>
              <p className="text-muted fs-14 mb-0">
                Choose a company above to view or configure its attendance settings.
              </p>
            </CardBody>
          </Card>
        </div>
      )}

      {/* Empty State Callout when a company is selected but Settings do not exist */}
      {hasCompany && !settingsLoading && !settings && (
        <EmptyAttendanceSettings
          canCreate={can.create}
          onCreateClick={createModal.show}
        />
      )}

      {/* Structured Settings Dashboard when Settings exist */}
      {hasCompany && !settingsLoading && settings && (
        <AttendanceSettingsDashboard
          settings={settings}
          choices={choices}
          companyId={companyId}
          can={can}
        />
      )}

      {/* Create & Edit Settings Overlay Modals */}
      <CreateAttendanceSettingsModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={companies}
        preselectedCompany={companyId}
        choices={choices}
        onSuccess={handleRefresh}
      />

      <EditAttendanceSettingsModal
        show={editModal.open}
        onHide={editModal.hide}
        record={settings}
        companies={companies}
        choices={choices}
        onSuccess={handleRefresh}
      />

      {/* Audit & Reset Action Dialogs */}
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
