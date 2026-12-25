'use client';

import React, { useMemo, useCallback } from 'react';
import { Alert, Card, CardBody, Spinner } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudWorkbenchPage,
  IconifyIcon,
  useModal,
  useRecordActions,
  ModuleActionModals,
  useCompanySolver,
  useWorkbenchScope,
} from '@/core';

import { ATTENDANCE_SETTINGS_CONFIG } from './config/module.config';
import { attendanceSettingsApi } from './utils/attendanceSettingsApi';
import AttendanceSettingsToolbar from './components/AttendanceSettingsToolbar';
import AttendanceSettingsDashboard from './components/AttendanceSettingsDashboard';
import EmptyAttendanceSettings from './components/EmptyAttendanceSettings';
import CreateAttendanceSettingsModal from './modals/CreateAttendanceSettingsModal';
import EditAttendanceSettingsModal from './modals/EditAttendanceSettingsModal';

function AttendanceSettingsWorkbench() {
  const queryClient = useQueryClient();

  // 1. Declarative RBAC Permissions via Workbench Scope
  const { can } = useWorkbenchScope();

  // 2. Modals Control
  const createModal = useModal();
  const editModal = useModal();

  // 3. Single Static Utils Query via TanStack Query (drives both choices & company solver)
  const {
    data: utilsData,
    isLoading: utilsLoading,
    isError: utilsIsError,
    error: utilsError,
    refetch: refetchUtils,
  } = useQuery({
    queryKey: [ATTENDANCE_SETTINGS_CONFIG.queryKey, 'utils'],
    queryFn: () => attendanceSettingsApi.getUtils({ static: 'true' }),
    enabled: Boolean(can?.view),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const utilsReady = Boolean(!utilsLoading && !utilsIsError && utilsData);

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
    enabled: utilsReady,
  });

  // 5. Reactive Company Settings Query
  const {
    data: settings,
    isLoading: settingsLoading,
    error: apiError,
  } = useQuery({
    queryKey: [ATTENDANCE_SETTINGS_CONFIG.queryKey, 'settings', companyId],
    queryFn: () => attendanceSettingsApi.getCompanySettings(companyId),
    enabled: Boolean(utilsReady && companyId && can?.view !== false),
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

  const handleOpenCreate = useCallback(() => {
    if (!utilsReady) return;
    createModal.show();
  }, [utilsReady, createModal]);

  const handleOpenEdit = useCallback(() => {
    if (!utilsReady) return;
    editModal.show();
  }, [utilsReady, editModal]);

  const hasCompany = Boolean(utilsReady && companyId);

  if (can?.view && utilsLoading) {
    return (
      <Card className="border-0 shadow-sm">
        <CardBody className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <div className="text-muted small mt-2">Loading attendance settings...</div>
        </CardBody>
      </Card>
    );
  }

  return (
    <>
      {apiError && !utilsIsError && (
        <Alert variant="danger" className="mb-3">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
          {apiError?.message || 'Failed to load attendance settings.'}
        </Alert>
      )}

      {utilsIsError ? (
        <Card className="border-0 shadow-sm">
          <CardBody className="py-4">
            <Alert
              variant="danger"
              className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-0"
            >
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon
                  icon="solar:danger-triangle-broken"
                  className="fs-18 flex-shrink-0"
                />
                <span>
                  {utilsError?.message ||
                    'Failed to load attendance configuration options and company list.'}
                </span>
              </div>
              <AppButton
                variant="outline-danger"
                size="sm"
                icon="solar:restart-broken"
                onClick={() => refetchUtils()}
              >
                Retry
              </AppButton>
            </Alert>
          </CardBody>
        </Card>
      ) : (
        <>
          {/* Top Filter and Action Toolbar */}
          <AttendanceSettingsToolbar
            companies={companies}
            companyId={companyId}
            onCompanyChange={handleCompanyChange}
            settings={hasCompany ? settings : null}
            can={can}
            loading={settingsLoading || !utilsReady}
            onCreate={handleOpenCreate}
            onEdit={handleOpenEdit}
            onReset={() => recordActions.deleteConfirmModal.show(settings)}
            onRecordHistory={() => recordActions.recordHistoryModal.show(settings)}
            onModelHistory={recordActions.modelHistoryModal.show}
          />

          {/* Prompt when no company is selected */}
          {!hasCompany && utilsReady && (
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
              canCreate={can.create && utilsReady}
              onCreateClick={handleOpenCreate}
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

          {/* Create & Edit Settings Overlay Modals (mounted/open only once required choices have loaded) */}
          <CreateAttendanceSettingsModal
            show={utilsReady && createModal.open}
            onHide={createModal.hide}
            companies={companies}
            preselectedCompany={companyId}
            choices={choices}
            onSuccess={handleRefresh}
          />

          <EditAttendanceSettingsModal
            show={utilsReady && editModal.open}
            onHide={editModal.hide}
            record={settings}
            companies={companies}
            choices={choices}
            onSuccess={handleRefresh}
          />

          {/* Audit & Reset Action Dialogs */}
          <ModuleActionModals recordActions={recordActions} />
        </>
      )}
    </>
  );
}

export default function AttendanceSettingsPage() {
  return (
    <CrudWorkbenchPage
      config={ATTENDANCE_SETTINGS_CONFIG}
      companyScope={false}
      filterContainer={false}
    >
      <AttendanceSettingsWorkbench />
    </CrudWorkbenchPage>
  );
}
