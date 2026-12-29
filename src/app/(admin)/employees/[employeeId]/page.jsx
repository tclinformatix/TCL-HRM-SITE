'use client';

import React, { useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  DetailsHeader,
  ModuleActionModals,
  showToast,
  todayDhaka,
  useFeaturePermissions,
  useRecordActions,
} from '@/core';
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';

import { EMPLOYEE_DIRECTORY_CONFIG } from '../employee-list/config/module.config';
import { employeeApi } from '../employee-list/utils/employeeApi';
import { useEmployeeProfileData } from './hooks/useEmployeeProfileData';
import { useEmployeeAttendanceReports } from './hooks/useEmployeeAttendanceReports';

import PendingChangesNotice from '@/app/(admin)/employee-onboarding/_shared/PendingChangesNotice';
import EmployeeProfileCard from './components/EmployeeProfileCard';
import EmployeeInformationTabs from './components/EmployeeInformationTabs';
import EmployeeStatusHistoryCard from './components/EmployeeStatusHistoryCard';
import DeleteConfirmationModal from './modals/DeleteConfirmationModal';
import PayrollExportModal from './modals/PayrollExportModal';
import ReportSelectionModal from '@/app/(admin)/attendance/record-attendance/modals/ReportSelectionModal';
import EmployeeReportModal from '@/app/(admin)/attendance/record-attendance/modals/EmployeeReportModal';
import CustomRangeExportModal from '@/app/(admin)/attendance/record-attendance/modals/CustomRangeExportModal';

const GUARD_CONFIG = {
  ...EMPLOYEE_DIRECTORY_CONFIG,
  basePath: '/employees/employee-list',
};

/**
 * Employee Profile Details Page (`/employees/[employeeId]`)
 */
