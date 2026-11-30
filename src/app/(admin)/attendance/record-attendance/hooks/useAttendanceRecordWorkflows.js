'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useModal, showToast, applyServerErrors } from '@/core';
import { attendanceRecordApi } from '../utils/attendanceRecordApi';

const extractErrorMessage = (err, fallback) =>
  err?.response?.data?.detail ||
  err?.response?.data?.error ||
  err?.response?.data?.message ||
  err?.detail ||
  err?.message ||
  fallback;

/**
 * Domain Workflow Hook for Attendance Records:
 * - Day analytics via TanStack Query (excludes status filter so KPI tiles stay company-wide)
 * - BioTime sync & period Lock/Unlock actions with automatic list + analytics refresh
 * - Race-safe employee report viewer (Daily, Weekly, Monthly, Custom Range)
 * - Company & Employee PDF / Excel report export coordination
 */
export function useAttendanceRecordWorkflows({
  crud,
  selectedDate,
  selectedLocation,
  selectedDepartment,
  selectedStatus,
}) {
  const queryClient = useQueryClient();
  const { company, can, searchText, refetch } = crud;

  const uiPermissions = useMemo(
    () => ({
      canView: Boolean(can?.view),
      canSync: Boolean(can?.update),
      canExport: Boolean(can?.export),
      canExportExcel: Boolean(can?.excel_export || can?.excelExport),
      canReport: Boolean(can?.export || can?.excel_export || can?.excelExport),
      canLockUnlockAttendance: Boolean(
        can?.lock_unlock_attendance || can?.lockUnlockAttendance
      ),
      canAuditView: Boolean(can?.auditView || can?.['audit-view']),
      canAuditViewModel: Boolean(can?.auditViewModel || can?.['audit-view-model']),
    }),
    [can]
  );

  // Analytics visibility & TanStack Query
  const [showStats, setShowStats] = useState(false);

  const analyticsQuery = useQuery({
    queryKey: [
      'record-attendance',
      'analytics',
      company,
      selectedDate,
      selectedLocation,
      selectedDepartment,
      searchText,
    ],
    queryFn: () =>
      attendanceRecordApi.getAnalytics({
        companyId: company,
        date: selectedDate,
        locationId: selectedLocation,
        departmentId: selectedDepartment,
        search: searchText || undefined,
      }),
    enabled: Boolean(showStats && company && selectedDate),
    staleTime: 30 * 1000,
    retry: false,
  });

  const refreshAll = useCallback(() => {
    refetch();
    queryClient.invalidateQueries({ queryKey: ['record-attendance', 'analytics'] });
  }, [refetch, queryClient]);

  // Modals
  const syncModal = useModal();
  const lockModal = useModal();
  const reportSelectionModal = useModal();
  const employeeReportModal = useModal();
  const companySelectionModal = useModal();
  const companyExportModal = useModal();
  const monthlyExportModal = useModal();
  const customRangeModal = useModal();
  const notesModal = useModal();

  // Workflow states
  const [lockAction, setLockAction] = useState('lock');
  const [syncLoading, setSyncLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  const [selectedEmployeeForReport, setSelectedEmployeeForReport] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [companyReportTargetDate, setCompanyReportTargetDate] = useState('');
  const [exportReportType, setExportReportType] = useState('daily');
  const [monthlyExportSubtype, setMonthlyExportSubtype] = useState('summarized');
  const [customRangeType, setCustomRangeType] = useState('employee');
  const [selectedNotesObj, setSelectedNotesObj] = useState({
    notes: '',
    remarks: '',
    recordId: null,
  });
  const [shouldUnhideReportModal, setShouldUnhideReportModal] = useState(false);

  // Race-condition token & target identity for async employee report fetches
  const reportRequestRef = useRef(0);
  const lastReportRequestRef = useRef(null);

  useEffect(() => () => {
    reportRequestRef.current += 1;
  }, []);

  const isAttendanceLocked = Boolean(crud.rawData?.is_locked);
  const effectiveCompanyReportDate = companyReportTargetDate || selectedDate;

  // ─── Lock / Unlock ──────────────────────────────────────────────────────────
  const handleOpenLockModal = useCallback(() => {
    setLockAction(isAttendanceLocked ? 'unlock' : 'lock');
    lockModal.show();
  }, [isAttendanceLocked, lockModal]);

  const handleLockUnlockSubmit = useCallback(
    async ({ startDate, endDate, action }, formArg) => {
      if (!uiPermissions.canLockUnlockAttendance) {
        showToast('You do not have permission to lock/unlock attendance.', 'warning');
        return;
      }
      if (!company || !startDate || !endDate) {
        showToast('Please select company, start date, and end date.', 'warning');
        return;
      }

      setSyncLoading(true);
      try {
        const apiCall =
          action === 'lock' ? attendanceRecordApi.lock : attendanceRecordApi.unlock;
        const data = await apiCall({ companyId: company, startDate, endDate });
        showToast(
          `Successfully ${action === 'lock' ? 'locked' : 'unlocked'} ${data?.success ?? 0} attendance records`,
          'success'
        );
        lockModal.hide();
        refreshAll();
      } catch (err) {
        const mapped =
          formArg && typeof formArg.setError === 'function'
            ? applyServerErrors(err, formArg.setError)
            : false;
        if (!mapped) {
          showToast(extractErrorMessage(err, `Failed to ${action} attendance.`), 'danger');
        }
      } finally {
        setSyncLoading(false);
      }
    },
    [uiPermissions.canLockUnlockAttendance, company, lockModal, refreshAll]
  );

  // ─── BioTime Sync ───────────────────────────────────────────────────────────
  const handleOpenSyncModal = useCallback(() => {
    if (!uiPermissions.canSync) {
      showToast('You do not have permission to sync attendance data.', 'warning');
      return;
    }
    syncModal.show();
  }, [uiPermissions.canSync, syncModal]);

  const handleSyncSubmit = useCallback(
    async ({ startDate, endDate, locationId }, formArg) => {
      if (!uiPermissions.canSync) {
        showToast('You do not have permission to sync attendance data.', 'warning');
        return;
      }
      if (!company || !startDate || !endDate) {
        showToast('Please select start and end date.', 'warning');
        return;
      }

      setSyncLoading(true);
      try {
        const data = await attendanceRecordApi.sync({
          companyId: company,
          startDate,
          endDate,
          locationId,
        });
        if (data?.success) {
          showToast(String(data.success), 'success');
          syncModal.hide();
          refreshAll();
        } else {
          showToast(`Sync failed: ${data?.error || data?.detail || 'Unknown error'}`, 'danger');
        }
      } catch (err) {
        const mapped =
          formArg && typeof formArg.setError === 'function'
            ? applyServerErrors(err, formArg.setError)
            : false;
        if (!mapped) {
          showToast(extractErrorMessage(err, 'Failed to sync from BioTime.'), 'danger');
        }
      } finally {
        setSyncLoading(false);
      }
    },
    [uiPermissions.canSync, company, refreshAll, syncModal]
  );

  // ─── Employee Report Viewer ─────────────────────────────────────────────────
  const loadEmployeeReport = useCallback(
    async (reportType, employeeId, dateOrMonth) => {
      if (!uiPermissions.canReport) {
        showToast('You do not have permission to generate reports.', 'warning');
        return;
      }
      if (!company || !employeeId || !dateOrMonth) {
        showToast('Company, employee, and date information required.', 'warning');
        return;
      }

      const prevRequest = lastReportRequestRef.current;
      const isSameTarget =
        prevRequest &&
        String(prevRequest.company) === String(company) &&
        prevRequest.reportType === reportType &&
        String(prevRequest.employeeId) === String(employeeId) &&
        prevRequest.dateOrMonth === dateOrMonth;
      lastReportRequestRef.current = { company, reportType, employeeId, dateOrMonth };

      if (!isSameTarget) {
        setReportData(null);
      }

      const requestId = ++reportRequestRef.current;
      setReportLoading(true);
      try {
        let data;
        if (reportType === 'monthly') {
          data = await attendanceRecordApi.employeeMonthlyReport({
            employeeId,
            month: dateOrMonth,
            companyId: company,
          });
        } else if (reportType === 'weekly') {
          data = await attendanceRecordApi.employeeWeeklyReport({
            employeeId,
            date: dateOrMonth,
            companyId: company,
          });
        } else {
          data = await attendanceRecordApi.employeeDailyReport({
            employeeId,
            date: dateOrMonth,
            companyId: company,
          });
        }
        if (reportRequestRef.current === requestId) {
          setReportData({ ...data, report_type: reportType });
        }
      } catch (err) {
        if (reportRequestRef.current === requestId) {
          showToast(
            extractErrorMessage(err, `Failed to fetch employee ${reportType} report.`),
            'danger'
          );
        }
      } finally {
        if (reportRequestRef.current === requestId) {
          setReportLoading(false);
        }
      }
    },
    [uiPermissions.canReport, company]
  );

  const handleOpenEmployeeReportSelection = useCallback(
    (employeeId) => {
      if (!uiPermissions.canReport) {
        showToast('You do not have permission to generate reports.', 'warning');
        return;
      }
      if (String(employeeId) !== String(selectedEmployeeForReport)) {
        reportRequestRef.current += 1;
        setReportData(null);
        lastReportRequestRef.current = null;
      }
      setSelectedEmployeeForReport(employeeId);
      reportSelectionModal.show();
    },
    [uiPermissions.canReport, selectedEmployeeForReport, reportSelectionModal]
  );

  const handleReportTypeSelection = useCallback(
    (reportType, targetDate) => {
      if (!selectedEmployeeForReport) {
        showToast('No employee selected.', 'warning');
        return;
      }
      const activeDate = targetDate || selectedDate;
      reportSelectionModal.hide();

      if (reportType === 'custom_range') {
        setCustomRangeType('employee');
        customRangeModal.show();
        return;
      }

      employeeReportModal.show();
      const param = reportType === 'monthly' ? activeDate.slice(0, 7) : activeDate;
      loadEmployeeReport(reportType, selectedEmployeeForReport, param);
    },
    [
      selectedEmployeeForReport,
      selectedDate,
      reportSelectionModal,
      customRangeModal,
      employeeReportModal,
      loadEmployeeReport,
    ]
  );

  const handleCloseEmployeeReport = useCallback(() => {
    reportRequestRef.current += 1;
    setReportLoading(false);
    employeeReportModal.hide();
    reportSelectionModal.show();
  }, [employeeReportModal, reportSelectionModal]);

  const handleRefreshEmployeeReport = useCallback(() => {
    const lastRequest = lastReportRequestRef.current;
    if (lastRequest?.employeeId && lastRequest?.reportType && lastRequest?.dateOrMonth) {
      loadEmployeeReport(
        lastRequest.reportType,
        lastRequest.employeeId,
        lastRequest.dateOrMonth
      );
      return;
    }
    if (!selectedEmployeeForReport || !reportData) return;
    const reportType = reportData.report_type;
    let activeDate = selectedDate;
    if (reportType === 'daily') activeDate = reportData.report_date?.date || selectedDate;
    // The weekly API takes the LAST day of the 7-day window (date-6 .. date);
    // passing week_start shifted the report back by six days on every refresh.
    else if (reportType === 'weekly') activeDate = reportData.report_period?.week_end || selectedDate;
    else if (reportType === 'monthly') activeDate = reportData.report_period?.start_date || selectedDate;

    const param = reportType === 'monthly' ? activeDate.slice(0, 7) : activeDate;
    loadEmployeeReport(reportType, selectedEmployeeForReport, param);
  }, [selectedEmployeeForReport, reportData, selectedDate, loadEmployeeReport]);

  // ─── Exports (Employee & Company) ───────────────────────────────────────────
  const handleExportEmployeeReport = useCallback(
    async (reportType, format, employeeId, date) => {
      const allowed = format === 'pdf' ? uiPermissions.canExport : uiPermissions.canExportExcel;
      if (!allowed) {
        showToast(`You do not have permission to export ${format.toUpperCase()} reports.`, 'warning');
        return;
      }

      setExportLoading(true);
      try {
        const params = { employeeId, date, companyId: company };
        if (reportType === 'daily') {
          await (format === 'pdf'
            ? attendanceRecordApi.employeeDailyPdf(params)
            : attendanceRecordApi.employeeDailyExcel(params));
        } else if (reportType === 'weekly') {
          await (format === 'pdf'
            ? attendanceRecordApi.employeeWeeklyPdf(params)
            : attendanceRecordApi.employeeWeeklyExcel(params));
        } else if (reportType === 'monthly') {
          await (format === 'pdf'
            ? attendanceRecordApi.employeeMonthlyPdf(params)
            : attendanceRecordApi.employeeMonthlyExcel(params));
        }
        const label = reportType.charAt(0).toUpperCase() + reportType.slice(1);
        showToast(`${label} ${format.toUpperCase()} report exported successfully.`, 'success');
      } catch (err) {
        showToast(
          extractErrorMessage(err, `Failed to export ${reportType} ${format.toUpperCase()} report.`),
          'danger'
        );
      } finally {
        setExportLoading(false);
      }
    },
    [uiPermissions.canExport, uiPermissions.canExportExcel, company]
  );

  const handleOpenCompanyExportSelection = useCallback(() => {
    if (!uiPermissions.canExport && !uiPermissions.canExportExcel) {
      showToast('You do not have permission to export reports.', 'warning');
      return;
    }
    setCompanyReportTargetDate(selectedDate);
    companySelectionModal.show();
  }, [uiPermissions.canExport, uiPermissions.canExportExcel, selectedDate, companySelectionModal]);

  const handleCompanyReportTypeSelection = useCallback(
    (type, activeDate) => {
      if (activeDate) setCompanyReportTargetDate(activeDate);
      companySelectionModal.hide();
      if (type === 'daily') {
        setExportReportType('daily');
        companyExportModal.show();
      } else if (type === 'summarized' || type === 'calendar') {
        setMonthlyExportSubtype(type);
        monthlyExportModal.show();
      } else if (type === 'custom') {
        setCustomRangeType('company');
        customRangeModal.show();
      }
    },
    [companySelectionModal, companyExportModal, monthlyExportModal, customRangeModal]
  );

  const handleExportCompanyReport = useCallback(
    async ({ format }) => {
      const allowed = format === 'pdf' ? uiPermissions.canExport : uiPermissions.canExportExcel;
      if (!allowed) {
        showToast(`You do not have permission to export ${format.toUpperCase()} reports.`, 'warning');
        return;
      }

      setExportLoading(true);
      try {
        const params = {
          date: effectiveCompanyReportDate,
          companyId: company,
          locationId: selectedLocation,
          departmentId: selectedDepartment,
          status: selectedStatus,
          search: (searchText || '').trim(),
        };
        if (exportReportType === 'daily') {
          await (format === 'pdf'
            ? attendanceRecordApi.companyDailyPdf(params)
            : attendanceRecordApi.companyDailyExcel(params));
        } else {
          await (format === 'pdf'
            ? attendanceRecordApi.companyMonthlyPdf(params)
            : attendanceRecordApi.companyMonthlyExcel(params));
        }
        const label = exportReportType.charAt(0).toUpperCase() + exportReportType.slice(1);
        showToast(`${label} company ${format.toUpperCase()} report exported successfully.`, 'success');
        companyExportModal.hide();
      } catch (err) {
        showToast(
          extractErrorMessage(
            err,
            `Failed to export ${exportReportType} company ${format.toUpperCase()} report.`
          ),
          'danger'
        );
      } finally {
        setExportLoading(false);
      }
    },
    [
      uiPermissions.canExport,
      uiPermissions.canExportExcel,
      effectiveCompanyReportDate,
      company,
      selectedLocation,
      selectedDepartment,
      selectedStatus,
      searchText,
      exportReportType,
      companyExportModal,
    ]
  );

  const handleExportCompanyMonthlySubtype = useCallback(
    async ({ format }) => {
      const allowed = format === 'pdf' ? uiPermissions.canExport : uiPermissions.canExportExcel;
      if (!allowed) {
        showToast(`You do not have permission to export ${format.toUpperCase()} reports.`, 'warning');
        return;
      }

      const params = {
        date: effectiveCompanyReportDate,
        companyId: company,
        locationId: selectedLocation,
        departmentId: selectedDepartment,
        status: selectedStatus,
      };

      setExportLoading(true);
      try {
        // Monthly Calendar Excel is queued asynchronously by Celery (202 JSON)
        if (format === 'excel' && monthlyExportSubtype === 'calendar') {
          const res = await attendanceRecordApi.companyMonthlyCalendarExcel(params);
          showToast(
            res?.detail ||
              "Excel report is being created. As soon as it's ready, you will get a notification.",
            'success'
          );
          monthlyExportModal.hide();
          return;
        }

        if (monthlyExportSubtype === 'summarized') {
          await (format === 'pdf'
            ? attendanceRecordApi.companyMonthlySummaryPdf(params)
            : attendanceRecordApi.companyMonthlySummaryExcel(params));
        } else {
          await attendanceRecordApi.companyMonthlyCalendarPdf(params);
        }
        showToast(
          `Monthly ${monthlyExportSubtype} ${format.toUpperCase()} report exported successfully.`,
          'success'
        );
        monthlyExportModal.hide();
      } catch (err) {
        showToast(
          extractErrorMessage(
            err,
            `Failed to export monthly ${monthlyExportSubtype} ${format.toUpperCase()} report.`
          ),
          'danger'
        );
      } finally {
        setExportLoading(false);
      }
    },
    [
      uiPermissions.canExport,
      uiPermissions.canExportExcel,
      effectiveCompanyReportDate,
      company,
      selectedLocation,
      selectedDepartment,
      selectedStatus,
      monthlyExportSubtype,
      monthlyExportModal,
    ]
  );

  const handleExportCustomRange = useCallback(
    async ({ startDate, endDate, format }) => {
      const allowed = format === 'pdf' ? uiPermissions.canExport : uiPermissions.canExportExcel;
      if (!allowed) {
        showToast(`You do not have permission to export ${format.toUpperCase()} reports.`, 'warning');
        return;
      }

      setExportLoading(true);
      try {
        const params = {
          startDate,
          endDate,
          companyId: company,
          locationId: selectedLocation,
          departmentId: selectedDepartment,
          status: selectedStatus,
        };
        if (customRangeType === 'employee') {
          const empParams = { ...params, employeeId: selectedEmployeeForReport };
          await (format === 'pdf'
            ? attendanceRecordApi.employeeCustomRangePdf(empParams)
            : attendanceRecordApi.employeeCustomRangeExcel(empParams));
        } else {
          await (format === 'pdf'
            ? attendanceRecordApi.companyCustomRangePdf(params)
            : attendanceRecordApi.companyCustomRangeExcel(params));
        }
        showToast(`Custom range ${format.toUpperCase()} report exported successfully.`, 'success');
        customRangeModal.hide();
      } catch (err) {
        showToast(
          extractErrorMessage(err, `Failed to export custom range ${format.toUpperCase()} report.`),
          'danger'
        );
      } finally {
        setExportLoading(false);
      }
    },
    [
      uiPermissions.canExport,
      uiPermissions.canExportExcel,
      company,
      selectedLocation,
      selectedDepartment,
      selectedStatus,
      customRangeType,
      selectedEmployeeForReport,
      customRangeModal,
    ]
  );

  // ─── Notes / Punches Modal ──────────────────────────────────────────────────
  const handleOpenNotesFromTable = useCallback(
    (notes, remarks, recordId) => {
      setSelectedNotesObj({
        notes: notes || '',
        remarks: remarks || '',
        recordId: recordId || null,
      });
      setShouldUnhideReportModal(false);
      notesModal.show();
    },
    [notesModal]
  );

  const handleOpenNotesFromModal = useCallback(
    (notes, remarks, recordId) => {
      setSelectedNotesObj({
        notes: notes || '',
        remarks: remarks || '',
        recordId: recordId || null,
      });
      employeeReportModal.hide();
      setShouldUnhideReportModal(true);
      notesModal.show();
    },
    [employeeReportModal, notesModal]
  );

  const handleCloseNotesModal = useCallback(() => {
    notesModal.hide();
    if (shouldUnhideReportModal) {
      setShouldUnhideReportModal(false);
      employeeReportModal.show();
    }
  }, [notesModal, shouldUnhideReportModal, employeeReportModal]);

  return {
    uiPermissions,
    isAttendanceLocked,
    showStats,
    toggleStats: () => setShowStats((prev) => !prev),
    closeStats: () => setShowStats(false),
    analytics: analyticsQuery.data || null,
    analyticsLoading: analyticsQuery.isFetching,
    syncLoading,
    reportLoading,
    exportLoading,
    lockAction,
    selectedEmployeeForReport,
    reportData,
    effectiveCompanyReportDate,
    exportReportType,
    monthlyExportSubtype,
    customRangeType,
    selectedNotesObj,
    modals: {
      syncModal,
      lockModal,
      reportSelectionModal,
      employeeReportModal,
      companySelectionModal,
      companyExportModal,
      monthlyExportModal,
      customRangeModal,
      notesModal,
    },
    handlers: {
      handleOpenLockModal,
      handleLockUnlockSubmit,
      handleOpenSyncModal,
      handleSyncSubmit,
      handleOpenEmployeeReportSelection,
      handleReportTypeSelection,
      handleCloseEmployeeReport,
      handleRefreshEmployeeReport,
      handleExportEmployeeReport,
      handleOpenCompanyExportSelection,
      handleCompanyReportTypeSelection,
      handleExportCompanyReport,
      handleExportCompanyMonthlySubtype,
      handleExportCustomRange,
      handleOpenNotesFromTable,
      handleOpenNotesFromModal,
      handleCloseNotesModal,
    },
  };
}

export default useAttendanceRecordWorkflows;
