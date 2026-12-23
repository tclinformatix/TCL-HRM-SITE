'use client';

import React, { useMemo, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Spinner } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import {
  useCrudList,
  useUrlFilter,
  CrudListPage,
  AppButton,
  AnalyticsButton,
  IconifyIcon,
  SmoothCollapse,
  guideAnchor,
  useFeaturePermissions,
  todayDhaka,
} from '@/core';

import { RECORD_ATTENDANCE_CONFIG } from './config/module.config';
import { clampAttendanceDate } from './config/form.config';
import { attendanceRecordApi } from './utils/attendanceRecordApi';
import { useAttendanceRecordTableConfig } from './hooks/useAttendanceRecordTableConfig';
import { useAttendanceRecordWorkflows } from './hooks/useAttendanceRecordWorkflows';

import IngestHealthBanner from './components/IngestHealthBanner';

const AttendanceAnalyticsSection = dynamic(
  () => import('./components/analytics/AttendanceAnalyticsSection'),
  { ssr: false }
);
const SyncModal = dynamic(() => import('./modals/SyncModal'), { ssr: false });
const LockModal = dynamic(() => import('./modals/LockModal'), { ssr: false });
const ReportSelectionModal = dynamic(() => import('./modals/ReportSelectionModal'), { ssr: false });
const EmployeeReportModal = dynamic(() => import('./modals/EmployeeReportModal'), { ssr: false });
const CompanyReportSelectionModal = dynamic(
  () => import('./modals/CompanyReportSelectionModal'),
  { ssr: false }
);
const CompanyExportModal = dynamic(() => import('./modals/CompanyExportModal'), { ssr: false });
const CustomRangeExportModal = dynamic(
  () => import('./modals/CustomRangeExportModal'),
  { ssr: false }
);
const NotesModal = dynamic(() => import('./modals/NotesModal'), { ssr: false });

/**
 * Attendance Records Page (Archetype A — Daily Records, Analytics, BioTime Sync, Lock & Reports).
 * Powered declaratively by useCrudList + CrudListPage with extracted workflow hook.
 */
