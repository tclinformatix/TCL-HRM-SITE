'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useCompanyFilter from '@/hooks/useCompanyFilter';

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

  // 3. Static Utils Data via TanStack Query (Cached globally)
  const { data: utilsData } = useQuery({
    queryKey: [ATTENDANCE_SETTINGS_CONFIG.queryKey, 'utils'],
    queryFn: () => attendanceSettingsApi.getUtils({ static: 'true' }),
    staleTime: Infinity,
  });

  const choices = {
    tracking_methods: utilsData?.tracking_methods || {},
    day_choices: utilsData?.day_choices || {},
  };

  // 4. Company Filter Context synced with URL
  const {
    companies,
    companyId,
    loading: companyLoading,
    handleCompanyChange,
  } = useCompanyFilter(async () => {
    const res = await attendanceSettingsApi.getUtils({ static: 'true' });
    return res?.companies || [];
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

  const handleRefresh = () => {
    queryClient.invalidateQueries({
      queryKey: [ATTENDANCE_SETTINGS_CONFIG.queryKey, 'settings'],
    });
  };

  return (
    <ModuleGuard
      config={ATTENDANCE_SETTINGS_CONFIG}
      can={can}
      loading={permissionsLoading || companyLoading}
      apiError={apiError}
    >
      <PageTitle title={ATTENDANCE_SETTINGS_CONFIG.title} />

      {/* Top Filter and Action Toolbar */}
      <AttendanceSettingsToolbar
        companies={companies}
        companyId={companyId}
        onCompanyChange={handleCompanyChange}
        settings={settings}
        can={can}
        loading={settingsLoading}
        onCreate={createModal.show}
        onEdit={editModal.show}
        onReset={() => recordActions.deleteConfirmModal.show(settings)}
        onRecordHistory={() => recordActions.recordHistoryModal.show(settings)}
        onModelHistory={recordActions.modelHistoryModal.show}
      />

      {/* Empty State Callout when Settings do not exist */}
      {!settingsLoading && !settings && (
        <EmptyAttendanceSettings
          canCreate={can.create}
          onCreateClick={createModal.show}
        />
      )}

      {/* Structured Settings Dashboard when Settings exist */}
      {!settingsLoading && settings && (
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