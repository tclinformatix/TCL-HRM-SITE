'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Col, Row, Alert, Badge, ListGroup, Form, Modal, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/utils/BaseURL';
import Image from 'next/image';
import { useBranding } from '@/context/BrandingContext';
import { getEmployeeWorkSchedule } from '@/helpers/employeeData';
import EmployeeWorkSchedule from '../../employees/[employeeId]/components/EmployeeWorkSchedule';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import formatTimeHours from '@/utils/formatTimeHours';
import formatTime from '@/utils/formatTime';

const EmployeeDashboardPage = () => {
  const {
    permissions,
    loading: permissionsLoading,
    hasPermission,
    hasAnyPermission,
    isSuperUser
  } = usePagePermissions('analytics', ['view']);

  // ✅ PERMISSIONS: UI permissions object
  const uiPermissions = useMemo(() => ({
    canView: hasPermission('view'),
    isReadOnly: true, // Employee dashboard is view-only
    isSuperUser: isSuperUser
  }), [hasPermission, isSuperUser]);

  // Optimized: Use global branding context instead of heavy profile details
  const {
    user: brandingUser,
    loading: userLoading,
    error: userError
  } = useBranding();

  // Map branding user to the format expected by this page's UI
  const profileData = useMemo(() => brandingUser ? {
    ...brandingUser,
    employee_id: brandingUser.employee_id,
    employee_full_name: brandingUser.full_name,
    employee_photo: brandingUser.profile_photo_url,
    employee_status: 'Active', // Default status for shell data
    employee_company: brandingUser.company?.id || 1, // Fallback to 1 if not provided
  } : null, [brandingUser]);

  // Fallback values for sub-details that aren't needed for IDs
  const designationDetails = profileData?.designation ? { title: profileData.designation } : null;
  const departmentDetails = null;
  const appointmentLocationDetails = null;
  const workingLocationDetails = null;

  const departmentLoading = false;
  const designationLoading = false;
  const appointmentLocationLoading = false;
  const workingLocationLoading = false;
  const hasError = false;

  // State management
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hierarchyData, setHierarchyData] = useState(null);
  const [calendarData, setCalendarData] = useState(null);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedDateEvents, setSelectedDateEvents] = useState([]);
  const [selectedEmployeeDetails, setSelectedEmployeeDetails] = useState(null);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [workScheduleData, setWorkScheduleData] = useState(null);
  const [workScheduleLoading, setWorkScheduleLoading] = useState(false);

  // Add these new states after the existing payrollExportConfig state
  const [availablePayrollRuns, setAvailablePayrollRuns] = useState([]);
  const [selectedPayrollRun, setSelectedPayrollRun] = useState(null);
  const [payrollRunsLoading, setPayrollRunsLoading] = useState(false);
  const [payrollRunsError, setPayrollRunsError] = useState('');

  const [salaryVisible, setSalaryVisible] = useState(false);
  const salaryTimeoutRef = useRef(null);

  // Payroll export states
  const [showPayrollExportModal, setShowPayrollExportModal] = useState(false);
  const [payrollExportLoading, setPayrollExportLoading] = useState(false);
  const [payrollExportError, setPayrollExportError] = useState('');
  const [payrollExportConfig, setPayrollExportConfig] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });

  // NEW: Report states (copied from attendance records page)
  const [showReportSelectionModal, setShowReportSelectionModal] = useState(false);
  const [showEmployeeReportModal, setShowEmployeeReportModal] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState(null);

  // Initialize with current date
  const currentDate = new Date();
  const initialMonth = currentDate.getMonth() + 1;
  const initialYear = currentDate.getFullYear();

  // Separate current filters and pending filters
  const [calendarFilters, setCalendarFilters] = useState({
    month: initialMonth,
    year: initialYear,
    event_types: 'attendance,leaves,holidays,payroll,bonuses'
  });

  // Pending filters for month/year picker
  const [pendingFilters, setPendingFilters] = useState({
    month: initialMonth,
    year: initialYear
  });

  const [hoveredEmployee, setHoveredEmployee] = useState(null);

  // New state for stats and month/year picker
  const [statsData, setStatsData] = useState({
    leave_balance: 15,
    attendance_rate: 98,
    present_days: 20,
    monthly_salary: 0
  });
  const [statsLoading, setStatsLoading] = useState(false);
  const [showMonthYearPicker, setShowMonthYearPicker] = useState(false);

  // API Configuration
  const API_BASE_URL = BaseURL;
  const API_TOKEN = secureTokenManager.getToken('access_token');

  // Add this function after other handlers
  const handleSalaryToggle = () => {
    // Clear any existing timeout
    if (salaryTimeoutRef.current) {
      clearTimeout(salaryTimeoutRef.current);
    }

    // Show salary
    setSalaryVisible(true);

    // Hide after 5 seconds
    salaryTimeoutRef.current = setTimeout(() => {
      setSalaryVisible(false);
    }, 5000);
  };

  // Clean up timeout on component unmount
  useEffect(() => {
    return () => {
      if (salaryTimeoutRef.current) {
        clearTimeout(salaryTimeoutRef.current);
      }
    };
  }, []);

  // NEW: Report API functions (copied and adapted from attendance records page)
  const fetchEmployeeDailyReport = useCallback(async (employeeId, date) => {
    if (!employeeId || !date) {
      console.warn('Missing employee ID or date for daily report');
      return;
    }

    try {
      setReportLoading(true);
      setReportError(null);

      const params = new URLSearchParams({
        date: date,
      });

      const response = await fetch(
        `${API_BASE_URL}/api/service_attendance/attendance-records/my-daily-report/?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Daily report API call failed: ${response.status}`);
      }

      const data = await response.json();
      setReportData({
        ...data,
        report_type: 'daily'
      });

    } catch (error) {
      console.error('Error fetching employee daily report:', error);
      setReportError('Failed to fetch daily report: ' + error.message);
    } finally {
      setReportLoading(false);
    }
  }, [API_BASE_URL, API_TOKEN]);

  const fetchWorkScheduleData = useCallback(async () => {
    if (!profileData?.employee_id) {
      console.warn('No employee ID available for work schedule fetch');
      return;
    }

    try {
      setWorkScheduleLoading(true);
      const scheduleResponse = await getEmployeeWorkSchedule(profileData.employee_id);
      setWorkScheduleData(scheduleResponse);
      console.log('✅ Work schedule data loaded successfully');
    } catch (error) {
      console.error('Error fetching work schedule:', error);
      setWorkScheduleData(null);
    } finally {
      setWorkScheduleLoading(false);
    }
  }, [profileData?.employee_id]);

  const fetchEmployeeWeeklyReport = useCallback(async (employeeId, date) => {
    if (!employeeId || !date) {
      console.warn('Missing employee ID or date for weekly report');
      return;
    }

    try {
      setReportLoading(true);
      setReportError(null);

      const params = new URLSearchParams({
        date: date,
      });

      const response = await fetch(
        `${API_BASE_URL}/api/service_attendance/attendance-records/my-weekly-report/?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Weekly report API call failed: ${response.status}`);
      }

      const data = await response.json();
      setReportData({
        ...data,
        report_type: 'weekly'
      });

    } catch (error) {
      console.error('Error fetching employee weekly report:', error);
      setReportError('Failed to fetch weekly report: ' + error.message);
    } finally {
      setReportLoading(false);
    }
  }, [API_BASE_URL, API_TOKEN]);

  const fetchEmployeeMonthlyReport = useCallback(async (employeeId, month) => {
    if (!employeeId || !month) {
      console.warn('Missing employee ID or month for monthly report');
      return;
    }

    try {
      setReportLoading(true);
      setReportError(null);

      const params = new URLSearchParams({
        month: month, // YYYY-MM format
      });

      const response = await fetch(
        `${API_BASE_URL}/api/service_attendance/attendance-records/my-monthly-report/?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Monthly report API call failed: ${response.status}`);
      }

      const data = await response.json();
      setReportData({
        ...data,
        report_type: 'monthly'
      });

    } catch (error) {
      console.error('Error fetching employee monthly report:', error);
      setReportError('Failed to fetch monthly report: ' + error.message);
    } finally {
      setReportLoading(false);
    }
  }, [API_BASE_URL, API_TOKEN]);


  // Add this function after handlePayrollExportModalClose
  const fetchPayrollRuns = async (month, year) => {
    if (!month || !year) {
      setAvailablePayrollRuns([]);
      setSelectedPayrollRun(null);
      return;
    }

    try {
      setPayrollRunsLoading(true);
      setPayrollRunsError('');

      const params = new URLSearchParams({
        company_id: profileData.employee_company,
        month: month.toString(),
        year: year.toString(),
        is_approved: 'true'
      });

      const response = await fetch(
        `${API_BASE_URL}/api/service_payroll/payroll-runs/fetch-all/?${params.toString()}`,
        {
          headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        setAvailablePayrollRuns(data);
        setSelectedPayrollRun(null); // Reset selection when new runs are fetched

        if (data.length === 0) {
          setPayrollRunsError('No approved payroll runs found for this period');
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        setPayrollRunsError(errorData.error || 'Failed to fetch payroll runs');
        setAvailablePayrollRuns([]);
      }
    } catch (error) {
      console.error('Error fetching payroll runs:', error);
      setPayrollRunsError('Failed to fetch payroll runs. Please try again.');
      setAvailablePayrollRuns([]);
    } finally {
      setPayrollRunsLoading(false);
    }
  };

  // NEW: Report handlers
  const handlePresentDaysClick = useCallback(() => {
    if (!profileData?.employee_id) {
      console.warn('No employee ID available for report');
      return;
    }
    setShowReportSelectionModal(true);
  }, [profileData?.employee_id]);

  const handleReportTypeSelection = useCallback((reportType) => {
    if (!profileData?.employee_id) {
      console.warn('No employee ID available for report');
      return;
    }

    setShowReportSelectionModal(false);

    const today = new Date();
    const currentDate = today.toISOString().split('T')[0];

    // Fetch the appropriate report
    if (reportType === 'daily') {
      fetchEmployeeDailyReport(profileData.employee_id, currentDate);
    } else if (reportType === 'weekly') {
      fetchEmployeeWeeklyReport(profileData.employee_id, currentDate);
    } else if (reportType === 'monthly') {
      const month = currentDate.slice(0, 7); // Extract YYYY-MM
      fetchEmployeeMonthlyReport(profileData.employee_id, month);
    }

    // Open report modal
    setShowEmployeeReportModal(true);
  }, [profileData?.employee_id, fetchEmployeeDailyReport, fetchEmployeeWeeklyReport, fetchEmployeeMonthlyReport]);

  // Helper function to check if date is in future
  const isFutureDate = (month, year) => {
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();

    if (year > currentYear) return true;
    if (year === currentYear && month > currentMonth) return true;
    return false;
  };

  const formatDateToLocal = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handlePayrollExportModalOpen = () => {
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    setShowPayrollExportModal(true);
    setPayrollExportError('');
    setPayrollRunsError('');
    setPayrollExportConfig({
      month: currentMonth,
      year: currentYear
    });

    // Fetch payroll runs for current month/year
    fetchPayrollRuns(currentMonth, currentYear);
  };

  const handlePayrollExportModalClose = () => {
    setShowPayrollExportModal(false);
    setPayrollExportError('');
    setPayrollRunsError('');
    setPayrollExportConfig({
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear()
    });
    setAvailablePayrollRuns([]);
    setSelectedPayrollRun(null);
  };

  const handlePayrollExportDownload = async () => {
    if (!payrollExportConfig.month || !payrollExportConfig.year) {
      setPayrollExportError('Please select both month and year');
      return;
    }

    if (!selectedPayrollRun) {
      setPayrollExportError('Please select a payroll run');
      return;
    }

    if (!profileData?.employee_company) {
      setPayrollExportError('Employee company information is required for export');
      return;
    }

    if (!profileData?.employee_id) {
      setPayrollExportError('Employee ID is required for export');
      return;
    }

    try {
      setPayrollExportLoading(true);
      setPayrollExportError('');

      const queryParams = new URLSearchParams();
      queryParams.append('month', payrollExportConfig.month);
      queryParams.append('year', payrollExportConfig.year);
      queryParams.append('payroll_run_id', selectedPayrollRun.id); // Add payroll_run_id

      const response = await fetch(
        `${API_BASE_URL}/api/service_payroll/payroll-runs/export-my-payroll-doc/?${queryParams.toString()}`,
        {
          headers: {
            'Authorization': `Bearer ${API_TOKEN}`
          }
        }
      );

      if (response.ok) {
        const contentDisposition = response.headers.get('content-disposition');
        let filename = `payroll_statement_${profileData.employee_id}_${payrollExportConfig.month}_${payrollExportConfig.year}.pdf`;

        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
          if (filenameMatch && filenameMatch[1]) {
            filename = filenameMatch[1].replace(/['"]/g, '');
          }
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);

        setShowPayrollExportModal(false);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setPayrollExportError(errorData.error || 'Failed to export payroll statement');
      }
    } catch (error) {
      console.error('Error exporting payroll statement:', error);
      setPayrollExportError('Failed to export payroll statement. Please try again.');
    } finally {
      setPayrollExportLoading(false);
    }
  };

  // Function to fetch stats data (only called on initial load, not on month/year change)
  const fetchStatsData = useCallback(async () => {
    try {
      setStatsLoading(true);
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`
      };

      if (!profileData?.employee_id) {
        console.warn('No employee ID available for stats fetch');
        setStatsLoading(false);
        return;
      }


      const response = await fetch(`${API_BASE_URL}/api/dashboard/employee-dashboard/employee-summary-stats/`, {
        method: 'GET',
        headers: headers
      });

      if (response.ok) {
        const data = await response.json();
        setStatsData({
          leave_balance: data.leave_balance_remaining || 0,
          attendance_rate: data.current_month_attendance?.attendance_rate || 0,
          present_days: data.current_month_attendance?.present_days || 0,
          monthly_salary: data.last_monthly_salary?.net_salary || 0
        });
        console.log('✅ Stats data loaded successfully');
      } else {
        console.error('Failed to fetch stats:', response.status);
      }
    } catch (error) {
      console.error('Error fetching stats data:', error);
    } finally {
      setStatsLoading(false);
    }
  }, [API_BASE_URL, API_TOKEN, profileData?.employee_id]);

  const fetchEmployeeHierarchy = useCallback(async () => {
    try {
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`
      };

      if (!profileData?.employee_id) {
        console.warn('No employee ID available for hierarchy fetch');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/dashboard/employee-dashboard/employee-hierarchy-tree/`, {
        method: 'GET',
        headers: headers
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch hierarchy data: ${response.status}`);
      }

      const data = await response.json();

      if (data && (data.current_employee || data.report_to || data.report_from)) {
        setHierarchyData(data);
        console.log('✅ Hierarchy data loaded successfully');
      } else {
        console.warn('No hierarchy data received');
        setError('No hierarchy data available');
      }
    } catch (error) {
      console.error('Error fetching employee hierarchy:', error);
      setError(error.message);
    }
  }, [API_BASE_URL, API_TOKEN, profileData?.employee_id]);

  const fetchCompanyHolidays = useCallback(async (month, year) => {
    try {
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`
      };

      if (!profileData?.employee_company) {
        console.warn('No company information available for holiday fetch');
        return [];
      }

      const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
      const endDate = new Date(year, month, 0).toISOString().split('T')[0];

      const params = new URLSearchParams({
        start_date: startDate,
        end_date: endDate
      });

      const response = await fetch(
        `${API_BASE_URL}/api/business_company/holidays/company/${profileData.employee_company}/holidays/?${params}`,
        {
          method: 'GET',
          headers: headers
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch holidays: ${response.status}`);
      }

      const data = await response.json();
      return data.holidays || [];
    } catch (error) {
      console.error('Error fetching holidays:', error);
      return [];
    }
  }, [API_BASE_URL, API_TOKEN, profileData?.employee_company]);

  // Function to convert holidays to calendar events format
  const convertHolidaysToCalendarEvents = useCallback((holidays, month, year) => {
    const calendarEvents = {};

    const formatDate = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${day}-${month}-${year}`;
    };

    holidays.forEach(holiday => {
      if (holiday.is_recurring_weekly && holiday.non_working_days) {
        const nonWorkingDays = holiday.non_working_days.split(',').map(day => day.trim().toLowerCase());
        const daysInMonth = new Date(year, month, 0).getDate();

        for (let day = 1; day <= daysInMonth; day++) {
          const date = new Date(year, month - 1, day);
          const dayName = date.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

          if (nonWorkingDays.includes(dayName)) {
            const dateStr = formatDate(date);
            if (!calendarEvents[dateStr]) {
              calendarEvents[dateStr] = [];
            }
            calendarEvents[dateStr].push({
              type: 'holiday',
              name: holiday.name,
              description: holiday.description || 'Weekly recurring holiday',
              recurring_type: 'weekly',
              holiday_id: holiday.id
            });
          }
        }
      } else if (holiday.is_recurring_monthly && holiday.date) {
        const holidayDate = new Date(holiday.date);
        const targetDay = holidayDate.getDate();
        const daysInMonth = new Date(year, month, 0).getDate();

        if (targetDay <= daysInMonth) {
          const date = new Date(year, month - 1, targetDay);
          const dateStr = formatDate(date);

          if (!calendarEvents[dateStr]) {
            calendarEvents[dateStr] = [];
          }
          calendarEvents[dateStr].push({
            type: 'holiday',
            name: holiday.name,
            description: holiday.description || 'Monthly recurring holiday',
            recurring_type: 'monthly',
            holiday_id: holiday.id,
            date: dateStr
          });
        }
      } else if (holiday.is_recurring_yearly && holiday.date) {
        const holidayDate = new Date(holiday.date);
        const targetMonth = holidayDate.getMonth() + 1;
        const targetDay = holidayDate.getDate();

        if (targetMonth === month) {
          const date = new Date(year, month - 1, targetDay);
          const dateStr = formatDate(date);

          if (!calendarEvents[dateStr]) {
            calendarEvents[dateStr] = [];
          }
          calendarEvents[dateStr].push({
            type: 'holiday',
            name: holiday.name,
            description: holiday.description || 'Yearly recurring holiday',
            recurring_type: 'yearly',
            holiday_id: holiday.id,
            date: dateStr
          });
        }
      } else if (holiday.date) {
        const holidayDate = new Date(holiday.date);
        const holidayMonth = holidayDate.getMonth() + 1;
        const holidayYear = holidayDate.getFullYear();

        if (holidayMonth === month && holidayYear === year) {
          const dateStr = formatDate(holidayDate);

          if (!calendarEvents[dateStr]) {
            calendarEvents[dateStr] = [];
          }
          calendarEvents[dateStr].push({
            type: 'holiday',
            name: holiday.name,
            description: holiday.description || 'Holiday',
            recurring_type: 'none',
            holiday_id: holiday.id,
            date: dateStr
          });

          if (holiday.end_date) {
            const endDate = new Date(holiday.end_date);
            const currentDate = new Date(holidayDate);

            while (currentDate <= endDate) {
              const currentDateStr = formatDate(currentDate);
              if (!calendarEvents[currentDateStr]) {
                calendarEvents[currentDateStr] = [];
              }

              if (currentDateStr !== dateStr) {
                calendarEvents[currentDateStr].push({
                  type: 'holiday',
                  name: holiday.name,
                  description: holiday.description || 'Holiday (Multi-day)',
                  recurring_type: 'none',
                  holiday_id: holiday.id,
                  date: currentDateStr,
                  is_multi_day: true
                });
              }

              currentDate.setDate(currentDate.getDate() + 1);
            }
          }
        }
      }
    });

    return calendarEvents;
  }, []);

  const fetchEmployeeCalendar = useCallback(async () => {
    try {
      setCalendarLoading(true);
      setCalendarError(null);

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`
      };

      if (!profileData?.employee_id) {
        console.warn('No employee ID available for calendar fetch');
        setCalendarLoading(false);
        return;
      }

      const params = new URLSearchParams({
        month: calendarFilters.month.toString(),
        year: calendarFilters.year.toString(),
        event_types: calendarFilters.event_types
      });

      const response = await fetch(`${API_BASE_URL}/api/dashboard/employee-dashboard/employee-calendar/?${params}`, {
        method: 'GET',
        headers: headers
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch calendar data: ${response.status}`);
      }

      const data = await response.json();
      setCalendarData(data);
    } catch (error) {
      console.error('Error fetching employee calendar:', error);
      setCalendarError(error.message);
    } finally {
      setCalendarLoading(false);
    }
  }, [API_BASE_URL, API_TOKEN, calendarFilters, profileData?.employee_id]);

  const fetchEmployeeCalendarWithFilters = useCallback(async (filters = null) => {
    try {
      setCalendarLoading(true);
      setCalendarError(null);

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`
      };

      if (!profileData?.employee_id) {
        console.warn('No employee ID available for calendar fetch');
        setCalendarLoading(false);
        return;
      }

      const activeFilters = filters || calendarFilters;

      const [calendarResponse, holidays] = await Promise.all([
        fetch(`${API_BASE_URL}/api/dashboard/employee-dashboard/employee-calendar/?${new URLSearchParams({
          month: activeFilters.month.toString(),
          year: activeFilters.year.toString(),
          event_types: activeFilters.event_types || 'attendance,leaves,holidays,payroll,bonuses'
        })}`, {
          method: 'GET',
          headers: headers
        }),
        fetchCompanyHolidays(activeFilters.month, activeFilters.year)
      ]);

      if (!calendarResponse.ok) {
        throw new Error(`Failed to fetch calendar data: ${calendarResponse.status}`);
      }

      const calendarData = await calendarResponse.json();
      const holidayEvents = convertHolidaysToCalendarEvents(holidays, activeFilters.month, activeFilters.year);

      const mergedEvents = { ...calendarData.calendar_events };

      Object.keys(holidayEvents).forEach(dateStr => {
        if (!mergedEvents[dateStr]) {
          mergedEvents[dateStr] = [];
        }
        mergedEvents[dateStr] = [...mergedEvents[dateStr], ...holidayEvents[dateStr]];
      });

      const updatedCalendarData = {
        ...calendarData,
        calendar_events: mergedEvents,
        holidays_loaded: holidays.length,
        holiday_summary: {
          total_holidays: holidays.length,
          weekly_recurring: holidays.filter(h => h.is_recurring_weekly).length,
          monthly_recurring: holidays.filter(h => h.is_recurring_monthly).length,
          yearly_recurring: holidays.filter(h => h.is_recurring_yearly).length,
          non_recurring: holidays.filter(h => !h.is_recurring_weekly && !h.is_recurring_monthly && !h.is_recurring_yearly).length
        }
      };

      setCalendarData(updatedCalendarData);
    } catch (error) {
      console.error('Error fetching calendar data with holidays:', error);
      setCalendarError(error.message);
    } finally {
      setCalendarLoading(false);
    }
  }, [API_BASE_URL, API_TOKEN, profileData?.employee_id, calendarFilters, fetchCompanyHolidays, convertHolidaysToCalendarEvents]);

  const initialLoadDone = useRef(false);

  useEffect(() => {
    const loadData = async () => {
      if (isInitialLoading || userLoading || initialLoadDone.current || !uiPermissions.canView) {
        return;
      }

      if (profileData && !profileData.employee_id) {
        setLoading(false);
        return;
      }

      if (profileData?.employee_id && !isInitialLoading) {

        initialLoadDone.current = true;
        setIsInitialLoading(true);
        setLoading(true);

        try {
          await Promise.all([
            fetchEmployeeHierarchy(),
            fetchEmployeeCalendarWithFilters(),
            fetchStatsData(),
            fetchWorkScheduleData()
          ]);
        } catch (error) {
          console.error('Error loading initial data:', error);
        } finally {
          setLoading(false);
          setIsInitialLoading(false);
        }
      }
    };

    loadData();
  }, [uiPermissions.canView, userLoading, profileData, isInitialLoading, fetchEmployeeHierarchy, fetchEmployeeCalendarWithFilters, fetchStatsData, fetchWorkScheduleData]);

  const handleRetry = () => {
    if (profileData?.employee_id && !isInitialLoading) {
      console.log('🔄 Retrying data load...');
      initialLoadDone.current = false;
      setIsInitialLoading(false);

      fetchEmployeeHierarchy();
      fetchEmployeeCalendarWithFilters();
      fetchStatsData();
      fetchWorkScheduleData();
    } else {
      console.warn('Cannot retry: No employee ID available or already loading');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadgeVariant = (status) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'success';
      case 'inactive':
        return 'secondary';
      case 'pending':
        return 'warning';
      case 'terminated':
        return 'danger';
      default:
        return 'primary';
    }
  };

  // Calendar functions
  const handleDateSelect = (date) => {
    const dateStr = formatDateToLocal(date);
    const events = calendarData?.calendar_events?.[dateStr] || [];
    setSelectedDate(date);
    setSelectedDateEvents(events);
  };

  const hasEventsOnDate = (date) => {
    const dateStr = formatDateToLocal(date);
    return calendarData?.calendar_events?.[dateStr]?.length > 0;
  };

  const getEventTypeForDate = (date) => {
    const dateStr = formatDateToLocal(date);
    const events = calendarData?.calendar_events?.[dateStr] || [];
    if (events.length === 0) return null;

    const priorities = ['holiday', 'leave', 'salary_payment', 'bonus', 'attendance'];
    for (const priority of priorities) {
      if (events.some(event => event.type === priority)) {
        return priority;
      }
    }
    return events[0].type;
  };

  const goToToday = () => {
    const today = new Date();
    const newFilters = {
      month: today.getMonth() + 1,
      year: today.getFullYear()
    };

    setPendingFilters(newFilters);
    setCalendarFilters(prev => ({ ...prev, ...newFilters }));
    setSelectedDate(today);

    fetchEmployeeCalendarWithFilters(newFilters);
  };

  const applyFilters = () => {
    const newFilters = {
      month: pendingFilters.month,
      year: pendingFilters.year
    };

    setCalendarFilters(prev => ({
      ...prev,
      ...newFilters
    }));

    setShowMonthYearPicker(false);
    fetchEmployeeCalendarWithFilters(newFilters);
  };

  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = currentYear - 5; i <= currentYear + 2; i++) {
      years.push(i);
    }
    return years;
  };

  const generateMonthOptions = () => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    return months.map((month, index) => ({
      name: month,
      value: index + 1
    }));
  };

  // NEW: Enhanced Stat Card Component with click handler for Present Days
  const StatCard = ({ title, value, icon, iconColor, bgColor, trendLabel, isClickable = false, onClick, isSalary = false, salaryVisible = false }) => (
    <Card className="h-100">
      <CardBody style={{ cursor: isClickable ? 'pointer' : 'default' }} onClick={isClickable ? onClick : undefined}>
        <div className="d-flex align-items-center gap-3">
          <div className={`avatar bg-${bgColor} bg-opacity-10 rounded flex-centered`}>
            <IconifyIcon
              icon={icon}
              width={28}
              height={28}
              className={`fs-28 text-${iconColor}`}
            />
          </div>
          <div>
            <h3 className="text-dark fw-bold mb-0">{value}</h3>
            <p className="text-muted mb-0">{title}</p>
            {trendLabel && (
              <small className={`text-${iconColor}`}>{trendLabel}</small>
            )}
            {isClickable && !isSalary && (
              <small className="text-primary d-block">
                <IconifyIcon icon="solar:cursor-broken" className="me-1" />
                Click to view reports
              </small>
            )}
            {/* {isSalary && (
              <small className="text-warning d-block">
                <IconifyIcon icon={salaryVisible ? "solar:eye-broken" : "solar:eye-closed-broken"} className="me-1" />
                {salaryVisible ? "Visible for 5 seconds" : "Click to view"}
              </small>
            )} */}
          </div>
        </div>
        {/* Month/Year Picker Modal */}
        <Modal show={showMonthYearPicker} onHide={() => { }} backdrop="static" centered>
          <Modal.Header>
            <Modal.Title>
              <IconifyIcon icon="solar:calendar-broken" className="me-2" />
              Select Month & Year
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    <IconifyIcon icon="solar:calendar-minimalistic-broken" className="me-1" />
                    Year
                  </label>
                  <select
                    className="form-select"
                    value={pendingFilters.year}
                    onChange={(e) => {
                      const newYear = parseInt(e.target.value);
                      setPendingFilters(prev => ({
                        ...prev,
                        year: newYear
                      }));
                    }}
                  >
                    {generateYearOptions().map(yearOption => (
                      <option key={yearOption} value={yearOption}>{yearOption}</option>
                    ))}
                  </select>
                </div>
              </Col>
              <Col md={6}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    <IconifyIcon icon="solar:calendar-date-broken" className="me-1" />
                    Month
                  </label>
                  <select
                    className="form-select"
                    value={pendingFilters.month}
                    onChange={(e) => setPendingFilters(prev => ({ ...prev, month: parseInt(e.target.value) }))}
                  >
                    {generateMonthOptions().map(({ name, value }) => (
                      <option key={value} value={value}>{name}</option>
                    ))}
                  </select>
                </div>
              </Col>
            </Row>

            <div className="bg-light p-3 rounded">
              <h6 className="text-primary mb-2">
                <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                Selection Preview
              </h6>
              <p className="mb-0 text-muted">
                You are selecting: <strong className="text-dark">
                  {generateMonthOptions().find(m => m.value === pendingFilters.month)?.name} {pendingFilters.year}
                </strong>
              </p>
              <small className="text-muted">
                This will load calendar events for the selected month and year.
              </small>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <AppButton
              variant="outline-secondary"
              onClick={() => {
                setShowMonthYearPicker(false);
                setPendingFilters({
                  month: calendarFilters.month,
                  year: calendarFilters.year
                });
              }}
            >
              <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
              Cancel
            </AppButton>
            <AppButton
              variant="primary"
              onClick={applyFilters}
              disabled={calendarLoading}
            >
              <IconifyIcon icon={calendarLoading ? "solar:refresh-broken" : "solar:check-circle-broken"} className="me-1" />
              {calendarLoading ? 'Loading Calendar...' : 'Apply Changes'}
            </AppButton>
          </Modal.Footer>
        </Modal>
      </CardBody>
    </Card>
  );

  // Custom tile content for react-calendar
  const tileContent = ({ date, view }) => {
    if (view === 'month') {
      const hasEvents = hasEventsOnDate(date);
      const eventType = getEventTypeForDate(date);

      if (hasEvents) {
        const eventColors = {
          holiday: '#dc3545',
          holidays: '#dc3545',
          leaves: '#fd7e14',
          leave: '#fd7e14',
          attendance: '#6f42c1',
          payroll: '#0dcaf0',
          salary_payment: '#0dcaf0',
          bonuses: '#198754',
          bonus: '#198754'
        };

        return (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            position: 'absolute',
            bottom: '2px',
            left: '50%',
            transform: 'translateX(-50%)'
          }}>
            <div style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: eventColors[eventType] || '#6c757d'
            }} />
          </div>
        );
      }
    }
    return null;
  };

  // Custom tile class name for styling
  const tileClassName = ({ date, view }) => {
    if (view === 'month') {
      const classes = [];

      if (hasEventsOnDate(date)) {
        classes.push('has-events');
      }

      const today = new Date();
      if (date.toDateString() === today.toDateString()) {
        classes.push('react-calendar__tile--now');
      }

      return classes.join(' ');
    }
    return null;
  };

  // React Calendar Component with custom styling and future date restrictions
  const ReactCalendarComponent = () => {
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const today = new Date();

    return (
      <div className="react-calendar-wrapper" style={{ position: 'relative' }}>
        <style jsx global>{`
          .react-calendar-wrapper .react-calendar {
            width: 100%;
            border: none;
            font-family: inherit;
          }
          
          .react-calendar-wrapper .react-calendar__navigation {
            display: none;
          }
          
          .react-calendar-wrapper .react-calendar__viewContainer {
            padding: 0;
          }
          
          .react-calendar-wrapper .react-calendar__month-view__weekdays {
            background: #fafafa;
            border-bottom: 1px solid #e0e0e0;
          }
          
          .react-calendar-wrapper .react-calendar__month-view__weekdays__weekday {
            padding: 8px 4px;
            text-align: center;
            font-size: 12px;
            font-weight: 500;
            color: #666;
            text-transform: uppercase;
          }
          
          .react-calendar-wrapper .react-calendar__tile {
            position: relative;
            height: 36px;
            border: none;
            background: transparent;
            font-size: 14px;
            color: #333;
            cursor: pointer;
            transition: all 0.2s ease;
          }
          
          .react-calendar-wrapper .react-calendar__tile:hover {
            background-color: #f5f5f5;
          }
          
          .react-calendar-wrapper .react-calendar__tile--now {
            background-color: #1976d2 !important;
            color: white !important;
            font-weight: 600;
          }
          
          .react-calendar-wrapper .react-calendar__tile--now:hover {
            background-color: #1565c0 !important;
          }
          
          .react-calendar-wrapper .react-calendar__tile--active {
            background-color: #e3f2fd !important;
            color: #1976d2 !important;
            font-weight: 500;
          }
          
          .react-calendar-wrapper .react-calendar__tile.has-events {
            font-weight: 600;
          }
          
          .react-calendar-wrapper .react-calendar__month-view__days__day--neighboringMonth {
            color: #ccc;
          }
          
          .react-calendar-wrapper .react-calendar__tile:disabled {
            background-color: #f8f9fa;
            color: #6c757d;
            cursor: not-allowed;
            opacity: 0.5;
          }
        `}</style>

        {/* Custom Navigation */}
        <div className="d-flex justify-content-between align-items-center p-3 border-bottom bg-light">
          <div className="d-flex align-items-center gap-2">
            <button
              className="btn btn-sm btn-outline-primary"
              onClick={() => setShowMonthYearPicker(true)}
              style={{ minWidth: '180px' }}
            >
              {monthNames[calendarFilters.month - 1]} {calendarFilters.year}
              <IconifyIcon icon="solar:alt-arrow-down-broken" width={12} className="ms-1" />
            </button>
          </div>
          <button
            className="btn btn-sm btn-primary"
            onClick={goToToday}
            type="button"
          >
            Today
          </button>
        </div>

        {/* React Calendar */}
        <Calendar
          value={selectedDate}
          onChange={handleDateSelect}
          activeStartDate={new Date(calendarFilters.year, calendarFilters.month - 1)}
          onActiveStartDateChange={({ activeStartDate }) => {
            if (activeStartDate) {
              const newMonth = activeStartDate.getMonth() + 1;
              const newYear = activeStartDate.getFullYear();

              if (newMonth !== calendarFilters.month || newYear !== calendarFilters.year) {
                const newFilters = {
                  month: newMonth,
                  year: newYear
                };

                setCalendarFilters(prev => ({
                  ...prev,
                  ...newFilters
                }));

                setPendingFilters(newFilters);
                fetchEmployeeCalendarWithFilters(newFilters);
              }
            }
          }}
          tileContent={tileContent}
          tileClassName={tileClassName}
          showNavigation={false}
          showNeighboringMonth={true}
        />

        {/* Legend */}
        <div className="p-3 border-top bg-light">
          <div className="row g-2">
            <div className="col-auto">
              <div className="d-flex align-items-center gap-1">
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#dc3545' }}></div>
                <small>Holiday</small>
              </div>
            </div>
            <div className="col-auto">
              <div className="d-flex align-items-center gap-1">
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#fd7e14' }}></div>
                <small>Leave</small>
              </div>
            </div>
            <div className="col-auto">
              <div className="d-flex align-items-center gap-1">
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#0dcaf0' }}></div>
                <small>Salary</small>
              </div>
            </div>
            <div className="col-auto">
              <div className="d-flex align-items-center gap-1">
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#198754' }}></div>
                <small>Bonus</small>
              </div>
            </div>
            <div className="col-auto">
              <div className="d-flex align-items-center gap-1">
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#6f42c1' }}></div>
                <small>Attendance</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Handle node click
  const handleNodeClick = (employee) => {
    const enhancedEmployee = {
      ...employee,
      hierarchyStructure: window.currentHierarchyStructure
    };
    setSelectedEmployeeDetails(enhancedEmployee);
    setShowEmployeeModal(true);
  };

  // Sketch-style node design
  const renderMinimalNode = (employee, x, y, isCurrentEmp = false) => {
    const cornerRadius = 12;
    const nodeWidth = 200;
    const nodeHeight = 80;

    return (
      <g key={`node-${employee.employee_id}`}>
        <rect
          x={x + 4}
          y={y + 4}
          width={nodeWidth}
          height={nodeHeight}
          rx={cornerRadius}
          ry={cornerRadius}
          fill="rgba(0,0,0,0.1)"
        />

        <rect
          x={x}
          y={y}
          width={nodeWidth}
          height={nodeHeight}
          rx={cornerRadius}
          ry={cornerRadius}
          fill="#ffffff"
          stroke={isCurrentEmp ? "#2563eb" : "#d1d5db"}
          strokeWidth={isCurrentEmp ? "3" : "2"}
          style={{ cursor: 'pointer' }}
          onClick={() => handleNodeClick(employee)}
          className="hierarchy-sketch-node"
        />

        <circle
          cx={x + 35}
          cy={y + nodeHeight / 2}
          r="22"
          fill={isCurrentEmp ? "#dbeafe" : "#f3f4f6"}
          stroke={isCurrentEmp ? "#2563eb" : "#d1d5db"}
          strokeWidth="2"
          style={{ cursor: 'pointer' }}
          onClick={() => handleNodeClick(employee)}
        />

        {employee.employee_photo_url &&
          !employee.employee_photo_url.includes('default.jpg') &&
          employee.employee_photo_url !== null ? (
          <image
            x={x + 13}
            y={y + nodeHeight / 2 - 22}
            width="44"
            height="44"
            xlinkHref={employee.employee_photo_url}
            clipPath={`circle(22px at 22px 22px)`}
            preserveAspectRatio="xMidYMid slice"
            style={{ cursor: 'pointer' }}
            onClick={() => handleNodeClick(employee)}
          />
        ) : (
          <text
            x={x + 35}
            y={y + nodeHeight / 2 + 6}
            textAnchor="middle"
            fontSize="18"
            fill={isCurrentEmp ? "#2563eb" : "#6b7280"}
            style={{ cursor: 'pointer' }}
            onClick={() => handleNodeClick(employee)}
          >
            👤
          </text>
        )}

        <text
          x={x + 70}
          y={y + nodeHeight / 2 - 5}
          textAnchor="start"
          fontSize="14"
          fontWeight="600"
          fill="#111827"
          style={{ cursor: 'pointer' }}
          onClick={() => handleNodeClick(employee)}
        >
          {employee.employee_name && employee.employee_name.length > 18 ?
            employee.employee_name.substring(0, 18) + '...' :
            employee.employee_name || 'Unknown'}
        </text>

        <text
          x={x + 70}
          y={y + nodeHeight / 2 + 12}
          textAnchor="start"
          fontSize="12"
          fill="#6b7280"
          style={{ cursor: 'pointer' }}
          onClick={() => handleNodeClick(employee)}
        >
          {employee.designation && employee.designation.length > 20 ?
            employee.designation.substring(0, 20) + '...' :
            employee.designation || 'N/A'}
        </text>

        {employee.hierarchy_level && (
          <>
            <circle
              cx={x + nodeWidth - 20}
              cy={y + 20}
              r="12"
              fill={isCurrentEmp ? "#2563eb" : "#6b7280"}
              stroke="#ffffff"
              strokeWidth="2"
              style={{ cursor: 'pointer' }}
              onClick={() => handleNodeClick(employee)}
            />
            <text
              x={x + nodeWidth - 20}
              y={y + 25}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#ffffff"
              style={{ cursor: 'pointer' }}
              onClick={() => handleNodeClick(employee)}
            >
              {employee.hierarchy_level}
            </text>
          </>
        )}
      </g>
    );
  };

  // Sketch-style Legend Component
  const MinimalLegend = () => (
    <div className="mb-3 p-3 bg-light rounded-3">
      <div className="row g-3 align-items-center">
        <div className="col-auto">
          <div className="d-flex align-items-center gap-2">
            <svg width="30" height="14">
              <line x1="0" y1="7" x2="22" y2="7" stroke="#ef4444" strokeWidth="2" />
              <polygon points="22 7, 17 4, 17 10" fill="#ef4444" />
            </svg>
            <small className="fw-medium text-muted">I Report To</small>
          </div>
        </div>
        <div className="col-auto">
          <div className="d-flex align-items-center gap-2">
            <svg width="30" height="14">
              <line x1="0" y1="7" x2="22" y2="7" stroke="#10b981" strokeWidth="2" />
              <polygon points="22 7, 17 4, 17 10" fill="#10b981" />
            </svg>
            <small className="fw-medium text-muted">Reports To Me</small>
          </div>
        </div>
        <div className="col-auto">
          <div className="d-flex align-items-center gap-2">
            <div
              style={{
                width: '24px',
                height: '4px',
                borderRadius: '2px',
                backgroundColor: '#2563eb'
              }}
            />
            <small className="fw-medium text-muted">Current User (You)</small>
          </div>
        </div>
        <div className="col-auto">
          <div className="d-flex align-items-center gap-2">
            <div
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                backgroundColor: '#6b7280',
                color: 'white',
                fontSize: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold'
              }}
            >
              L
            </div>
            <small className="fw-medium text-muted">Hierarchy Level</small>
          </div>
        </div>
        <div className="col-auto ms-auto">
          <small className="text-muted">
            <IconifyIcon icon="solar:cursor-broken" className="me-1" />
            Click anywhere on a node to view details
          </small>
        </div>
      </div>
    </div>
  );

  // Enhanced Organization Hierarchy with Minimal Nodes
  const HierarchyNodes = () => {
    if (!hierarchyData) {
      return (
        <div className="text-center py-5">
          <div className="spinner-border text-primary mb-3" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <h6 className="text-muted">Loading Hierarchy...</h6>
        </div>
      );
    }

    // Build hierarchy structure from the API response
    const buildHierarchyStructure = () => {
      const currentEmployee = hierarchyData.current_employee;
      const managers = hierarchyData.report_to || [];
      const subordinates = hierarchyData.report_from || [];

      const allEmployees = new Map();
      const reportingRelationships = [];
      const directManagerMap = new Map();

      const processSubordinates = (subordinateArray, managerId) => {
        subordinateArray.forEach(subordinate => {
          directManagerMap.set(subordinate.employee_id, managerId);

          allEmployees.set(subordinate.employee_id, {
            ...subordinate,
            relationship_type: 'manages',
            level_from_target: subordinate.hierarchy_level || 1,
            employee_name: subordinate.employee_full_name || 'Unknown',
            employee_photo_url: subordinate.employee_photo,
            is_current_employee: false,
            company: subordinate.employee_company,
            designation: subordinate.designation || 'N/A',
            department: subordinate.department || 'N/A',
            direct_manager_id: managerId
          });

          reportingRelationships.push({
            from: subordinate.employee_id,      // Arrow FROM subordinate  
            to: managerId                       // TO their manager
          });

          if (subordinate.report_from && subordinate.report_from.length > 0) {
            processSubordinates(subordinate.report_from, subordinate.employee_id);
          }
        });
      };

      processSubordinates(subordinates, currentEmployee.employee_id);

      const processedManagers = managers.map(manager => ({
        ...manager,
        relationship_type: 'reports_to',
        level_from_target: -(manager?.hierarchy_level || 1),
        employee_name: manager?.employee_full_name || 'Unknown',
        employee_photo_url: manager?.employee_photo,
        is_current_employee: false,
        company: manager?.employee_company,
        designation: manager?.designation || 'N/A',
        department: manager?.department || 'N/A',
        direct_manager_id: null
      }));

      processedManagers.forEach(manager => {
        allEmployees.set(manager.employee_id, manager);
        reportingRelationships.push({
          from: currentEmployee.employee_id,
          to: manager.employee_id
        });
      });

      const processedCurrentEmployee = {
        ...currentEmployee,
        employee_name: currentEmployee.employee_full_name || 'Unknown',
        employee_photo_url: currentEmployee.employee_photo,
        is_current_employee: true,
        level_from_target: 0,
        company: currentEmployee.employee_company,
        designation: currentEmployee.designation || 'N/A',
        department: currentEmployee.department || 'N/A',
        direct_manager_id: null
      };

      allEmployees.set(currentEmployee.employee_id, processedCurrentEmployee);

      const allSubordinates = Array.from(allEmployees.values()).filter(emp => emp.relationship_type === 'manages');

      return {
        currentEmployee: processedCurrentEmployee,
        managers: processedManagers.sort((a, b) => Math.abs(b.level_from_target) - Math.abs(a.level_from_target)),
        subordinates: allSubordinates.sort((a, b) => a.level_from_target - b.level_from_target),
        peers: [],
        allConnectedEmployees: [...processedManagers, ...allSubordinates],
        allEmployees: allEmployees,
        reportingRelationships: reportingRelationships,
        directManagerMap: directManagerMap
      };
    };

    const hierarchyStructure = buildHierarchyStructure();

    // Grid-based positioning for better distribution
    const centerX = 400;
    const centerY = 300;
    const nodeWidth = 200;
    const nodeHeight = 80;
    const horizontalSpacing = 280; // Increased spacing between nodes horizontally
    const verticalSpacing = 160;   // Increased spacing between levels vertically

    const positions = new Map();

    // Position current employee at center
    if (hierarchyStructure.currentEmployee) {
      positions.set(hierarchyStructure.currentEmployee.employee_id, {
        x: centerX - nodeWidth / 2,
        y: centerY - nodeHeight / 2,
        level: 0
      });
    }

    // Position managers above in a row with equal distribution
    if (hierarchyStructure.managers.length > 0) {
      const managersCount = hierarchyStructure.managers.length;

      if (managersCount === 1) {
        // Single manager directly above
        const x = centerX - nodeWidth / 2;
        const y = centerY - verticalSpacing - nodeHeight / 2;
        positions.set(hierarchyStructure.managers[0].employee_id, { x, y, level: -1 });
      } else {
        // Multiple managers distributed equally
        const totalWidth = (managersCount - 1) * horizontalSpacing;
        const startX = centerX - totalWidth / 2;

        hierarchyStructure.managers.forEach((manager, index) => {
          const x = startX + (index * horizontalSpacing) - nodeWidth / 2;
          const y = centerY - verticalSpacing - nodeHeight / 2;

          positions.set(manager.employee_id, {
            x,
            y,
            level: manager.level_from_target
          });
        });
      }
    }

    // Position subordinates below in rows by level with equal distribution
    const subordinatesByLevel = {};
    hierarchyStructure.subordinates.forEach(subordinate => {
      const level = subordinate.hierarchy_level || 1;
      if (!subordinatesByLevel[level]) {
        subordinatesByLevel[level] = [];
      }
      subordinatesByLevel[level].push(subordinate);
    });

    Object.keys(subordinatesByLevel).forEach(levelKey => {
      const level = parseInt(levelKey);
      const subordinatesAtLevel = subordinatesByLevel[level];
      const subordinatesCount = subordinatesAtLevel.length;

      if (subordinatesCount === 1) {
        // Single subordinate directly below
        const x = centerX - nodeWidth / 2;
        const y = centerY + (level * verticalSpacing) - nodeHeight / 2;
        positions.set(subordinatesAtLevel[0].employee_id, { x, y, level });
      } else {
        // Multiple subordinates distributed equally
        const totalWidth = (subordinatesCount - 1) * horizontalSpacing;
        const startX = centerX - totalWidth / 2;
        const y = centerY + (level * verticalSpacing) - nodeHeight / 2;

        subordinatesAtLevel.forEach((subordinate, index) => {
          const x = startX + (index * horizontalSpacing) - nodeWidth / 2;

          positions.set(subordinate.employee_id, {
            x,
            y,
            level: subordinate.level_from_target
          });
        });
      }
    });

    // Enhanced arrow rendering with stepped lines
    const renderMinimalArrow = (fromEmployeeId, toEmployeeId) => {
      const fromPos = positions.get(fromEmployeeId);
      const toPos = positions.get(toEmployeeId);

      if (!fromPos || !toPos) return null;

      const fromEmployee = hierarchyStructure.allEmployees.get(fromEmployeeId);
      const toEmployee = hierarchyStructure.allEmployees.get(toEmployeeId);

      if (!fromEmployee || !toEmployee) return null;

      const fromCenterX = fromPos.x + nodeWidth / 2;
      const fromCenterY = fromPos.y + nodeHeight / 2;
      const toCenterX = toPos.x + nodeWidth / 2;
      const toCenterY = toPos.y + nodeHeight / 2;

      // Determine if this is upward (to manager) or downward (to subordinate) connection
      const isUpward = fromEmployee.relationship_type === 'manages' ||
        (fromEmployee.is_current_employee && toEmployee.relationship_type === 'reports_to');

      // Always use green for manages relationships, red for reports_to relationships
      const arrowColor = (fromEmployee.relationship_type === 'manages' ||
        toEmployee.relationship_type === 'manages') ? "#10b981" : "#ef4444";

      // Calculate connection points on node edges
      let startX, startY, endX, endY;

      if (isUpward) {
        // Connection going upward (subordinate to manager)
        startX = fromCenterX;
        startY = fromPos.y; // Top edge of source node
        endX = toCenterX;
        endY = toPos.y + nodeHeight; // Bottom edge of target node
      } else {
        // Connection going downward (manager to subordinate)  
        startX = fromCenterX;
        startY = fromPos.y + nodeHeight; // Bottom edge of source node
        endX = toCenterX;
        endY = toPos.y; // Top edge of target node
      }

      // Create org chart style stepped connection
      const verticalOffset = 50; // Distance for vertical segments

      let pathData;

      if (isUpward) {
        // For upward connections: vertical up -> horizontal -> vertical up
        const midY = startY - verticalOffset;
        pathData = `M ${startX} ${startY} L ${startX} ${midY} L ${endX} ${midY} L ${endX} ${endY}`;
      } else {
        // For downward connections: vertical down -> horizontal -> vertical down
        const midY = startY + verticalOffset;
        pathData = `M ${startX} ${startY} L ${startX} ${midY} L ${endX} ${midY} L ${endX} ${endY}`;
      }

      return (
        <g key={`arrow-${fromEmployeeId}-${toEmployeeId}`}>
          <defs>
            <marker
              id={`arrowhead-${fromEmployeeId}-${toEmployeeId}`}
              markerWidth="8"
              markerHeight="6"
              refX="7"
              refY="3"
              orient="auto"
            >
              <polygon
                points="0 0, 8 3, 0 6"
                fill={arrowColor}
              />
            </marker>
          </defs>

          <path
            d={pathData}
            stroke={arrowColor}
            strokeWidth="2.5"
            fill="none"
            markerEnd={`url(#arrowhead-${fromEmployeeId}-${toEmployeeId})`}
            opacity="0.9"
          />
        </g>
      );
    };

    // Calculate SVG dimensions with increased padding
    const allPositions = Array.from(positions.values());
    const minX = Math.min(...allPositions.map(p => p.x)) - 150;
    const maxX = Math.max(...allPositions.map(p => p.x + nodeWidth)) + 150;
    const minY = Math.min(...allPositions.map(p => p.y)) - 150;
    const maxY = Math.max(...allPositions.map(p => p.y + nodeHeight)) + 150;

    const svgWidth = maxX - minX;
    const svgHeight = maxY - minY;

    return (
      <div style={{ position: 'relative' }}>
        <MinimalLegend />

        <Card className="border-0" style={{
          overflowX: 'auto',
          overflowY: 'auto',
          maxHeight: '700px'
        }}>
          <CardBody className="p-3">
            <svg
              width={svgWidth}
              height={svgHeight}
              viewBox={`${minX} ${minY} ${svgWidth} ${svgHeight}`}
              style={{ minWidth: '900px', minHeight: '600px' }}
            >
              {/* Render arrows first (so they appear behind nodes) */}
              {hierarchyStructure.reportingRelationships.map(relationship =>
                renderMinimalArrow(relationship.from, relationship.to)
              )}

              {/* Render all connected employees */}
              {hierarchyStructure.allConnectedEmployees.map(employee => {
                const pos = positions.get(employee.employee_id);
                return pos ? renderMinimalNode(employee, pos.x, pos.y, false) : null;
              })}

              {/* Render current employee last (so it appears on top) */}
              {hierarchyStructure.currentEmployee && (() => {
                const pos = positions.get(hierarchyStructure.currentEmployee.employee_id);
                return pos ? renderMinimalNode(hierarchyStructure.currentEmployee, pos.x, pos.y, true) : null;
              })()}
            </svg>
          </CardBody>
        </Card>

        {/* Statistics Summary */}
        <div className="mt-3">
          <Card className="bg-light border-0">
            <CardBody className="p-3">
              <div className="row g-3 text-center">
                <div className="col-md-3">
                  <h6 className="text-danger mb-1">{hierarchyStructure.managers.length}</h6>
                  <small className="text-muted">I Report To</small>
                </div>
                <div className="col-md-3">
                  <h6 className="text-success mb-1">{hierarchyStructure.subordinates.length}</h6>
                  <small className="text-muted">Total Team Members Reports to Me</small>
                </div>
                <div className="col-md-3">
                  <h6 className="text-info mb-1">{hierarchyStructure.allConnectedEmployees.length + 1}</h6>
                  <small className="text-muted">Total Visible</small>
                </div>
                <div className="col-md-3">
                  <h6 className="text-primary mb-1">
                    {hierarchyStructure.subordinates.length > 0 ?
                      Math.max(...hierarchyStructure.subordinates.map(s => s.hierarchy_level || 1)) : 0}
                  </h6>
                  <small className="text-muted">Max Depth Level</small>
                </div>
              </div>

              {/* Team Structure Breakdown */}
              {hierarchyStructure.subordinates.length > 0 && (
                <div className="mt-3 pt-3 border-top">
                  <small className="text-muted fw-semibold">Team Structure:</small>
                  <div className="row g-2 mt-1">
                    {Object.entries(
                      hierarchyStructure.subordinates.reduce((acc, sub) => {
                        const level = sub.hierarchy_level || 1;
                        acc[level] = (acc[level] || 0) + 1;
                        return acc;
                      }, {})
                    ).map(([level, count]) => (
                      <div key={level} className="col-auto">
                        <small className="badge bg-secondary">
                          Level {level}: {count} member{count > 1 ? 's' : ''}
                        </small>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    );
  };

  const EmployeeDetailsModal = () => {
    if (!selectedEmployeeDetails) return null;

    const getDirectManagerInfo = () => {
      if (!selectedEmployeeDetails.direct_manager_id) return null;

      const managerId = selectedEmployeeDetails.direct_manager_id;

      if (managerId === profileData?.employee_id) {
        return {
          employee_name: 'You',
          employee_id: profileData?.employee_id,
          is_current_employee: true
        };
      }

      if (hierarchyData?.current_employee?.employee_id === managerId) {
        return {
          employee_name: 'You',
          employee_id: hierarchyData.current_employee.employee_id,
          is_current_employee: true
        };
      }

      const findManager = (subordinates) => {
        for (const sub of subordinates) {
          if (sub.employee_id === managerId) {
            return {
              employee_name: sub.employee_full_name,
              employee_id: sub.employee_id,
              is_current_employee: false
            };
          }
          if (sub.report_from && sub.report_from.length > 0) {
            const found = findManager(sub.report_from);
            if (found) return found;
          }
        }
        return null;
      };

      return findManager(hierarchyData?.report_from || []);
    };

    const directManager = getDirectManagerInfo();

    const getRelationshipText = () => {
      if (selectedEmployeeDetails.is_current_employee) {
        return 'This is You';
      }

      if (selectedEmployeeDetails.relationship_type === 'reports_to') {
        return 'You Report To This Person';
      }

      if (selectedEmployeeDetails.relationship_type === 'manages') {
        if (directManager) {
          if (directManager.is_current_employee) {
            return 'This Person Reports To You';
          } else {
            return `This Person Reports To ${directManager.employee_name}`;
          }
        } else {
          return 'This Person Reports To You';
        }
      }

      return 'Peer/Colleague';
    };

    const getRelationshipBadgeColor = () => {
      if (selectedEmployeeDetails.is_current_employee) return 'primary';
      if (selectedEmployeeDetails.relationship_type === 'reports_to') return 'danger';
      if (selectedEmployeeDetails.relationship_type === 'manages') {
        if (directManager && !directManager.is_current_employee) {
          return 'warning';
        }
        return 'success';
      }
      return 'info';
    };

    return (
      <Modal
        show={showEmployeeModal}
        onHide={() => setShowEmployeeModal(false)}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            <IconifyIcon icon="solar:user-id-broken" className="me-2" />
            Employee Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row>
            <Col md={4} className="text-center">
              <div className="mb-3">
                {selectedEmployeeDetails.employee_photo_url &&
                  !selectedEmployeeDetails.employee_photo_url.includes('default.jpg') &&
                  selectedEmployeeDetails.employee_photo_url !== null ? (
                  <Image
                    src={selectedEmployeeDetails.employee_photo_url}
                    alt={selectedEmployeeDetails.employee_name}
                    width={120}
                    height={120}
                    className="rounded-circle"
                    style={{ objectFit: 'cover' }}
                  />
                ) : (
                  <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle mx-auto flex-centered">
                    <IconifyIcon icon="solar:user-broken" className="text-primary fs-1" />
                  </div>
                )}
              </div>
              <h5 className="fw-bold">{selectedEmployeeDetails.employee_name}</h5>
              {selectedEmployeeDetails.is_current_employee && (
                <Badge bg="primary" className="mb-2">This is You</Badge>
              )}
              <p className="text-muted mb-0">{selectedEmployeeDetails.employee_id}</p>
            </Col>

            <Col md={8}>
              <Row className="g-3">
                <Col sm={6}>
                  <div className="d-flex align-items-center mb-2">
                    <IconifyIcon icon="solar:case-minimalistic-broken" className="text-primary me-2" />
                    <strong>Designation</strong>
                  </div>
                  <p className="text-muted mb-0">{selectedEmployeeDetails.designation || 'N/A'}</p>
                </Col>

                <Col sm={6}>
                  <div className="d-flex align-items-center mb-2">
                    <IconifyIcon icon="solar:buildings-broken" className="text-primary me-2" />
                    <strong>Department</strong>
                  </div>
                  <p className="text-muted mb-0">{selectedEmployeeDetails.department || 'N/A'}</p>
                </Col>

                <Col sm={6}>
                  <div className="d-flex align-items-center mb-2">
                    <IconifyIcon icon="solar:building-broken" className="text-primary me-2" />
                    <strong>Company</strong>
                  </div>
                  <p className="text-muted mb-0">{selectedEmployeeDetails.company || 'N/A'}</p>
                </Col>

                <Col sm={6}>
                  <div className="d-flex align-items-center mb-2">
                    <IconifyIcon icon="solar:shield-check-broken" className="text-primary me-2" />
                    <strong>Status</strong>
                  </div>
                  <Badge bg={getStatusBadgeVariant(selectedEmployeeDetails.status)}>
                    {selectedEmployeeDetails.status}
                  </Badge>
                </Col>

                <Col sm={6}>
                  <div className="d-flex align-items-center mb-2">
                    <IconifyIcon icon="solar:hierarchy-square-2-broken" className="text-primary me-2" />
                    <strong>Hierarchy Level</strong>
                  </div>
                  <p className="text-muted mb-0">Level {selectedEmployeeDetails.hierarchy_level || 'N/A'}</p>
                </Col>

                {directManager && !selectedEmployeeDetails.is_current_employee && (
                  <Col sm={6}>
                    <div className="d-flex align-items-center mb-2">
                      <IconifyIcon icon="solar:user-speak-broken" className="text-primary me-2" />
                      <strong>Direct Manager</strong>
                    </div>
                    <p className="text-muted mb-0">
                      {directManager.is_current_employee ? 'You' : directManager.employee_name}
                    </p>
                  </Col>
                )}
              </Row>

              <hr className="my-3" />
              <div className="text-center">
                <h6 className="text-muted mb-2">Relationship to You</h6>
                <Badge
                  bg={getRelationshipBadgeColor()}
                  className="fs-6 px-3 py-2"
                >
                  {getRelationshipText()}
                </Badge>
              </div>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="secondary" onClick={() => setShowEmployeeModal(false)}>
            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
            Close
          </AppButton>
        </Modal.Footer>
      </Modal>
    );
  };

  // Calendar Event Component
  const CalendarEventBadge = ({ event }) => {
    const getEventColor = (type) => {
      const colors = {
        attendance: 'success',
        leaves: 'warning',
        leave: 'warning',
        holidays: 'danger',
        holiday: 'danger',
        payroll: 'info',
        salary_payment: 'info',
        bonuses: 'primary',
        bonus: 'primary',
        overtime: 'secondary'
      };
      return colors[type] || 'secondary';
    };

    const getEventIcon = (type) => {
      const icons = {
        attendance: 'solar:user-check-broken',
        leaves: 'solar:calendar-remove-broken',
        leave: 'solar:calendar-remove-broken',
        holidays: 'solar:calendar-date-broken',
        holiday: 'solar:calendar-date-broken',
        payroll: 'solar:card-broken',
        salary_payment: 'solar:card-broken',
        bonuses: 'solar:gift-broken',
        bonus: 'solar:gift-broken',
        overtime: 'solar:clock-circle-broken'
      };
      return icons[type] || 'solar:calendar-broken';
    };

    const renderEventContent = () => {
      switch (event.type) {
        case 'holiday':
        case 'holidays':
          return (
            <>
              <small className="fw-semibold">{event.name || 'Holiday'}</small>
              {event.description && (
                <div><small className="text-muted">{event.description}</small></div>
              )}
              {event.recurring_type && event.recurring_type !== 'none' && (
                <div>
                  <small className="text-info">
                    {event.recurring_type === 'weekly' && 'Weekly'}
                    {event.recurring_type === 'monthly' && 'Monthly'}
                    {event.recurring_type === 'yearly' && 'Yearly'}
                    {event.recurring_type !== 'none' && ' Recurring'}
                  </small>
                </div>
              )}
              {event.is_multi_day && (
                <div><small className="text-warning">Multi-day holiday</small></div>
              )}
            </>
          );

        case 'attendance':
          return (
            <>
              <small className="fw-semibold">
                {event.status === 'present' ? 'Present' :
                  event.status === 'absent' ? 'Absent' :
                    event.status === 'late' ? 'Late' : 'Attendance'}
              </small>
              {event.check_in_time && (
                <div>
                  <small className="text-muted">
                    In: {formatTime(event.check_in_time)}
                    {event.check_out_time && ` | Out: ${formatTime(event.check_out_time)}`}
                  </small>
                </div>
              )}
              {event.work_hours && (
                <div>
                  <small className="text-info">
                    Work Hours: {formatTimeHours(event.work_hours)}
                    {event.overtime_hours > 0 && ` | OT: ${formatTimeHours(event.overtime_hours)}`}
                  </small>
                </div>
              )}
              {event.notes && (
                <div><small className="text-muted">{event.notes}</small></div>
              )}
            </>
          );

        case 'leaves':
        case 'leave':
          return (
            <>
              <small className="fw-semibold">{event.leave_type || 'Leave'}</small>
              {event.status && (
                <div><small className="text-muted">Status: {event.status}</small></div>
              )}
              {event.reason && (
                <div><small className="text-muted">{event.reason}</small></div>
              )}
              {event.days_count && (
                <div><small className="text-info">{event.days_count} day(s)</small></div>
              )}
            </>
          );

        case 'payroll':
        case 'salary_payment':
          return (
            <>
              <small className="fw-semibold">Salary Payment</small>
              {event.net_salary && (
                <div><small className="text-success">৳{event.net_salary.toLocaleString()}</small></div>
              )}
              {event.gross_salary && (
                <div><small className="text-muted">Gross: ৳{event.gross_salary.toLocaleString()}</small></div>
              )}
              {event.payment_date && (
                <div><small className="text-muted">Date: {event.payment_date}</small></div>
              )}
            </>
          );

        case 'bonuses':
        case 'bonus':
          return (
            <>
              <small className="fw-semibold">Bonus Payment</small>
              {event.amount && (
                <div><small className="text-success">৳{event.amount.toLocaleString()}</small></div>
              )}
              {event.bonus_type && (
                <div><small className="text-muted">{event.bonus_type}</small></div>
              )}
            </>
          );

        default:
          return (
            <small className="fw-semibold">{event.type || 'Event'}</small>
          );
      }
    };

    return (
      <div className={`d-flex align-items-center p-2 border rounded mb-2 bg-${getEventColor(event.type)} bg-opacity-10`}>
        <IconifyIcon
          icon={getEventIcon(event.type)}
          className={`text-${getEventColor(event.type)} me-2`}
        />
        <div className="flex-grow-1">
          {renderEventContent()}
        </div>
      </div>
    );
  };

  // NEW: Utility function to get status badge color (copied from attendance records)
  const getStatusColor = useCallback((status) => {
    if (!status) return 'light';
    const colors = {
      'present': 'success',
      'absent': 'danger',
      'late': 'warning',
      'half day': 'info',
      'on leave': 'secondary',
      'exchanged leave': 'primary',
      'holiday': 'primary',
      'weekend': 'dark',
      'no_record': 'light'
    };
    return colors[status.toLowerCase()] || 'light';
  }, []);

  // NEW: Chart function for employee attendance (copied from attendance records)
  const getEmployeeAttendanceChart = useCallback((data) => {
    try {
      if (!data || !data.summary) {
        return {
          data: {
            labels: ['Present', 'Late', 'Absent'],
            datasets: [{
              label: 'Days',
              data: [0, 0, 0],
              backgroundColor: ['#28a745', '#ffc107', '#dc3545']
            }]
          },
          options: {
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } }
          }
        };
      }

      const summary = data.summary;
      const presentDays = summary.present_days || 0;
      const lateDays = summary.late_days || 0;
      const absentDays = summary.absent_days || 0;

      return {
        data: {
          labels: ['Present Days', 'Late Days', 'Absent Days'],
          datasets: [{
            label: 'Days',
            data: [presentDays, lateDays, absentDays],
            backgroundColor: [
              'rgba(40, 167, 69, 0.8)',
              'rgba(255, 193, 7, 0.8)',
              'rgba(220, 53, 69, 0.8)'
            ],
            borderColor: [
              '#28a745',
              '#ffc107',
              '#dc3545'
            ],
            borderWidth: 2,
            borderRadius: 8,
            borderSkipped: false,
          }]
        },
        options: {
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function (context) {
                  const value = context.parsed.y;
                  return `${context.label}: ${value.toFixed(0)} day${value !== 1 ? 's' : ''}`;
                }
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                stepSize: 1,
                callback: function (value) {
                  return Number.isInteger(value) ? value.toFixed(0) : '';
                }
              },
              title: {
                display: true,
                text: 'Number of Days',
                font: { size: 14, weight: 'bold' }
              }
            },
            x: {
              ticks: { font: { size: 12 } }
            }
          },
          animation: {
            duration: 1000,
            easing: 'easeInOutQuart'
          }
        }
      };
    } catch (error) {
      return {
        data: {
          labels: ['Present', 'Late', 'Absent'],
          datasets: [{
            label: 'Days',
            data: [0, 0, 0],
            backgroundColor: ['#28a745', '#ffc107', '#dc3545']
          }]
        },
        options: {
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } }
        }
      };
    }
  }, []);

  if (permissionsLoading) {
    return (
      <>
        <PageTitle title="Employee Dashboard" />
        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="text-center py-5">
                <Alert variant="info" className="d-flex align-items-center justify-content-center">
                  <div className="spinner-border spinner-border-sm me-2" role="status" />
                  Checking permissions...
                </Alert>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    );
  }

  if (userLoading || loading) {
    return (
      <>
        <PageTitle title="Employee Dashboard" />
        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="text-center py-5">
                <div className="d-flex justify-content-center align-items-center">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <span className="ms-2">Loading dashboard...</span>
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    );
  }

  if (profileData && !profileData.employee_id) {
    return (
      <>
        <PageTitle title="Employee Dashboard" />
        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="text-center py-5">
                <div className="mb-4">
                  <IconifyIcon
                    icon="solar:user-block-broken"
                    className="text-warning mb-3"
                    style={{ fontSize: '4rem' }}
                  />
                  <h4 className="text-warning mb-3">Employee Stats Unavailable</h4>
                  <p className="text-muted mb-4">
                    You are logged in as an admin user. Employee dashboard features are only available for employee accounts.
                  </p>
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    );
  }

  if (hasError || userError) {
    return (
      <>
        <PageTitle title="Employee Dashboard" />
        <Alert variant="danger" className="m-4">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
          {userError || 'Error loading dashboard data'}
          <AppButton variant="outline-danger" size="sm" className="ms-2" onClick={handleRetry}>
            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
            Try Again
          </AppButton>
        </Alert>
      </>
    );
  }

  return (
    <PageAccessGuard featureName="analytics" requiredAction="view">
      <>
        <PageTitle title="Employee Dashboard" />

        {/* Enhanced Welcome Section using profile data */}
        <Card className="mb-3">
          <CardBody>
            <Row className="align-items-center">
              <Col md={2}>
                <div className="avatar-lg bg-primary bg-opacity-10 rounded flex-centered">
                  {profileData?.employee_photo && profileData.employee_photo !== 'null' ? (
                    <Image
                      src={profileData.employee_photo}
                      alt={profileData.employee_full_name}
                      className="avatar-lg rounded"
                      width={64}
                      height={64}
                      style={{ objectFit: 'cover' }}
                    />
                  ) : (
                    <IconifyIcon icon="solar:user-broken" className="text-primary fs-2" />
                  )}
                </div>
              </Col>
              <Col md={8}>
                <h4 className="mb-1">Welcome back, {profileData?.employee_full_name}!</h4>
                <p className="text-muted mb-2">
                  <IconifyIcon icon="solar:id-card-broken" className="me-1" />
                  {profileData?.employee_id}
                  {designationDetails && (
                    <>
                      <span className="mx-2">•</span>
                      <IconifyIcon icon="solar:case-minimalistic-broken" className="me-1" />
                      {designationLoading ? 'Loading...' : designationDetails.title}
                    </>
                  )}
                  {departmentDetails && (
                    <>
                      <span className="mx-2">•</span>
                      <IconifyIcon icon="solar:buildings-broken" className="me-1" />
                      {departmentLoading ? 'Loading...' : departmentDetails.name}
                    </>
                  )}
                </p>
                <div className="d-flex gap-2">
                  <Badge bg={getStatusBadgeVariant(profileData?.employee_status)}>
                    {profileData?.employee_status || 'Active'}
                  </Badge>
                  {designationDetails?.is_management && (
                    <Badge bg="info">Management</Badge>
                  )}
                  {designationDetails?.is_executive && (
                    <Badge bg="success">Executive</Badge>
                  )}
                </div>
              </Col>
              <Col md={2}>
                <div className="d-grid">
                  <AppButton
                    variant="outline-warning"
                    size="sm"
                    onClick={handlePayrollExportModalOpen}
                    disabled={payrollExportLoading}
                  >
                    <IconifyIcon icon="solar:document-broken" className="me-1" />
                    {payrollExportLoading ? 'Exporting...' : 'Export Payroll Statement'}
                  </AppButton>
                </div>
              </Col>
            </Row>
          </CardBody>
        </Card>

        {/* Quick Stats - Enhanced Present Days card to be clickable */}
        <Row className="mb-3">
          <Col md={3} sm={6}>
            <StatCard
              title="Leave Balance"
              value={statsLoading ? 'Loading...' : `${statsData.leave_balance} days`}
              icon="solar:calendar-broken"
              iconColor="success"
              bgColor="success"
              trendLabel="remaining this year"
            />
          </Col>
          <Col md={3} sm={6}>
            <StatCard
              title="Attendance Rate"
              value={statsLoading ? 'Loading...' : `${statsData.attendance_rate}%`}
              icon="solar:user-check-broken"
              iconColor="primary"
              bgColor="primary"
              trendLabel="this month"
            />
          </Col>
          <Col md={3} sm={6}>
            {/* NEW: Make Present Days clickable */}
            <StatCard
              title="Present Days"
              value={statsLoading ? 'Loading...' : statsData.present_days}
              icon="solar:checklist-minimalistic-broken"
              iconColor="info"
              bgColor="info"
              trendLabel="this month"
              isClickable={!statsLoading && profileData?.employee_id}
              onClick={handlePresentDaysClick}
            />
          </Col>
          <Col md={3} sm={6}>
            <StatCard
              title="Monthly Salary"
              value={statsLoading ? 'Loading...' :
                salaryVisible ? `৳${statsData.monthly_salary.toLocaleString()}` : '৳******'}
              icon="solar:card-broken"
              iconColor="warning"
              bgColor="warning"
              trendLabel={salaryVisible ? "last payment" : "click to view"}
              isClickable={!statsLoading}
              onClick={handleSalaryToggle}
              isSalary={true}
              salaryVisible={salaryVisible}
            />
          </Col>
        </Row>

        <Row>
          {/* Left Column */}
          <Col lg={8}>
            {/* Enhanced Hierarchy Tree with Minimal Nodes */}
            <Card className="mb-3">
              <CardHeader className="d-flex justify-content-between align-items-center">
                <div>
                  <CardTitle as="h4" className="mb-1">
                    <IconifyIcon icon="solar:hierarchy-square-2-broken" className="me-2" />
                    Organization Hierarchy
                  </CardTitle>
                </div>
                {error && (
                  <AppButton variant="outline-primary" size="sm" onClick={handleRetry}>
                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                    Retry
                  </AppButton>
                )}
              </CardHeader>
              <CardBody>
                {error ? (
                  <Alert variant="warning" className="mb-3">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Unable to load hierarchy data. Using demo view.
                  </Alert>
                ) : null}

                <HierarchyNodes />
              </CardBody>
            </Card>
          </Col>

          {/* Right Column - Enhanced Calendar Section */}
          <Col lg={4}>
            {/* Work Schedule Widget */}
            <EmployeeWorkSchedule
              employeeId={profileData?.employee_id}
              scheduleData={workScheduleData}
              hasSchedule={!!workScheduleData}
            />

            {/* Full Calendar Section */}
            <Card className="mb-3">
              <CardHeader className="d-flex justify-content-between align-items-center">
                <CardTitle as="h4">
                  <IconifyIcon icon="solar:calendar-date-broken" className="me-2" />
                  Calendar
                </CardTitle>
                <AppButton
                  variant="outline-primary"
                  size="sm"
                  onClick={() => fetchEmployeeCalendarWithFilters()}
                  disabled={calendarLoading}
                >
                  <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                  {calendarLoading ? 'Loading...' : 'Refresh'}
                </AppButton>
              </CardHeader>
              <CardBody>
                {calendarLoading ? (
                  <div className="text-center py-5">
                    <div className="d-flex justify-content-center align-items-center mb-3">
                      <div className="spinner-border text-primary me-2" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      <span className="text-muted">Loading calendar data...</span>
                    </div>
                    <small className="text-muted">Please wait while we fetch your calendar events</small>
                  </div>
                ) : calendarError ? (
                  <Alert variant="warning" className="py-2 px-3">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                    <small>Unable to load calendar data</small>
                  </Alert>
                ) : (
                  <ReactCalendarComponent />
                )}
              </CardBody>
            </Card>

            {/* Selected Date Details */}
            <Card className="mb-3">
              <CardHeader>
                <CardTitle as="h5">
                  <IconifyIcon icon="solar:calendar-search-broken" className="me-2" />
                  {selectedDate.toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </CardTitle>
              </CardHeader>
              <CardBody>
                {selectedDateEvents.length > 0 ? (
                  <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {selectedDateEvents.map((event, idx) => (
                      <CalendarEventBadge key={idx} event={event} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <IconifyIcon icon="solar:calendar-broken" className="fs-3 text-muted mb-2" />
                    <p className="text-muted mb-0">No events on this date</p>
                  </div>
                )}
              </CardBody>
            </Card>
          </Col>
        </Row>

        {/* Employee Details Modal */}
        <EmployeeDetailsModal />

        {/* NEW: Report Selection Modal (copied from attendance records page) */}
        <Modal show={showReportSelectionModal} onHide={() => setShowReportSelectionModal(false)} size="lg" centered>
          <Modal.Header closeButton>
            <Modal.Title>
              <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
              Select Your Attendance Report Type
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="text-center mb-4">
              <IconifyIcon icon="solar:user-check-broken" className="fs-48 text-primary mb-3" />
              <h5>Your Attendance Reports</h5>
              <p className="text-muted">Choose the type of attendance report you want to view</p>
            </div>

            <div className="row g-3">
              <div className="col-md-4">
                <Card
                  className="h-100 cursor-pointer border-2 hover-card"
                  onClick={() => handleReportTypeSelection('daily')}
                  style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={(e) => e.currentTarget.classList.add('border-primary')}
                  onMouseLeave={(e) => e.currentTarget.classList.remove('border-primary')}
                >
                  <CardBody className="text-center p-3">
                    <IconifyIcon icon="solar:calendar-broken" className="fs-40 text-primary mb-3" />
                    <h6 className="mb-2">Daily Report</h6>
                    <p className="text-muted small mb-0">
                      View your attendance details for today ({new Date().toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })})
                    </p>
                  </CardBody>
                </Card>
              </div>

              <div className="col-md-4">
                <Card
                  className="h-100 cursor-pointer border-2 hover-card"
                  onClick={() => handleReportTypeSelection('weekly')}
                  style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={(e) => e.currentTarget.classList.add('border-success')}
                  onMouseLeave={(e) => e.currentTarget.classList.remove('border-success')}
                >
                  <CardBody className="text-center p-3">
                    <IconifyIcon icon="solar:calendar-linear" className="fs-40 text-success mb-3" />
                    <h6 className="mb-2">Weekly Report</h6>
                    <p className="text-muted small mb-0">
                      View your weekly attendance summary for this week
                    </p>
                  </CardBody>
                </Card>
              </div>

              <div className="col-md-4">
                <Card
                  className="h-100 cursor-pointer border-2 hover-card"
                  onClick={() => handleReportTypeSelection('monthly')}
                  style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={(e) => e.currentTarget.classList.add('border-warning')}
                  onMouseLeave={(e) => e.currentTarget.classList.remove('border-warning')}
                >
                  <CardBody className="text-center p-3">
                    <IconifyIcon icon="solar:document-text-broken" className="fs-40 text-warning mb-3" />
                    <h6 className="mb-2">Monthly Report</h6>
                    <p className="text-muted small mb-0">
                      View your comprehensive monthly report for {new Date().toLocaleDateString('en-US', {
                        month: 'long',
                        year: 'numeric'
                      })}
                    </p>
                  </CardBody>
                </Card>
              </div>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <AppButton variant="secondary" onClick={() => setShowReportSelectionModal(false)}>
              Cancel
            </AppButton>
          </Modal.Footer>
        </Modal>

        {/* NEW: Employee Report Modal (copied and adapted from attendance records page) */}
        <Modal show={showEmployeeReportModal} onHide={() => setShowEmployeeReportModal(false)} size="xl" centered>
          <Modal.Header closeButton>
            <Modal.Title>
              <IconifyIcon icon={
                reportData?.report_type === 'daily' ? 'solar:calendar-broken' :
                  reportData?.report_type === 'weekly' ? 'solar:calendar-linear' :
                    'solar:document-text-broken'
              } className="me-2" />
              My {reportData?.report_type === 'daily' ? 'Daily' : reportData?.report_type === 'weekly' ? 'Weekly' : reportData?.report_type === 'monthly' ? 'Monthly' : ''} Attendance Report
            </Modal.Title>
          </Modal.Header>
          <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
            {reportLoading ? (
              <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading your {reportData?.report_type || 'attendance'} report...</p>
                <small className="text-muted">Fetching real-time data from API...</small>
              </div>
            ) : reportError ? (
              <div className="text-center py-5">
                <IconifyIcon icon="solar:danger-triangle-broken" className="fs-48 text-danger mb-3" />
                <h5 className="text-danger">Error Loading Report</h5>
                <p className="text-muted mb-3">{reportError}</p>
                <AppButton variant="outline-primary" onClick={() => setShowEmployeeReportModal(false)}>
                  Close
                </AppButton>
              </div>
            ) : reportData ? (
              <div>
                {/* Employee Info - Universal */}
                <div className="mb-4">
                  <div className="row">
                    <div className="col-md-6">
                      <h5>{reportData.employee_info.full_name}</h5>
                      <p className="text-muted mb-1">ID: {reportData.employee_info.employee_id}</p>
                      <p className="text-muted mb-1">Department: {reportData.employee_info.department}</p>
                      <p className="text-muted">Company: {reportData.employee_info.company}</p>
                    </div>
                    <div className="col-md-6">
                      <div className="bg-light rounded p-3">
                        <h6>Report Details</h6>
                        {reportData.report_type === 'daily' && reportData.report_date && (
                          <>
                            <p className="mb-1">Date: {new Date(reportData.report_date.date).toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}</p>
                            <p className="mb-1">Day: {reportData.report_date.weekday}</p>
                            <p className="mb-0">Status:
                              <Badge bg={getStatusColor(reportData.attendance_data?.status)} className="ms-2">
                                {reportData.attendance_data?.status || 'No Record'}
                              </Badge>
                            </p>
                          </>
                        )}
                        {reportData.report_type === 'weekly' && reportData.report_period && (
                          <>
                            <p className="mb-1">Week: {formatDate(reportData.report_period.week_start)} to {formatDate(reportData.report_period.week_end)}</p>
                            <p className="mb-1">Working Days: {reportData.report_period.working_days}</p>
                            <p className="mb-0">Attendance: {reportData.summary?.attendance_percentage || '0%'}</p>
                          </>
                        )}
                        {reportData.report_type === 'monthly' && reportData.report_period && (
                          <>
                            <p className="mb-1">Period: {formatDate(reportData.report_period.start_date)} to {formatDate(reportData.report_period.end_date)}</p>
                            <p className="mb-1">Working Days: {reportData.report_period.working_days}</p>
                            <p className="mb-0">Attendance: {reportData.summary?.attendance_percentage || '0%'}</p>
                          </>
                        )}
                        {reportData.strict_attendance_mode && (
                          <div className="mt-2">
                            <Badge bg="info" className="fs-11">
                              <IconifyIcon icon="solar:shield-check-broken" className="me-1" />
                              Strict Mode (BioTime Data)
                            </Badge>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Daily Report Content */}
                {reportData.report_type === 'daily' && reportData.attendance_data && (
                  <div className="row mb-4">
                    <div className="col-12">
                      <Card>
                        <CardHeader>
                          <h6 className="mb-0">Today&apos;s Attendance Details</h6>
                        </CardHeader>
                        <CardBody>
                          <div className="row">
                            <div className="col-md-4">
                              <div className="mb-3">
                                <label className="form-label text-muted small">Check In</label>
                                <div className="fw-medium">{formatTime(reportData.attendance_data.clock_in)}</div>
                                <small className="text-muted">
                                  Location: {reportData.attendance_data.check_in_location}
                                </small>
                              </div>
                            </div>
                            <div className="col-md-4">
                              <div className="mb-3">
                                <label className="form-label text-muted small">Check Out</label>
                                <div className="fw-medium">{formatTime(reportData.attendance_data.clock_out)}</div>
                                <small className="text-muted">
                                  Location: {reportData.attendance_data.check_out_location}
                                </small>
                              </div>
                            </div>
                            <div className="col-md-4">
                              <div className="mb-3">
                                <label className="form-label text-muted small">Work Summary</label>
                                <div className="fw-medium">{formatTimeHours(reportData.attendance_data.total_worked_hours)}</div>
                                <small className="text-muted">
                                  Regular: {formatTimeHours(reportData.attendance_data.regular_hours)}<br />
                                  Overtime: {formatTimeHours(reportData.attendance_data.overtime_hours)}
                                </small>
                              </div>
                            </div>
                          </div>

                          {/* Notes for Daily Report */}
                          {reportData.attendance_data.notes && reportData.attendance_data.notes !== 'No notes available' && (
                            <div className="mt-3">
                              <h6>Notes</h6>
                              <div className="bg-light rounded p-3">
                                <pre className="mb-0" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '14px' }}>
                                  {reportData.attendance_data.notes}
                                </pre>
                              </div>
                            </div>
                          )}

                          {/* Punch Details for Daily Report */}
                          {reportData.punch_details && reportData.punch_details.all_punch_times && reportData.punch_details.all_punch_times.length > 0 && (
                            <div className="mt-4">
                              <h6>All Punch Times</h6>
                              <div className="table-responsive">
                                <Table size="sm" striped>
                                  <thead>
                                    <tr>
                                      <th>#</th>
                                      <th>Time</th>
                                      <th>Location</th>
                                      <th>Terminal</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {reportData.punch_details.all_punch_times.map((punch, idx) => (
                                      <tr key={idx}>
                                        <td>{idx + 1}</td>
                                        <td>{punch.time}</td>
                                        <td>{punch.location}</td>
                                        <td>{punch.terminal}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </Table>
                              </div>
                            </div>
                          )}
                        </CardBody>
                      </Card>
                    </div>
                  </div>
                )}

                {/* Summary Stats for Weekly/Monthly */}
                {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.summary && (
                  <div className="row mb-4">
                    <div className="col-md-3">
                      <div className="text-center p-3 bg-success bg-opacity-10 rounded">
                        <h4 className="text-success mb-1">{reportData.summary.present_days || 0}</h4>
                        <small className="text-muted">Present Days</small>
                      </div>
                    </div>
                    <div className="col-md-2">
                      <div className="text-center p-3 bg-warning bg-opacity-10 rounded">
                        <h4 className="text-warning mb-1">{reportData.summary.late_days || 0}</h4>
                        <small className="text-muted">Late Days</small>
                      </div>
                    </div>
                    <div className="col-md-2">
                      <div className="text-center p-3 bg-danger bg-opacity-10 rounded">
                        <h4 className="text-danger mb-1">{reportData.summary.absent_days || 0}</h4>
                        <small className="text-muted">Absent Days</small>
                      </div>
                    </div>
                    <div className="col-md-2">
                      <div className="text-center p-3 bg-info bg-opacity-10 rounded">
                        <h4 className="text-info mb-1">{reportData.summary.half_days || 0}</h4>
                        <small className="text-muted">Half Days</small>
                      </div>
                    </div>
                    <div className="col-md-3">
                      <div className="text-center p-3 bg-secondary bg-opacity-10 rounded">
                        <h4 className="text-secondary mb-1">{reportData.summary.on_leave_days || 0}</h4>
                        <small className="text-muted">On Leave</small>
                      </div>
                    </div>
                  </div>
                )}

                {/* Time Summary Cards for Weekly/Monthly */}
                {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.time_summary && (
                  <div className="row mb-4">
                    <div className="col-md-4">
                      <Card className="bg-primary bg-opacity-10 border-primary">
                        <CardBody className="text-center">
                          <h4 className="text-primary">{formatTimeHours(reportData.time_summary.total_worked_hours)}</h4>
                          <p className="mb-0">Total Work Hours</p>
                        </CardBody>
                      </Card>
                    </div>
                    <div className="col-md-4">
                      <Card className="bg-success bg-opacity-10 border-success">
                        <CardBody className="text-center">
                          <h4 className="text-success">{formatTimeHours(reportData.time_summary.average_daily_hours)}</h4>
                          <p className="mb-0">Average Daily Hours</p>
                        </CardBody>
                      </Card>
                    </div>
                    <div className="col-md-4">
                      <Card className="bg-warning bg-opacity-10 border-warning">
                        <CardBody className="text-center">
                          <h4 className="text-warning">{formatTimeHours(reportData.time_summary.total_overtime_hours)}</h4>
                          <p className="mb-0">Overtime Hours</p>
                        </CardBody>
                      </Card>
                    </div>
                  </div>
                )}

                {/* Holiday Details for Weekly/Monthly */}
                {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.holiday_details && reportData.holiday_details.holiday_list && reportData.holiday_details.holiday_list.length > 0 && (
                  <div className="row mb-4">
                    <div className="col-12">
                      <Card>
                        <CardHeader>
                          <h6 className="mb-0">Holidays ({reportData.holiday_details.total_holidays})</h6>
                        </CardHeader>
                        <CardBody>
                          <div className="row">
                            {reportData.holiday_details.holiday_list.map((holiday, idx) => (
                              <div key={idx} className="col-md-6 mb-2">
                                <div className="d-flex align-items-center">
                                  <div className="avatar-sm bg-warning bg-opacity-20 rounded me-3 d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:calendar-broken" className="text-warning" />
                                  </div>
                                  <div>
                                    <div className="fw-medium">{holiday.name}</div>
                                    <small className="text-muted">{formatDate(holiday.date)} ({holiday.type})</small>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardBody>
                      </Card>
                    </div>
                  </div>
                )}

                {/* Detailed Records Table */}
                {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && (
                  <div className="table-responsive">
                    <h6>{reportData.report_type === 'weekly' ? 'Daily' : 'Monthly'} Attendance Details</h6>
                    <Table size="sm" striped>
                      <thead>
                        <tr>
                          <th style={{ width: "150px" }}>Date</th>
                          <th>Day</th>
                          <th style={{ width: "100px" }}>Check In</th>
                          <th style={{ width: "100px" }}>Check Out</th>
                          <th style={{ width: "150px" }}>Hours</th>
                          <th>Status</th>
                          <th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(reportData.report_type === 'weekly' ? reportData.daily_attendance : reportData.detailed_attendance)?.map((record, idx) => (
                          <tr key={idx} className={record.is_non_working_day ? 'table-secondary' : ''}>
                            <td>{formatDate(record.date)}</td>
                            <td>{record.weekday}</td>
                            <td>
                              <div>{formatTime(record.clock_in)}</div>
                              {record.check_in_location && record.check_in_location !== 'N/A' && record.check_in_location !== '—' && (
                                <small className="text-muted fs-11 d-flex align-items-center gap-1 mt-0.5" title={`Check In Location: ${record.check_in_location}`}>
                                  <IconifyIcon icon="solar:map-point-broken" className="fs-12 text-secondary flex-shrink-0" />
                                  <span className="text-truncate" style={{ maxWidth: '100px' }}>{record.check_in_location}</span>
                                </small>
                              )}
                            </td>
                            <td>
                              <div>{formatTime(record.clock_out)}</div>
                              {record.check_out_location && record.check_out_location !== 'N/A' && record.check_out_location !== '—' && (
                                <small className="text-muted fs-11 d-flex align-items-center gap-1 mt-0.5" title={`Check Out Location: ${record.check_out_location}`}>
                                  <IconifyIcon icon="solar:map-point-broken" className="fs-12 text-secondary flex-shrink-0" />
                                  <span className="text-truncate" style={{ maxWidth: '100px' }}>{record.check_out_location}</span>
                                </small>
                              )}
                            </td>
                            <td>{formatTimeHours(record.total_worked_hours)}</td>
                            <td>
                              <Badge bg={getStatusColor(record.status)} className="fs-11">
                                {record.status}
                              </Badge>
                              {record.is_holiday && (
                                <IconifyIcon icon="solar:calendar-broken" className="text-warning ms-1" title="Holiday" />
                              )}
                              {record.is_weekend && (
                                <IconifyIcon icon="solar:moon-broken" className="text-secondary ms-1" title="Weekend" />
                              )}
                            </td>
                            <td>
                              <small className="text-muted">{record.notes || 'No notes'}</small>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-5">
                <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                <h5 className="text-muted">No Report Data</h5>
                <p className="text-muted">Unable to load your attendance data.</p>
              </div>
            )}
          </Modal.Body>
          <Modal.Footer>
            <AppButton variant="secondary" onClick={() => {
              setShowEmployeeReportModal(false);
              setReportData(null);
              setReportError(null);
            }}>
              Close
            </AppButton>

            {/* Refresh Button */}
            {reportData && profileData?.employee_id && (
              <AppButton
                variant="outline-primary"
                onClick={() => {
                  const currentDate = new Date().toISOString().split('T')[0];
                  if (reportData.report_type === 'daily') {
                    fetchEmployeeDailyReport(profileData.employee_id, currentDate);
                  } else if (reportData.report_type === 'weekly') {
                    fetchEmployeeWeeklyReport(profileData.employee_id, currentDate);
                  } else {
                    fetchEmployeeMonthlyReport(profileData.employee_id, currentDate.slice(0, 7));
                  }
                }}
                disabled={reportLoading}
              >
                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                Refresh Data
              </AppButton>
            )}
          </Modal.Footer>
        </Modal>

        {/* Payroll Export Modal */}
        <Modal
          show={showPayrollExportModal}
          onHide={handlePayrollExportModalClose}
          centered
          size="lg"
        >
          <Modal.Header closeButton>
            <Modal.Title>
              <IconifyIcon icon="solar:document-broken" className="me-2" />
              Export My Payroll Statement
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Alert variant="info" className="mb-4">
              <h6 className="alert-heading">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                Export Information
              </h6>
              <div className="mb-2">
                <strong>Employee:</strong> {profileData?.employee_full_name}
              </div>
              <div className="mb-2">
                <strong>Employee ID:</strong> {profileData?.employee_id}
              </div>
              <div className="mb-0">
                Select the month, year, and payroll run for the statement you want to export.
              </div>
            </Alert>

            {payrollExportError && (
              <Alert variant="danger" className="mb-3">
                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                {payrollExportError}
              </Alert>
            )}

            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-medium">
                    Month <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    value={payrollExportConfig.month}
                    onChange={(e) => {
                      const newMonth = e.target.value;
                      setPayrollExportConfig(prev => ({
                        ...prev,
                        month: newMonth
                      }));
                      setPayrollExportError('');
                      // Fetch payroll runs when month changes
                      fetchPayrollRuns(newMonth, payrollExportConfig.year);
                    }}
                    disabled={payrollExportLoading || payrollRunsLoading}
                  >
                    <option value="">Select Month...</option>
                    <option value="1">January</option>
                    <option value="2">February</option>
                    <option value="3">March</option>
                    <option value="4">April</option>
                    <option value="5">May</option>
                    <option value="6">June</option>
                    <option value="7">July</option>
                    <option value="8">August</option>
                    <option value="9">September</option>
                    <option value="10">October</option>
                    <option value="11">November</option>
                    <option value="12">December</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-medium">
                    Year <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    value={payrollExportConfig.year}
                    onChange={(e) => {
                      const newYear = e.target.value;
                      setPayrollExportConfig(prev => ({
                        ...prev,
                        year: newYear
                      }));
                      setPayrollExportError('');
                      // Fetch payroll runs when year changes
                      fetchPayrollRuns(payrollExportConfig.month, newYear);
                    }}
                    disabled={payrollExportLoading || payrollRunsLoading}
                  >
                    <option value="">Select Year...</option>
                    {Array.from({ length: 5 }, (_, i) => {
                      const year = new Date().getFullYear() - 2 + i;
                      return (
                        <option key={year} value={year}>{year}</option>
                      );
                    })}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            {/* Payroll Runs Section */}
            {payrollExportConfig.month && payrollExportConfig.year && (
              <div className="mt-4">
                <h6 className="mb-3">
                  <IconifyIcon icon="solar:checklist-minimalistic-broken" className="me-2" />
                  Select Payroll Run <span className="text-danger">*</span>
                </h6>

                {payrollRunsLoading ? (
                  <div className="text-center py-4">
                    <Spinner animation="border" variant="primary" size="sm" className="me-2" />
                    <span className="text-muted">Loading approved payroll runs...</span>
                  </div>
                ) : payrollRunsError ? (
                  <Alert variant="warning" className="mb-0">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    {payrollRunsError}
                  </Alert>
                ) : availablePayrollRuns.length === 0 ? (
                  <Alert variant="info" className="mb-0">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    No approved payroll runs found for the selected period
                  </Alert>
                ) : (
                  <div className="border rounded p-3" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {availablePayrollRuns.map((run) => (
                      <div
                        key={run.id}
                        className={`border rounded p-3 mb-2 cursor-pointer ${selectedPayrollRun?.id === run.id ? 'border-primary bg-primary bg-opacity-10' : ''
                          }`}
                        style={{ cursor: 'pointer' }}
                        onClick={() => {
                          setSelectedPayrollRun(run);
                          setPayrollExportError('');
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-start">
                          <div className="flex-grow-1">
                            <div className="d-flex align-items-center mb-2">
                              <Form.Check
                                type="radio"
                                checked={selectedPayrollRun?.id === run.id}
                                onChange={() => { }}
                                className="me-2"
                              />
                              <h6 className="mb-0">{run.pay_period_name || 'N/A'}</h6>
                            </div>
                          </div>
                          <div className="text-end">
                            <Badge bg="success" className="mb-1">
                              {run.status || 'APPROVED'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Modal.Body>
          <Modal.Footer>
            <AppButton variant="secondary" onClick={handlePayrollExportModalClose}>
              Cancel
            </AppButton>
            <AppButton
              variant="primary"
              onClick={handlePayrollExportDownload}
              disabled={
                !payrollExportConfig.month ||
                !payrollExportConfig.year ||
                !selectedPayrollRun ||
                payrollExportLoading ||
                payrollRunsLoading
              }
            >
              {payrollExportLoading ? (
                <>
                  <div className="spinner-border spinner-border-sm me-2" />
                  Exporting...
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:download-broken" className="me-1" />
                  Export Statement
                </>
              )}
            </AppButton>
          </Modal.Footer>
        </Modal>

        {/* Enhanced Styles for Minimal Design */}
        <style jsx global>{`
        .react-calendar-wrapper .react-calendar {
          width: 100%;
          border: none;
          font-family: inherit;
        }
        
        .react-calendar-wrapper .react-calendar__navigation {
          display: none;
        }
        
        .react-calendar-wrapper .react-calendar__viewContainer {
          padding: 0;
        }
        
        .react-calendar-wrapper .react-calendar__month-view__weekdays {
          background: #fafafa;
          border-bottom: 1px solid #e0e0e0;
        }
        
        .react-calendar-wrapper .react-calendar__month-view__weekdays__weekday {
          padding: 8px 4px;
          text-align: center;
          font-size: 12px;
          font-weight: 500;
          color: #666;
          text-transform: uppercase;
        }
        
        .react-calendar-wrapper .react-calendar__tile {
          position: relative;
          height: 36px;
          border: none;
          background: transparent;
          font-size: 14px;
          color: #333;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        
        .react-calendar-wrapper .react-calendar__tile:hover {
          background-color: #f5f5f5;
        }
        
        .react-calendar-wrapper .react-calendar__tile--now {
          background-color: #1976d2 !important;
          color: white !important;
          font-weight: 600;
        }
        
        .react-calendar-wrapper .react-calendar__tile--now:hover {
          background-color: #1565c0 !important;
        }
        
        .react-calendar-wrapper .react-calendar__tile--active {
          background-color: #e3f2fd !important;
          color: #1976d2 !important;
          font-weight: 500;
        }
        
        .react-calendar-wrapper .react-calendar__tile.has-events {
          font-weight: 600;
        }
        
        .react-calendar-wrapper .react-calendar__month-view__days__day--neighboringMonth {
          color: #ccc;
        }
        
        .react-calendar-wrapper .react-calendar__tile:disabled {
          background-color: #f8f9fa;
          color: #6c757d;
          cursor: not-allowed;
          opacity: 0.5;
        }

        /* Sketch-style Node Styles */
        .hierarchy-sketch-node {
          transition: all 0.3s ease;
        }
        
        .hierarchy-sketch-node:hover {
          filter: drop-shadow(0 8px 20px rgba(0,0,0,0.12));
          transform: translateY(-1px);
        }

        /* Hover effect for report cards */
        .hover-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 8px rgba(0,0,0,0.1);
        }

        /* Salary card special styling */
  .salary-hidden {
    filter: blur(1px);
    transition: filter 0.3s ease;
  }
  
  .salary-visible {
    filter: none;
    transition: filter 0.3s ease;
  }
  
  .salary-card {
    position: relative;
  }
  
  .salary-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(45deg, transparent 40%, rgba(255,193,7,0.1) 50%, transparent 60%);
    animation: shimmer 2s infinite;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.3s ease;
  }
  
  .salary-card.salary-visible::before {
    opacity: 1;
  }
  
  @keyframes shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }
      `}</style>
      </>
    </PageAccessGuard>

  );
};

export default EmployeeDashboardPage;