export default function AttendanceRecordPage() {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const crud = useCrudList(RECORD_ATTENDANCE_CONFIG, attendanceRecordApi);
  const { company, companies } = crud;

  const selectedDate = clampAttendanceDate(searchParams?.get('date'));
  const selectedLocation = searchParams?.get('location_id') || '';
  const selectedDepartment = searchParams?.get('department_id') || '';
  const selectedStatus = searchParams?.get('status') || '';

  const activeCompanyName = useMemo(
    () =>
      companies?.find((c) => String(c?.id) === String(company))?.name || 'Selected Company',
    [companies, company]
  );

  // Ensure mandatory `date` filter always defaults to today (Dhaka time) and is never in the future
  useEffect(() => {
    const raw = searchParams?.get('date');
    const clamped = clampAttendanceDate(raw);
    if (!raw || clamped !== raw) {
      patchUrl({ date: clamped });
    }
  }, [searchParams, patchUrl]);

  // Preserve mandatory non-future date on filter removal & atomic reset
  const handleFilterChangeWithDate = useCallback(
    (key, value) => {
      if (key === 'date') {
        crud.handleFilterChange('date', clampAttendanceDate(value));
        return;
      }
      crud.handleFilterChange(key, value);
    },
    [crud]
  );

  const handleResetFiltersWithDate = useCallback(() => {
    crud.handleResetFilters({ date: todayDhaka() });
  }, [crud]);

  // Exclude default date === todayDhaka() so Reset stays disabled when no non-default filters are active
  const effectiveActiveFilterCount = useMemo(() => {
    const today = todayDhaka();
    let count = 0;
    if (selectedDate && selectedDate !== today) count += 1;
    if (selectedLocation) count += 1;
    if (selectedDepartment) count += 1;
    if (selectedStatus) count += 1;
    if (crud.searchText && String(crud.searchText).trim() !== '') count += 1;
    return count;
  }, [selectedDate, selectedLocation, selectedDepartment, selectedStatus, crud.searchText]);

  // Editing days from the Weekly/Monthly report goes through manual attendance,
  // so it is gated by that module's permissions, not record-attendance's.
  const { can: manualAttendanceCan } = useFeaturePermissions('manual-attendance', ['create', 'update']);

  const wrappedCrud = useMemo(
    () => ({
      ...crud,
      activeFilterCount: effectiveActiveFilterCount,
      handleFilterChange: handleFilterChangeWithDate,
      handleResetFilters: handleResetFiltersWithDate,
      filterProps: {
        ...crud.filterProps,
        activeFilterCount: effectiveActiveFilterCount,
        filterValues: {
          ...crud.filterProps.filterValues,
          date: selectedDate,
        },
        onFilterChange: handleFilterChangeWithDate,
        onResetFilters: handleResetFiltersWithDate,
      },
    }),
    [crud, effectiveActiveFilterCount, selectedDate, handleFilterChangeWithDate, handleResetFiltersWithDate]
  );

  const wf = useAttendanceRecordWorkflows({
    crud,
    selectedDate,
    selectedLocation,
    selectedDepartment,
    selectedStatus,
  });

  // After a bulk edit in the Weekly/Monthly report: reload the report and the
  // day list behind it so both show the recalculated hours and statuses.
  const handleAttendanceSavedFromReport = useCallback(() => {
    wf.handlers.handleRefreshEmployeeReport();
    crud.refetch?.();
  }, [wf.handlers, crud]);

  const { columns } = useAttendanceRecordTableConfig({
    handleNotesView: wf.handlers.handleOpenNotesFromTable,
  });

  const tableActions = useMemo(
    () => [
      {
        key: 'report',
        label: 'Employee Reports',
        icon: 'solar:document-text-broken',
        variant: 'soft-info',
        visible: wf.uiPermissions.canReport,
        disabled: wf.reportLoading,
        onClick: (record) => wf.handlers.handleOpenEmployeeReportSelection(record.employee),
      },
      {
        key: 'history',
        onClick: crud.recordActions?.recordHistoryModal?.show,
        visible: wf.uiPermissions.canAuditView,
      },
    ],
    [
      wf.uiPermissions.canReport,
      wf.uiPermissions.canAuditView,
      wf.reportLoading,
      wf.handlers,
      crud.recordActions,
    ]
  );

  const handleRowClick = useCallback(
    (record) => {
      wf.handlers.handleOpenNotesFromTable(
        record?.display_notes || record?.diplay_notes || record?.notes,
        record?.manually_attendance_notes,
        record?.id
      );
    },
    [wf.handlers]
  );

  const analyticsAction = (
    <AnalyticsButton
      {...guideAnchor('record-attendance.filters.analytics')}
      show={wf.showStats}
      onClick={wf.toggleStats}
    />
  );

  const drawerActions = (
    <>
      {wf.uiPermissions.canAuditViewModel && (
        <AppButton
          pill
          variant="outline-secondary"
          size="sm"
          {...guideAnchor('record-attendance.filters.audit')}
          className="d-inline-flex align-items-center gap-1"
          onClick={crud.recordActions?.modelHistoryModal?.show}
          disabled={!company}
        >
          <IconifyIcon icon="solar:history-broken" className="fs-16" />
          Audit History
        </AppButton>
      )}

      {wf.uiPermissions.canLockUnlockAttendance && (
        <AppButton
          pill
          {...guideAnchor('record-attendance.filters.lock')}
          variant={wf.isAttendanceLocked ? 'outline-warning' : 'outline-danger'}
          size="sm"
          className="d-inline-flex align-items-center gap-1"
          disabled={!company || !selectedDate || wf.syncLoading}
          onClick={wf.handlers.handleOpenLockModal}
        >
          <IconifyIcon
            icon={wf.isAttendanceLocked ? 'solar:lock-unlocked-broken' : 'solar:lock-broken'}
            className="fs-16"
          />
          {wf.isAttendanceLocked ? 'Unlock' : 'Lock'}
        </AppButton>
      )}

      {wf.uiPermissions.canSync && (
        <AppButton
          pill
          {...guideAnchor('record-attendance.filters.sync')}
          variant="outline-info"
          size="sm"
          onClick={wf.handlers.handleOpenSyncModal}
          disabled={!company || !selectedDate || wf.syncLoading}
        >
          {wf.syncLoading ? (
            <Spinner animation="border" size="sm" className="me-1" />
          ) : (
            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
          )}
          Sync BioTime
        </AppButton>
      )}

      {(wf.uiPermissions.canExport || wf.uiPermissions.canExportExcel) && (
        <AppButton
          pill
          {...guideAnchor('record-attendance.filters.export')}
          variant="outline-primary"
          size="sm"
          className="d-inline-flex align-items-center gap-1"
          onClick={wf.handlers.handleOpenCompanyExportSelection}
          disabled={!company || !selectedDate || wf.exportLoading}
        >
          {wf.exportLoading ? (
            <Spinner animation="border" size="sm" className="me-1" />
          ) : (
            <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-16" />
          )}
          Export Reports
        </AppButton>
      )}
    </>
  );

  const beforeTableContent = (
    <>
      <IngestHealthBanner />
      <SmoothCollapse in={wf.showStats}>
        <AttendanceAnalyticsSection
          guideId="record-attendance.analytics"
          analytics={wf.analytics}
          loading={wf.analyticsLoading}
          open
          onToggle={wf.closeStats}
          selectedStatus={selectedStatus}
          onStatusChange={(status) => handleFilterChangeWithDate('status', status || '')}
          companyId={company}
          date={selectedDate}
          locationId={selectedLocation}
          departmentId={selectedDepartment}
        />
      </SmoothCollapse>
    </>
  );

  return (
    <div className="record-attendance-page">
      <style>{`
        .record-attendance-page .text-underline-hover:hover {
          text-decoration: underline !important;
          text-underline-offset: 4px;
        }
        .custom-export-dropdown .btn-outline-primary.show,
        .custom-export-dropdown .btn-outline-primary:hover,
        .custom-export-dropdown .btn-outline-primary:active {
          color: #ffffff !important;
        }
        .custom-export-dropdown .btn-outline-primary.show svg,
        .custom-export-dropdown .btn-outline-primary:hover svg,
        .custom-export-dropdown .btn-outline-primary:active svg {
          color: #ffffff !important;
        }
      `}</style>

      <CrudListPage
        crud={wrappedCrud}
        columns={columns}
        actions={tableActions}
        isNavigation={false}
        canExport={false}
        alwaysDrawer={true}
        defaultCollapsedFilters={false}
        preActions={analyticsAction}
        extraActions={drawerActions}
        beforeTable={beforeTableContent}
        onRowClick={handleRowClick}
        tableProps={{
          selectCompanyText: 'Select a company to load records.',
        }}
      >
        {wf.modals.reportSelectionModal.open && (
          <ReportSelectionModal
            show={wf.modals.reportSelectionModal.open}
            onHide={wf.modals.reportSelectionModal.hide}
            selectedEmployeeForReport={wf.selectedEmployeeForReport}
            employeeData={crud.records}
            selectedDate={selectedDate}
            onSelectReportType={wf.handlers.handleReportTypeSelection}
          />
        )}

        {wf.modals.employeeReportModal.open && (
          <EmployeeReportModal
            show={wf.modals.employeeReportModal.open}
            onHide={wf.handlers.handleCloseEmployeeReport}
            reportData={wf.reportData}
            loading={wf.reportLoading}
            submitting={wf.exportLoading}
            onNotesView={wf.handlers.handleOpenNotesFromModal}
            onExportReport={wf.handlers.handleExportEmployeeReport}
            uiPermissions={wf.uiPermissions}
            onRefresh={wf.handlers.handleRefreshEmployeeReport}
            canEditAttendance={Boolean(manualAttendanceCan.update || manualAttendanceCan.create)}
            manualAttendanceCan={manualAttendanceCan}
            companyId={company}
            onAttendanceSaved={handleAttendanceSavedFromReport}
          />
        )}

        {wf.modals.syncModal.open && (
          <SyncModal
            show={wf.modals.syncModal.open}
            onHide={wf.modals.syncModal.hide}
            onSubmit={wf.handlers.handleSyncSubmit}
            companyName={activeCompanyName}
            selectedCompany={company}
            submitting={wf.syncLoading}
          />
        )}

        {wf.modals.companySelectionModal.open && (
          <CompanyReportSelectionModal
            show={wf.modals.companySelectionModal.open}
            onHide={wf.modals.companySelectionModal.hide}
            selectedCompany={company}
            companies={companies}
            selectedDate={selectedDate}
            onSelectReportType={wf.handlers.handleCompanyReportTypeSelection}
          />
        )}

        {wf.modals.companyExportModal.open && (
          <CompanyExportModal
            show={wf.modals.companyExportModal.open}
            onHide={() => {
              wf.modals.companyExportModal.hide();
              wf.modals.companySelectionModal.show();
            }}
            reportMode={wf.exportReportType}
            companies={companies}
            selectedCompany={company}
            selectedDate={wf.effectiveCompanyReportDate}
            uiPermissions={wf.uiPermissions}
            onSubmit={wf.handlers.handleExportCompanyReport}
            submitting={wf.exportLoading}
            selectedLocation={selectedLocation}
            selectedDepartment={selectedDepartment}
            selectedStatus={selectedStatus}
          />
        )}

        {wf.modals.customRangeModal.open && (
          <CustomRangeExportModal
            show={wf.modals.customRangeModal.open}
            onHide={() => {
              wf.modals.customRangeModal.hide();
              if (wf.customRangeType === 'company') {
                wf.modals.companySelectionModal.show();
              } else {
                wf.modals.reportSelectionModal.show();
              }
            }}
            customRangeType={wf.customRangeType}
            selectedEmployeeForReport={wf.selectedEmployeeForReport}
            employeeData={crud.records}
            companies={companies}
            selectedCompany={company}
            uiPermissions={wf.uiPermissions}
            onSubmit={wf.handlers.handleExportCustomRange}
            submitting={wf.exportLoading}
            selectedLocation={selectedLocation}
            selectedDepartment={selectedDepartment}
            selectedStatus={selectedStatus}
          />
        )}

        {wf.modals.notesModal.open && (
          <NotesModal
            show={wf.modals.notesModal.open}
            onHide={wf.handlers.handleCloseNotesModal}
            selectedNotesObj={wf.selectedNotesObj}
          />
        )}

        {wf.modals.lockModal.open && (
          <LockModal
            show={wf.modals.lockModal.open}
            onHide={wf.modals.lockModal.hide}
            onSubmit={wf.handlers.handleLockUnlockSubmit}
            lockAction={wf.lockAction}
            companyName={activeCompanyName}
            preselectedStartDate={selectedDate}
            preselectedEndDate={selectedDate}
            submitting={wf.syncLoading}
          />
        )}
      </CrudListPage>
    </div>
  );
}
