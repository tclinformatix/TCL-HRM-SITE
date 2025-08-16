'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Col, Row, Alert, Button, Badge, ListGroup, Form, Modal } from 'react-bootstrap';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/BaseURL';
import Image from 'next/image';
import { useProfileDetails } from '@/hooks/useProfileDetails';

const EmployeeDashboardPage = () => {
  // Use profile details hook like MyProfilePage
  const {
    userData: profileData,
    userLoading,
    userError,
    departmentDetails,
    departmentLoading,
    designationDetails,
    designationLoading,
    appointmentLocationDetails,
    appointmentLocationLoading,
    workingLocationDetails,
    workingLocationLoading,
    hasError
  } = useProfileDetails();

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

  const [showPayrollExportModal, setShowPayrollExportModal] = useState(false);
  const [payrollExportLoading, setPayrollExportLoading] = useState(false);
  const [payrollExportError, setPayrollExportError] = useState('');
  const [payrollExportConfig, setPayrollExportConfig] = useState({
    month: new Date().getMonth() + 1, // Current month
    year: new Date().getFullYear()    // Current year
  });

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
  const API_TOKEN = localStorage.getItem('access_token') || '';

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
    setShowPayrollExportModal(true);
    setPayrollExportError(''); // Clear any previous errors
    setPayrollExportConfig({
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear()
    });
  };

  const handlePayrollExportModalClose = () => {
    setShowPayrollExportModal(false);
    setPayrollExportError(''); // Clear errors when closing
    setPayrollExportConfig({
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear()
    });
  };

  const handlePayrollExportDownload = async () => {
    if (!payrollExportConfig.month || !payrollExportConfig.year) {
      setPayrollExportError('Please select both month and year');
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
      setPayrollExportError(''); // Clear previous errors

      const queryParams = new URLSearchParams();
      queryParams.append('month', payrollExportConfig.month);
      queryParams.append('year', payrollExportConfig.year);
      queryParams.append('company', profileData.employee_company);
      queryParams.append('employee_id', profileData.employee_id);

      // Add location and department if available
      if (profileData.employee_working_location) {
        queryParams.append('location', profileData.employee_working_location);
      }
      if (profileData.employee_department) {
        queryParams.append('department', profileData.employee_department);
      }

      const response = await fetch(
        `${API_BASE_URL}/api/service_payroll/payroll-runs/export-payroll-doc/?${queryParams.toString()}`,
        {
          headers: {
            'Authorization': `Bearer ${API_TOKEN}`
          }
        }
      );

      if (response.ok) {
        // Get filename from response headers
        const contentDisposition = response.headers.get('content-disposition');
        let filename = `payroll_statement_${profileData.employee_id}_${payrollExportConfig.month}_${payrollExportConfig.year}.docx`;

        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
          if (filenameMatch && filenameMatch[1]) {
            filename = filenameMatch[1].replace(/['"]/g, '');
          }
        }

        // Create blob and download
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);

        // Close modal after successful download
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

  // New function to fetch stats data (only called on initial load, not on month/year change)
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

      console.log('📈 Fetching stats for employee:', profileData.employee_id);

      const params = new URLSearchParams({
        employee_id: profileData.employee_id
      });

      const response = await fetch(`${API_BASE_URL}/api/dashboard/employee-dashboard/employee-summary-stats/?${params}`, {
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

      console.log('📊 Fetching hierarchy for employee:', profileData.employee_id);

      const params = new URLSearchParams({
        employee_id: profileData.employee_id
      });

      const response = await fetch(`${API_BASE_URL}/api/dashboard/employee-dashboard/employee-hierarchy-tree/?${params}`, {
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

      // Check if profile data and company exists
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

    // Define formatDateToLocal inside the function to avoid dependency
    const formatDate = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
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

      // Check if employee ID exists before making API call
      if (!profileData?.employee_id) {
        console.warn('No employee ID available for calendar fetch');
        setCalendarLoading(false);
        return;
      }

      const params = new URLSearchParams({
        employee_id: profileData.employee_id,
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

      // Use passed filters or current calendarFilters
      const activeFilters = filters || calendarFilters;

      // Fetch both calendar events and holidays in parallel
      const [calendarResponse, holidays] = await Promise.all([
        fetch(`${API_BASE_URL}/api/dashboard/employee-dashboard/employee-calendar/?${new URLSearchParams({
          employee_id: profileData.employee_id,
          month: activeFilters.month.toString(),
          year: activeFilters.year.toString(),
          event_types: activeFilters.event_types || 'attendance,leaves,holidays,payroll,bonuses' // Use activeFilters.event_types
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
      // Prevent multiple simultaneous loads
      if (isInitialLoading || userLoading || initialLoadDone.current) {
        return;
      }

      // Check if user data is loaded but no employee_id exists
      if (profileData && !profileData.employee_id) {
        setLoading(false);
        return;
      }

      // Only fetch data if employee_id exists and we haven't started loading yet
      if (profileData?.employee_id && !isInitialLoading) {
        console.log('🚀 Starting initial data load for employee:', profileData.employee_id);

        initialLoadDone.current = true; // Mark as done to prevent future calls
        setIsInitialLoading(true);
        setLoading(true);

        try {
          await Promise.all([
            fetchEmployeeHierarchy(),
            fetchEmployeeCalendarWithFilters(),
            fetchStatsData()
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
  }, [userLoading, profileData, isInitialLoading, fetchEmployeeHierarchy, fetchEmployeeCalendarWithFilters, fetchStatsData]);



  const handleRetry = () => {
    if (profileData?.employee_id && !isInitialLoading) {
      console.log('🔄 Retrying data load...');
      initialLoadDone.current = false; // Reset the ref so it can load again
      setIsInitialLoading(false);

      // Trigger reload by calling functions directly
      fetchEmployeeHierarchy();
      fetchEmployeeCalendarWithFilters();
      fetchStatsData();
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
    const dateStr = formatDateToLocal(date); // Changed from date.toISOString().split('T')[0]
    const events = calendarData?.calendar_events?.[dateStr] || [];
    setSelectedDate(date);
    setSelectedDateEvents(events);
  };

  const hasEventsOnDate = (date) => {
    const dateStr = formatDateToLocal(date); // Changed from date.toISOString().split('T')[0]
    return calendarData?.calendar_events?.[dateStr]?.length > 0;
  };

  const getEventTypeForDate = (date) => {
    const dateStr = formatDateToLocal(date); // Changed from date.toISOString().split('T')[0]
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

  // Navigation functions - simplified since arrows are removed
  const goToToday = () => {
    const today = new Date();
    const newFilters = {
      month: today.getMonth() + 1,
      year: today.getFullYear()
    };

    // Update both pending and current filters for immediate effect
    setPendingFilters(newFilters);
    setCalendarFilters(prev => ({ ...prev, ...newFilters }));
    setSelectedDate(today);

    // Call the new function with new filters
    fetchEmployeeCalendarWithFilters(newFilters);
  };

  // Function to apply the pending changes and trigger ONLY calendar API calls
  const applyFilters = () => {
    const newFilters = {
      month: pendingFilters.month,
      year: pendingFilters.year
    };

    // Update the calendar filters state
    setCalendarFilters(prev => ({
      ...prev,
      ...newFilters
    }));

    setShowMonthYearPicker(false);

    // Call fetchEmployeeCalendar with the new values directly
    fetchEmployeeCalendarWithFilters(newFilters);
  };


  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    // Show years from 5 years ago to 2 years in future for better navigation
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

    // Show all months for any year (remove restriction)
    return months.map((month, index) => ({
      name: month,
      value: index + 1
    }));
  };

  // Stat Card Component
  const StatCard = ({ title, value, icon, iconColor, bgColor, trendLabel }) => (
    <Card className="h-100">
      <CardBody>
        <div className="d-flex align-items-center gap-3">
          <div className={`avatar bg-${bgColor} bg-opacity-10 rounded flex-centered`}>
            <IconifyIcon
              icon={icon}
              width={28}
              height={28}
              className={`fs-28 text-${iconColor}`}
            />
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
                        // Just update the year, no need to auto-adjust month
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
              <Button
                variant="outline-secondary"
                onClick={() => {
                  setShowMonthYearPicker(false);
                  // Reset pending filters to current filters
                  setPendingFilters({
                    month: calendarFilters.month,
                    year: calendarFilters.year
                  });
                }}
              >
                <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={applyFilters}
                disabled={calendarLoading}
              >
                <IconifyIcon icon={calendarLoading ? "solar:refresh-broken" : "solar:check-circle-broken"} className="me-1" />
                {calendarLoading ? 'Loading Calendar...' : 'Apply Changes'}
              </Button>
            </Modal.Footer>
          </Modal>
          <div>
            <h3 className="text-dark fw-bold mb-0">{value}</h3>
            <p className="text-muted mb-0">{title}</p>
            {trendLabel && (
              <small className={`text-${iconColor}`}>{trendLabel}</small>
            )}
          </div>
        </div>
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

      // Check if date has events
      if (hasEventsOnDate(date)) {
        classes.push('has-events');
      }

      // Check if it's today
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
    // const maxDate = new Date(today.getFullYear(), today.getMonth() + 1, 0); // Last day of current month

    return (
      <div className="react-calendar-wrapper" style={{ position: 'relative' }}>
        <style jsx global>{`
          .react-calendar-wrapper .react-calendar {
            width: 100%;
            border: none;
            font-family: inherit;
          }
          
          .react-calendar-wrapper .react-calendar__navigation {
            display: none; /* Hide default navigation since we use custom */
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
            // This handles when user navigates to different months
            if (activeStartDate) {
              const newMonth = activeStartDate.getMonth() + 1;
              const newYear = activeStartDate.getFullYear();

              // Only update if month/year actually changed
              if (newMonth !== calendarFilters.month || newYear !== calendarFilters.year) {
                const newFilters = {
                  month: newMonth,
                  year: newYear
                };

                setCalendarFilters(prev => ({
                  ...prev,
                  ...newFilters
                }));

                // Update pending filters to stay in sync
                setPendingFilters(newFilters);

                // Fetch new calendar data with new filters
                fetchEmployeeCalendarWithFilters(newFilters);
              }
            }
          }}
          tileContent={tileContent}
          tileClassName={tileClassName}
          showNavigation={false}
          showNeighboringMonth={true}
        // maxDate={maxDate}
        // tileDisabled={({ date }) => {
        //   return date > maxDate;
        // }}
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
    // Add hierarchy structure info to the selected employee
    const enhancedEmployee = {
      ...employee,
      hierarchyStructure: window.currentHierarchyStructure // Will be set in HierarchyNodes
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
        {/* Node shadow */}
        <rect
          x={x + 4}
          y={y + 4}
          width={nodeWidth}
          height={nodeHeight}
          rx={cornerRadius}
          ry={cornerRadius}
          fill="rgba(0,0,0,0.1)"
        />

        {/* Main node background - entire node is clickable */}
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

        {/* Employee photo/avatar - positioned on the left */}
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

        {/* Employee name - positioned to the right of avatar */}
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

        {/* Employee designation - positioned below name */}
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

        {/* Hierarchy level indicator in top-right corner */}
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

      // Store all employees with their reporting relationships
      const allEmployees = new Map();
      const reportingRelationships = []; // Array of {from: employeeId, to: employeeId}
      const directManagerMap = new Map(); // Track who each person reports to

      // Helper function to recursively process subordinates and build relationships
      const processSubordinates = (subordinateArray, managerId) => {
        subordinateArray.forEach(subordinate => {
          // Track direct manager relationship
          directManagerMap.set(subordinate.employee_id, managerId);

          // Add employee to map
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

          // Add reporting relationship
          reportingRelationships.push({
            from: managerId,
            to: subordinate.employee_id
          });

          // Recursively process nested subordinates
          if (subordinate.report_from && subordinate.report_from.length > 0) {
            processSubordinates(subordinate.report_from, subordinate.employee_id);
          }
        });
      };

      // Process all subordinates starting from current employee
      processSubordinates(subordinates, currentEmployee.employee_id);

      // Process managers
      const processedManagers = managers.map(manager => ({
        ...manager,
        relationship_type: 'reports_to',
        level_from_target: -(manager.hierarchy_level || 1),
        employee_name: manager.employee_full_name || 'Unknown',
        employee_photo_url: manager.employee_photo,
        is_current_employee: false,
        company: manager.employee_company,
        designation: manager.designation || 'N/A',
        department: manager.department || 'N/A',
        direct_manager_id: null
      }));

      // Add manager relationships
      processedManagers.forEach(manager => {
        allEmployees.set(manager.employee_id, manager);
        reportingRelationships.push({
          from: currentEmployee.employee_id,
          to: manager.employee_id
        });
      });

      // Process current employee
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

    // Enhanced positioning for better layout with sketch-style node dimensions
    const centerX = 400;
    const centerY = 300;
    const managerRadius = 180;
    const subordinateRadius = 180;
    const nodeWidth = 200;
    const nodeHeight = 80;

    const positions = new Map();

    // Position current employee at center
    if (hierarchyStructure.currentEmployee) {
      positions.set(hierarchyStructure.currentEmployee.employee_id, {
        x: centerX - nodeWidth / 2,
        y: centerY - nodeHeight / 2,
        level: 0
      });
    }

    // Position managers in an arc above current employee
    hierarchyStructure.managers.forEach((manager, index) => {
      const totalManagers = hierarchyStructure.managers.length;
      const startAngle = -Math.PI * 0.75; // Start from upper left
      const endAngle = -Math.PI * 0.25;   // End at upper right
      const angleStep = totalManagers > 1 ? (endAngle - startAngle) / (totalManagers - 1) : 0;
      const angle = totalManagers === 1 ? -Math.PI / 2 : startAngle + (index * angleStep);

      const distance = managerRadius + (Math.abs(manager.level_from_target) - 1) * 50;
      const x = centerX + distance * Math.cos(angle) - nodeWidth / 2;
      const y = centerY + distance * Math.sin(angle) - nodeHeight / 2;

      positions.set(manager.employee_id, { x, y, level: manager.level_from_target, angle });
    });

    // Group subordinates by hierarchy level for better positioning
    const subordinatesByLevel = {};
    hierarchyStructure.subordinates.forEach(subordinate => {
      const level = subordinate.hierarchy_level || 1;
      if (!subordinatesByLevel[level]) {
        subordinatesByLevel[level] = [];
      }
      subordinatesByLevel[level].push(subordinate);
    });

    // Position subordinates by level
    Object.keys(subordinatesByLevel).forEach(levelKey => {
      const level = parseInt(levelKey);
      const subordinatesAtLevel = subordinatesByLevel[level];
      const totalSubordinatesAtLevel = subordinatesAtLevel.length;

      // Calculate arc parameters based on number of subordinates at this level
      const startAngle = Math.PI * 0.25;  // Start from lower right
      const endAngle = Math.PI * 0.75;    // End at lower left
      const angleStep = totalSubordinatesAtLevel > 1 ? (endAngle - startAngle) / (totalSubordinatesAtLevel - 1) : 0;

      subordinatesAtLevel.forEach((subordinate, index) => {
        const angle = totalSubordinatesAtLevel === 1 ? Math.PI / 2 : startAngle + (index * angleStep);

        // Increase distance based on hierarchy level
        const distance = subordinateRadius + (level - 1) * 120; // More space between levels
        const x = centerX + distance * Math.cos(angle) - nodeWidth / 2;
        const y = centerY + distance * Math.sin(angle) - nodeHeight / 2;

        positions.set(subordinate.employee_id, { x, y, level: subordinate.level_from_target, angle });
      });
    });

    // Updated arrow rendering function that respects hierarchy and centers with gaps
    const renderMinimalArrow = (fromEmployeeId, toEmployeeId) => {
      const fromPos = positions.get(fromEmployeeId);
      const toPos = positions.get(toEmployeeId);

      if (!fromPos || !toPos) return null;

      const fromEmployee = hierarchyStructure.allEmployees.get(fromEmployeeId);
      const toEmployee = hierarchyStructure.allEmployees.get(toEmployeeId);

      if (!fromEmployee || !toEmployee) return null;

      // Start and end from center of nodes
      const fromCenterX = fromPos.x + nodeWidth / 2;
      const fromCenterY = fromPos.y + nodeHeight / 2;
      const toCenterX = toPos.x + nodeWidth / 2;
      const toCenterY = toPos.y + nodeHeight / 2;

      // Calculate direction vector
      const dx = toCenterX - fromCenterX;
      const dy = toCenterY - fromCenterY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Normalize direction
      const unitX = dx / distance;
      const unitY = dy / distance;

      // Gap from edge of node (adjust this value to control gap)
      const gap = 45; // pixels gap from node edge

      // Calculate start point (gap from source node edge)
      const startX = fromCenterX + unitX * gap;
      const startY = fromCenterY + unitY * gap;

      // Calculate end point (gap from target node edge)
      const endX = toCenterX - unitX * gap;
      const endY = toCenterY - unitY * gap;

      // Determine arrow color based on relationship
      const arrowColor =
        toEmployee.relationship_type === 'reports_to' ? "#ef4444" :
          "#10b981"; // All subordinate relationships are green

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

          <line
            x1={startX}
            y1={startY}
            x2={endX}
            y2={endY}
            stroke={arrowColor}
            strokeWidth="2.5"
            strokeDasharray="0"
            markerEnd={`url(#arrowhead-${fromEmployeeId}-${toEmployeeId})`}
            opacity="0.9"
          />
        </g>
      );
    };

    // Calculate SVG dimensions
    const allPositions = Array.from(positions.values());
    const minX = Math.min(...allPositions.map(p => p.x)) - 80;
    const maxX = Math.max(...allPositions.map(p => p.x + nodeWidth)) + 80;
    const minY = Math.min(...allPositions.map(p => p.y)) - 80;
    const maxY = Math.max(...allPositions.map(p => p.y + nodeHeight)) + 80;

    const svgWidth = maxX - minX;
    const svgHeight = maxY - minY;

    return (
      <div style={{ position: 'relative' }}>
        {/* Minimal Legend */}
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
              {/* Render arrows based on actual reporting relationships */}
              {hierarchyStructure.reportingRelationships.map(relationship =>
                renderMinimalArrow(relationship.from, relationship.to)
              )}

              {/* Render all connected nodes */}
              {hierarchyStructure.allConnectedEmployees.map(employee => {
                const pos = positions.get(employee.employee_id);
                return pos ? renderMinimalNode(employee, pos.x, pos.y, false) : null;
              })}

              {/* Render current employee node last (on top) */}
              {hierarchyStructure.currentEmployee && (() => {
                const pos = positions.get(hierarchyStructure.currentEmployee.employee_id);
                return pos ? renderMinimalNode(hierarchyStructure.currentEmployee, pos.x, pos.y, true) : null;
              })()}
            </svg>
          </CardBody>
        </Card>

        {/* Updated Summary */}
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
                  <small className="text-muted">Total Team Members</small>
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

              {/* Show breakdown by hierarchy level */}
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

    // Get the direct manager information
    const getDirectManagerInfo = () => {
      if (!selectedEmployeeDetails.direct_manager_id) return null;

      const managerId = selectedEmployeeDetails.direct_manager_id;

      // Check if manager is current employee
      if (managerId === profileData?.employee_id) {
        return {
          employee_name: 'You',
          employee_id: profileData?.employee_id,
          is_current_employee: true
        };
      }

      // Check in hierarchy data
      if (hierarchyData?.current_employee?.employee_id === managerId) {
        return {
          employee_name: 'You',
          employee_id: hierarchyData.current_employee.employee_id,
          is_current_employee: true
        };
      }

      // Search in subordinates recursively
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

    // Determine relationship text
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
        // If they report to someone else (not you), use different color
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

                {/* Hierarchy Level */}
                <Col sm={6}>
                  <div className="d-flex align-items-center mb-2">
                    <IconifyIcon icon="solar:hierarchy-square-2-broken" className="text-primary me-2" />
                    <strong>Hierarchy Level</strong>
                  </div>
                  <p className="text-muted mb-0">Level {selectedEmployeeDetails.hierarchy_level || 'N/A'}</p>
                </Col>

                {/* Direct Manager Info */}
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

              {/* Show relationship type */}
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
          <Button variant="secondary" onClick={() => setShowEmployeeModal(false)}>
            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
            Close
          </Button>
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
        holiday: 'danger',  // Add specific holiday color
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
        holiday: 'solar:calendar-date-broken',  // Add specific holiday icon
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
                    In: {event.check_in_time}
                    {event.check_out_time && ` | Out: ${event.check_out_time}`}
                  </small>
                </div>
              )}
              {event.work_hours && (
                <div>
                  <small className="text-info">
                    Work Hours: {event.work_hours}h
                    {event.overtime_hours > 0 && ` | OT: ${event.overtime_hours}h`}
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

  if (userLoading || loading) {
    return (
      <>
        <PageTitle subName="Dashboard" title="Employee Dashboard" />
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
        <PageTitle subName="Dashboard" title="Employee Dashboard" />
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
        <PageTitle subName="Dashboard" title="Employee Dashboard" />
        <Alert variant="danger" className="m-4">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
          {userError || 'Error loading dashboard data'}
          <Button variant="outline-danger" size="sm" className="ms-2" onClick={handleRetry}>
            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
            Try Again
          </Button>
        </Alert>
      </>
    );
  }

  return (
    <>
      <PageTitle subName="Dashboard" title="Employee Dashboard" />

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
              <h4 className="mb-1">Welcome back, {profileData?.employee_first_name || 'Employee'} {profileData?.employee_middle_name} {profileData?.employee_last_name}!</h4>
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
                <Button
                  variant="outline-warning"
                  size="sm"
                  onClick={handlePayrollExportModalOpen}
                  disabled={payrollExportLoading}
                >
                  <IconifyIcon icon="solar:document-broken" className="me-1" />
                  {payrollExportLoading ? 'Exporting...' : 'Export Payroll Statement'}
                </Button>
              </div>
            </Col>
          </Row>
        </CardBody>
      </Card>

      {/* Quick Stats - These show CURRENT month data only */}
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
          <StatCard
            title="Present Days"
            value={statsLoading ? 'Loading...' : statsData.present_days}
            icon="solar:checklist-minimalistic-broken"
            iconColor="info"
            bgColor="info"
            trendLabel="this month"
          />
        </Col>
        <Col md={3} sm={6}>
          <StatCard
            title="Monthly Salary"
            value={statsLoading ? 'Loading...' : `৳${statsData.monthly_salary.toLocaleString()}`}
            icon="solar:card-broken"
            iconColor="warning"
            bgColor="warning"
            trendLabel="last payment"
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
                <p className="fs-13 mb-0 text-muted">
                  {hierarchyData?.hierarchy_analytics?.scope || 'Department'} view • {hierarchyData?.hierarchy_analytics?.total_employees || 0} employees
                </p>
              </div>
              {error && (
                <Button variant="outline-primary" size="sm" onClick={handleRetry}>
                  <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                  Retry
                </Button>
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
          {/* Full Calendar Section */}
          <Card className="mb-3">
            <CardHeader className="d-flex justify-content-between align-items-center">
              <CardTitle as="h4">
                <IconifyIcon icon="solar:calendar-date-broken" className="me-2" />
                Calendar
              </CardTitle>
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() => fetchEmployeeCalendarWithFilters()} // Use the new function
                disabled={calendarLoading}
              >
                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                {calendarLoading ? 'Loading...' : 'Refresh'}
              </Button>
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

      {/* Payroll Export Modal */}
      <Modal
        show={showPayrollExportModal}
        onHide={handlePayrollExportModalClose}
        centered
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
              <strong>Employee:</strong> {profileData?.employee_first_name} {profileData?.employee_middle_name} {profileData?.employee_last_name}
            </div>
            <div className="mb-2">
              <strong>Employee ID:</strong> {profileData?.employee_id}
            </div>
            <div className="mb-0">
              Select the month and year for the payroll statement you want to export.
            </div>
          </Alert>

          {/* Error Display */}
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
                    setPayrollExportConfig(prev => ({
                      ...prev,
                      month: e.target.value
                    }));
                    setPayrollExportError(''); // Clear error when user makes changes
                  }}
                  disabled={payrollExportLoading}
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
                    setPayrollExportConfig(prev => ({
                      ...prev,
                      year: e.target.value
                    }));
                    setPayrollExportError(''); // Clear error when user makes changes
                  }}
                  disabled={payrollExportLoading}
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
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handlePayrollExportModalClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handlePayrollExportDownload}
            disabled={!payrollExportConfig.month || !payrollExportConfig.year || payrollExportLoading}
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
          </Button>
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
      `}</style>
    </>
  );
};

export default EmployeeDashboardPage;