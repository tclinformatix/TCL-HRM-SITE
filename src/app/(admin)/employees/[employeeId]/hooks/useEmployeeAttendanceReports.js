'use client';

import { useCallback, useState } from 'react';
import { showToast, todayDhaka } from '@/core';
import { employeeDetailAPI } from '../utils/employeeDetailApi';

/**
 * Manages attendance and payroll report modals and file exports on the employee profile page.
 */
export function useEmployeeAttendanceReports({ employeeData, uiPermissions }) {
  const [showPayrollExportModal, setShowPayrollExportModal] = useState(false);
  const [payrollExportLoading, setPayrollExportLoading] = useState(false);

  const [showSelectionModal, setShowSelectionModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showCustomRangeModal, setShowCustomRangeModal] = useState(false);
  const [attendanceReportData, setAttendanceReportData] = useState(null);
  const [attendanceReportLoading, setAttendanceReportLoading] = useState(false);
  const [attendanceExportLoading, setAttendanceExportLoading] = useState(false);

  const companyId =
    employeeData?.employee_company?.id ||
    employeeData?.employee_company ||
    employeeData?.employment_details?.company_id ||
    '';

  const fetchTypedReport = useCallback(
    async (reportType, targetDate) => {
      if (!uiPermissions?.canView) {
        showToast('You do not have permission to view attendance reports', 'danger');
        return;
      }
      const empId = employeeData?.employee_id;
      if (!empId) return;

      const activeDate = targetDate || todayDhaka();
      setAttendanceReportLoading(true);
      try {
        let data;
        if (reportType === 'monthly') {
          data = await employeeDetailAPI.getEmployeeMonthlyReport({
            employeeId: empId,
            month: activeDate.slice(0, 7),
            companyId,
          });
        } else if (reportType === 'weekly') {
          data = await employeeDetailAPI.getEmployeeWeeklyReport({
            employeeId: empId,
            date: activeDate,
            companyId,
          });
        } else {
          data = await employeeDetailAPI.getEmployeeDailyReport({
            employeeId: empId,
            date: activeDate,
            companyId,
          });
        }
        setAttendanceReportData({ ...data, report_type: reportType });
      } catch (err) {
        showToast(
          `Failed to fetch employee ${reportType} report: ${err?.message || ''}`,
          'danger'
        );
      } finally {
        setAttendanceReportLoading(false);
      }
    },
    [uiPermissions?.canView, employeeData?.employee_id, companyId]
  );

  const handleOpenAttendanceReports = useCallback(() => {
    if (!uiPermissions?.canView) {
      showToast('You do not have permission to view attendance reports', 'danger');
      return;
    }
    setShowSelectionModal(true);
  }, [uiPermissions?.canView]);

  const handleSelectReportType = useCallback(
    (reportType, targetDate) => {
      setShowSelectionModal(false);
      if (reportType === 'custom_range') {
        setShowCustomRangeModal(true);
        return;
      }
      setShowReportModal(true);
      fetchTypedReport(reportType, targetDate);
    },
    [fetchTypedReport]
  );

  const handleRefreshReport = useCallback(() => {
    if (!attendanceReportData) return;
    const reportType = attendanceReportData.report_type || 'daily';
    const fallbackDate = todayDhaka();
    const activeDate =
      reportType === 'daily'
        ? attendanceReportData.report_date?.date || fallbackDate
        : reportType === 'weekly'
        ? attendanceReportData.report_period?.week_start || fallbackDate
        : attendanceReportData.report_period?.start_date || fallbackDate;

    fetchTypedReport(reportType, activeDate);
  }, [attendanceReportData, fetchTypedReport]);

  const handleExportAttendanceReport = useCallback(
    async (reportType, format, empId, date) => {
      setAttendanceExportLoading(true);
      try {
        if (format === 'excel') {
          await employeeDetailAPI.exportEmployeeExcel({
            reportType,
            employeeId: empId,
            date,
            companyId,
          });
        } else {
          await employeeDetailAPI.exportEmployeePdf({
            reportType,
            employeeId: empId,
            date,
            companyId,
          });
        }
        showToast(format === 'excel' ? 'Attendance report exported as EXCEL' : 'PDF opened in a new tab.', 'success');
      } catch (err) {
        showToast(err?.message || 'Failed to export attendance report', 'danger');
      } finally {
        setAttendanceExportLoading(false);
      }
    },
    [companyId]
  );

  const handleExportCustomRange = useCallback(
    async ({ startDate, endDate, format }) => {
      const empId = employeeData?.employee_id;
      if (!empId) return;
      setAttendanceExportLoading(true);
      try {
        await employeeDetailAPI.exportEmployeeCustomRange({
          employeeId: empId,
          format,
          startDate,
          endDate,
          companyId,
        });
        showToast(format === 'pdf' ? 'PDF opened in a new tab.' : 'Custom range EXCEL report exported successfully', 'success');
        setShowCustomRangeModal(false);
      } catch (err) {
        showToast(
          `Failed to export custom range ${format.toUpperCase()} report: ${err?.message || ''}`,
          'danger'
        );
      } finally {
        setAttendanceExportLoading(false);
      }
    },
    [employeeData?.employee_id, companyId]
  );

  const handlePayrollExportDownload = useCallback(
    async ({ month, year, format }) => {
      const allowed = format === 'excel' ? uiPermissions?.canExportExcel : uiPermissions?.canExport;
      if (!allowed) {
        showToast(`You do not have permission to export ${format} files`, 'danger');
        return;
      }
      setPayrollExportLoading(true);
      try {
        await employeeDetailAPI.exportPayrollDoc({
          month,
          year,
          company: companyId || '1',
          fileFormat: format,
          employeeId: employeeData?.employee_id,
        });
        showToast(format === 'excel' ? 'Payroll statement exported successfully as EXCEL' : 'PDF opened in a new tab.', 'success');
        setShowPayrollExportModal(false);
      } catch (err) {
        showToast(err?.message || 'Failed to export payroll statement', 'danger');
      } finally {
        setPayrollExportLoading(false);
      }
    },
    [uiPermissions, companyId, employeeData?.employee_id]
  );

  return {
    companyId,
    showPayrollExportModal,
    openPayrollExport: () => setShowPayrollExportModal(true),
    closePayrollExport: () => setShowPayrollExportModal(false),
    payrollExportLoading,
    handlePayrollExportDownload,

    showSelectionModal,
    setShowSelectionModal,
    showReportModal,
    setShowReportModal,
    showCustomRangeModal,
    setShowCustomRangeModal,
    attendanceReportData,
    attendanceReportLoading,
    attendanceExportLoading,
    handleOpenAttendanceReports,
    handleSelectReportType,
    handleRefreshReport,
    handleExportAttendanceReport,
    handleExportCustomRange,
  };
}

export default useEmployeeAttendanceReports;