export default function EmployeeDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const employeeId = params?.employeeId;
  const activeTab = searchParams?.get('tab') || 'personal_info';

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    EMPLOYEE_DIRECTORY_CONFIG,
    [
      'view',
      'create',
      'update',
      'delete',
      'export',
      'excel_export',
      'audit-view',
      'audit-view-model',
    ]
  );

  const uiPermissions = useMemo(() => {
    const canView = Boolean(can.view);
    const canCreate = Boolean(can.create);
    const canUpdate = Boolean(can.update);
    const canDelete = Boolean(can.delete);
    const canExport = Boolean(can.export);
    const canExportExcel = Boolean(can.excel_export || can.excelExport);
    const canAuditView = Boolean(can.auditView || can['audit-view']);
    const canAuditViewModel = Boolean(can.auditViewModel || can['audit-view-model']);
    return {
      canView,
      canCreate,
      canUpdate,
      canDelete,
      canExport,
      canExportExcel,
      canAuditView,
      canAuditViewModel,
      isReadOnly: !canUpdate && !canDelete && !canCreate,
    };
  }, [can]);

  const {
    employeeData,
    workScheduleData,
    salaryStructureData,
    salaryStructureLoading,
    baseLoading,
    sectionLoading,
    error,
    sectionError,
    retrySection,
    refreshProfile,
  } = useEmployeeProfileData(employeeId, activeTab);

  const reports = useEmployeeAttendanceReports({ employeeData, uiPermissions });

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const employeeName = useMemo(() => {
    if (!employeeData) return 'Employee Details';
    return (
      employeeData.contact_information?.employee_id_details?.employee_full_name ||
      employeeData.employee_full_name ||
      [
        employeeData.employee_first_name,
        employeeData.employee_middle_name,
        employeeData.employee_last_name,
      ]
        .filter(Boolean)
        .join(' ') ||
      'Employee Details'
    );
  }, [employeeData]);

  const companyName =
    employeeData?.employee_company_name ||
    employeeData?.employee_company?.name ||
    employeeData?.employment_details?.company ||
    'Selected Company';

  const recordActions = useRecordActions({
    modelName: EMPLOYEE_DIRECTORY_CONFIG.modelName,
    basePath: '/employees',
    historyApiFn: employeeApi.getHistory,
    modelHistoryApiFn: employeeApi.getHistory,
    recordLabel: EMPLOYEE_DIRECTORY_CONFIG.recordLabel,
    record: employeeData,
  });

  const handleConfirmDelete = async () => {
    if (!employeeData?.employee_id) return;
    setDeleteLoading(true);
    try {
      await employeeApi.delete(employeeData.employee_id);
      showToast(`Employee "${employeeName}" deleted permanently.`, 'success');
      setShowDeleteModal(false);
      queryClient.invalidateQueries({ queryKey: [EMPLOYEE_DIRECTORY_CONFIG.queryKey] });
      router.push('/employees/employee-list');
    } catch (err) {
      showToast(err?.message || 'Failed to delete employee.', 'danger');
    } finally {
      setDeleteLoading(false);
    }
  };

  const headerActions = useMemo(
    () => [
      {
        key: 'export-payroll',
        label: 'Export Payroll',
        icon: 'solar:document-broken',
        iconColor: 'text-primary',
        permission: 'export',
        placement: 'dropdown',
        statusFallback: () => true,
        onClick: reports.openPayrollExport,
      },
      {
        key: 'attendance-reports',
        label: 'Attendance Reports',
        icon: 'solar:chart-broken',
        iconColor: 'text-info',
        permission: 'export',
        placement: 'dropdown',
        statusFallback: () => true,
        onClick: reports.handleOpenAttendanceReports,
      },
      'history',
      {
        key: 'delete-employee',
        label: 'Delete Employee',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'danger',
        permission: 'delete',
        placement: 'dropdown',
        statusFallback: () => true,
        onClick: () => setShowDeleteModal(true),
      },
    ],
    [reports.openPayrollExport, reports.handleOpenAttendanceReports]
  );

  return (
    <DetailsStateGuard
      config={GUARD_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={baseLoading}
      record={employeeData}
      error={error}
    >
      <DetailsHeader
        title={employeeName}
        subtitle={
          employeeData?.employee_id ? `Employee ID: ${employeeData.employee_id}` : undefined
        }
        status={employeeData?.employee_status}
        fallbackUrl="/employees/employee-list"
        record={employeeData}
        can={can}
        config={EMPLOYEE_DIRECTORY_CONFIG}
        api={employeeApi}
        actions={headerActions}
        handlers={{
          history: () => recordActions.openHistory(employeeData),
        }}
        guideKey="employee/detail"
        guideId="employee/detail.header"
      />

      <PendingChangesNotice employeeId={employeeData?.employee_id} className="mt-3 mb-0" />

      <Row className="g-4 mt-1">
        <Col lg={4}>
          <EmployeeProfileCard
            employee={employeeData}
            uiPermissions={uiPermissions}
            onRefresh={refreshProfile}
            activeTab={activeTab}
          />
        </Col>

        <Col lg={8}>
          <EmployeeInformationTabs
            employee={employeeData}
            salaryStructureData={salaryStructureData}
            salaryStructureLoading={salaryStructureLoading}
            sectionLoading={sectionLoading}
            sectionError={sectionError}
            onRetrySection={retrySection}
            workScheduleData={workScheduleData}
            hasSchedule={Boolean(workScheduleData)}
            onRefresh={refreshProfile}
            uiPermissions={uiPermissions}
          />
        </Col>
      </Row>

      <Row className="mt-4">
        <Col xl={12}>
          <EmployeeStatusHistoryCard employeeId={employeeData?.employee_id} />
        </Col>
      </Row>

      <DeleteConfirmationModal
        show={showDeleteModal}
        onHide={() => setShowDeleteModal(false)}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        employeeName={employeeName}
        employeeId={employeeData?.employee_id}
      />

      <ReportSelectionModal
        show={reports.showSelectionModal}
        onHide={() => reports.setShowSelectionModal(false)}
        selectedEmployeeForReport={employeeData?.employee_id}
        employeeData={[
          {
            employee_id: employeeData?.employee_id,
            employee_name: employeeName,
            employee_designation:
              employeeData?.employment_details?.designation || 'Not Assigned',
            employee_department:
              employeeData?.employment_details?.department || 'Not Assigned',
            employee_company:
              employeeData?.employment_details?.company || 'Not Assigned',
          },
        ]}
        selectedDate={todayDhaka()}
        showDatePicker
        onSelectReportType={reports.handleSelectReportType}
      />

      <EmployeeReportModal
        show={reports.showReportModal}
        onHide={() => {
          reports.setShowReportModal(false);
          reports.setShowSelectionModal(true);
        }}
        reportData={reports.attendanceReportData}
        loading={reports.attendanceReportLoading}
        onNotesView={(notes) => showToast(notes, 'info')}
        onExportReport={reports.handleExportAttendanceReport}
        uiPermissions={uiPermissions}
        submitting={reports.attendanceExportLoading}
        onRefresh={reports.handleRefreshReport}
      />

      <CustomRangeExportModal
        show={reports.showCustomRangeModal}
        onHide={() => {
          reports.setShowCustomRangeModal(false);
          reports.setShowSelectionModal(true);
        }}
        customRangeType="employee"
        selectedEmployeeForReport={employeeData?.employee_id}
        employeeData={[
          {
            employee_id: employeeData?.employee_id,
            employee_full_name: employeeName,
            employee_company: companyName,
          },
        ]}
        companies={[
          {
            id: reports.companyId || '1',
            name: companyName,
          },
        ]}
        selectedCompany={reports.companyId || '1'}
        uiPermissions={uiPermissions}
        onSubmit={({ startDate, endDate, format }) =>
          reports.handleExportCustomRange({ startDate, endDate, format })
        }
        submitting={reports.attendanceExportLoading}
      />

      <PayrollExportModal
        show={reports.showPayrollExportModal}
        onHide={reports.closePayrollExport}
        employeeName={employeeName}
        employeeId={employeeData?.employee_id}
        uiPermissions={uiPermissions}
        onSubmit={reports.handlePayrollExportDownload}
        submitting={reports.payrollExportLoading}
      />

      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
