// First, install react-calendar: npm install react-calendar

// pages/employee-dashboard/page.jsx
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Col, Row, Alert, Button, Badge, ListGroup, Modal } from 'react-bootstrap';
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

  // Mock activities and events (keeping for demo)
  const mockActivities = [
    {
      id: 1,
      type: 'attendance',
      title: 'Checked In',
      description: 'You checked in at 9:15 AM',
      timestamp: '2 hours ago',
      icon: 'solar:login-broken',
      color: 'success'
    },
    {
      id: 2,
      type: 'task',
      title: 'Task Completed',
      description: 'Dashboard UI improvements completed',
      timestamp: '5 hours ago',
      icon: 'solar:check-circle-broken',
      color: 'info'
    },
    {
      id: 3,
      type: 'meeting',
      title: 'Team Meeting',
      description: 'Sprint planning meeting attended',
      timestamp: '1 day ago',
      icon: 'solar:video-broken',
      color: 'warning'
    }
  ];

  // Helper function to check if date is in future
  const isFutureDate = (month, year) => {
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();

    if (year > currentYear) return true;
    if (year === currentYear && month > currentMonth) return true;
    return false;
  };

  // New function to fetch stats data (only called on initial load, not on month/year change)
  const fetchStatsData = useCallback(async () => {
    try {
      setStatsLoading(true);
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`
      };

      // Always use current month/year for stats (not calendar filters)
      const today = new Date();
      const params = new URLSearchParams({
        month: (today.getMonth() + 1).toString(),
        year: today.getFullYear().toString()
      });

      const response = await fetch(`${API_BASE_URL}/api/dashboard/employee-dashboard/employee-stats/?${params}`, {
        method: 'GET',
        headers: headers
      });

      if (response.ok) {
        const data = await response.json();
        setStatsData({
          leave_balance: data.leave_balance || 15,
          attendance_rate: data.attendance_rate || 98,
          present_days: data.present_days || 20,
          monthly_salary: data.monthly_salary || 0
        });
      }
    } catch (error) {
      console.error('Error fetching stats data:', error);
      // Keep default values on error
    } finally {
      setStatsLoading(false);
    }
  }, [API_BASE_URL, API_TOKEN]);

  const fetchEmployeeHierarchy = useCallback(async () => {
    try {
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`
      };

      const response = await fetch(`${API_BASE_URL}/api/dashboard/employee-dashboard/employee-hierarchy-tree/`, {
        method: 'GET',
        headers: headers
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch hierarchy data: ${response.status}`);
      }

      const data = await response.json();
      setHierarchyData(data);
    } catch (error) {
      console.error('Error fetching employee hierarchy:', error);
      setError(error.message);
      // Set mock data for demo
      setHierarchyData({
        hierarchy_tree: {
          employee_id: 'EMP001',
          employee_name: 'John Doe',
          designation: 'Senior Developer',
          department: 'Engineering',
          company: 'Tech Corp',
          is_current_employee: true,
          status: 'Active',
          direct_subordinates_count: 2,
          total_subordinates_count: 5,
          subordinates: [
            {
              employee_id: 'EMP002',
              employee_name: 'Jane Smith',
              designation: 'Developer',
              department: 'Engineering',
              company: 'Tech Corp',
              is_current_employee: false,
              status: 'Active',
              direct_subordinates_count: 2,
              total_subordinates_count: 2,
              subordinates: [
                {
                  employee_id: 'EMP003',
                  employee_name: 'Bob Wilson',
                  designation: 'Junior Developer',
                  department: 'Engineering',
                  company: 'Tech Corp',
                  is_current_employee: false,
                  status: 'Active',
                  direct_subordinates_count: 0,
                  total_subordinates_count: 0,
                  subordinates: []
                },
                {
                  employee_id: 'EMP004',
                  employee_name: 'Alice Brown',
                  designation: 'Junior Developer',
                  department: 'Engineering',
                  company: 'Tech Corp',
                  is_current_employee: false,
                  status: 'Active',
                  direct_subordinates_count: 0,
                  total_subordinates_count: 0,
                  subordinates: []
                }
              ]
            },
            {
              employee_id: 'EMP005',
              employee_name: 'Mike Johnson',
              designation: 'QA Engineer',
              department: 'Engineering',
              company: 'Tech Corp',
              is_current_employee: false,
              status: 'Active',
              direct_subordinates_count: 1,
              total_subordinates_count: 1,
              subordinates: [
                {
                  employee_id: 'EMP006',
                  employee_name: 'Sarah Davis',
                  designation: 'Junior QA',
                  department: 'Engineering',
                  company: 'Tech Corp',
                  is_current_employee: false,
                  status: 'Active',
                  direct_subordinates_count: 0,
                  total_subordinates_count: 0,
                  subordinates: []
                }
              ]
            }
          ]
        },
        hierarchy_analytics: {
          scope: 'Department',
          total_employees: 6
        }
      });
    }
  }, [API_BASE_URL, API_TOKEN]);

  const fetchEmployeeCalendar = useCallback(async () => {
    try {
      setCalendarLoading(true);
      setCalendarError(null);

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`
      };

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
      // Set mock calendar data for demo
      setCalendarData({
        employee_info: {
          employee_id: profileData?.employee_id || 'TESTEngineer0001',
          employee_name: profileData?.employee_full_name || 'Test EMP2',
          department: 'Test HR',
          designation: 'Test Software Engineer',
          company: 'Test Company'
        },
        calendar_period: {
          start_date: `${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-01`,
          end_date: `${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-30`,
          month_name: new Date(calendarFilters.year, calendarFilters.month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          total_days: 30
        },
        event_types_included: ['attendance', 'leaves', 'holidays', 'payroll', 'bonuses'],
        calendar_events: {
          [`${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-15`]: [
            {
              type: 'holiday',
              name: 'Independence Day',
              description: 'National Holiday'
            }
          ],
          [`${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-17`]: [
            {
              type: 'attendance',
              status: 'present',
              check_in_time: '09:15',
              check_out_time: '18:30',
              work_hours: 8.25,
              overtime_hours: 0.25,
              is_regularized: false,
              notes: ''
            }
          ],
          [`${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-20`]: [
            {
              type: 'leaves',
              leave_type: 'Annual Leave',
              status: 'approved',
              reason: 'Family vacation',
              days_count: 1
            }
          ],
          [`${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-25`]: [
            {
              type: 'payroll',
              gross_salary: 50000,
              net_salary: 42000,
              payment_date: `${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-25`
            }
          ]
        },
        summary: {
          total_event_days: 4,
          event_type_counts: {
            attendance: 1,
            leaves: 1,
            holidays: 1,
            payroll: 1
          },
          attendance_summary: {
            present_days: 1,
            absent_days: 0,
            late_days: 0,
            half_days: 0,
            leave_days: 1
          },
          financial_summary: {
            total_salary_received: 42000,
            total_bonuses: 0,
            total_overtime_earnings: 500,
            total_loan_disbursed: 0,
            total_advances_received: 0,
            total_loan_repayments: 0
          }
        }
      });
    } finally {
      setCalendarLoading(false);
    }
  }, [API_BASE_URL, API_TOKEN, calendarFilters, profileData]);

  useEffect(() => {
    const loadData = async () => {
      if (!userLoading && profileData) {
        setLoading(true);
        await Promise.all([
          fetchEmployeeHierarchy(),
          fetchEmployeeCalendar(),
          fetchStatsData()
        ]);
        setLoading(false);
      }
    };

    loadData();
  }, [userLoading, profileData, fetchEmployeeHierarchy, fetchEmployeeCalendar, fetchStatsData]);

  const handleRetry = () => {
    fetchEmployeeHierarchy();
    fetchEmployeeCalendar();
    fetchStatsData();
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
    const dateStr = date.toISOString().split('T')[0];
    const events = calendarData?.calendar_events?.[dateStr] || [];
    setSelectedDate(date);
    setSelectedDateEvents(events);
  };

  const hasEventsOnDate = (date) => {
    const dateStr = date.toISOString().split('T')[0];
    return calendarData?.calendar_events?.[dateStr]?.length > 0;
  };

  const getEventTypeForDate = (date) => {
    const dateStr = date.toISOString().split('T')[0];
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

    // Call only calendar API for today (not stats)
    setTimeout(() => {
      fetchEmployeeCalendar();
    }, 100);
  };

  // Function to apply the pending changes and trigger ONLY calendar API calls
  const applyFilters = () => {
    setCalendarFilters(prev => ({
      ...prev,
      month: pendingFilters.month,
      year: pendingFilters.year
    }));
    setShowMonthYearPicker(false);

    // Call ONLY calendar API after state update (not stats API)
    setTimeout(() => {
      fetchEmployeeCalendar();
    }, 100);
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
    const maxDate = new Date(today.getFullYear(), today.getMonth() + 1, 0); // Last day of current month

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
          activeStartDate={new Date(pendingFilters.year, pendingFilters.month - 1)}
          tileContent={tileContent}
          tileClassName={tileClassName}
          showNavigation={false}
          showNeighboringMonth={true}
          maxDate={maxDate} // Disable future dates
          tileDisabled={({ date }) => {
            // Disable future dates beyond current month
            return date > maxDate;
          }}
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

  // Enhanced Organization Hierarchy with Standard Card Styling
  const HierarchyNodes = () => {
    const [nodePositions, setNodePositions] = useState({});

    useEffect(() => {
      if (hierarchyData?.hierarchy_tree) {
        calculateNodePositions();
      }
    }, [hierarchyData]);

    const calculateNodePositions = () => {
      const positions = {};
      const levelWidth = 250;
      const nodeHeight = 100;
      const startY = 100;

      const calculatePositions = (node, level = 0, siblingIndex = 0, siblingCount = 1) => {
        const x = level * levelWidth + 120;
        const y = startY + (siblingIndex - (siblingCount - 1) / 2) * nodeHeight;

        positions[node.employee_id] = { x, y, level };

        if (node.subordinates && node.subordinates.length > 0) {
          node.subordinates.forEach((child, index) => {
            calculatePositions(child, level + 1, index, node.subordinates.length);
          });
        }
      };

      calculatePositions(hierarchyData.hierarchy_tree);
      setNodePositions(positions);
    };

    const renderConnections = (node, parentPos = null) => {
      const connections = [];
      const nodePos = nodePositions[node.employee_id];

      if (parentPos && nodePos) {
        // Calculate connection points
        const startX = parentPos.x + 120;
        const startY = parentPos.y + 30;
        const endX = nodePos.x;
        const endY = nodePos.y + 30;
        const midX = startX + (endX - startX) / 2;

        // Create curved connection with arrow
        const pathD = `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;

        connections.push(
          <g key={`connection-${node.employee_id}`}>
            {/* Connection line */}
            <path
              d={pathD}
              stroke="#dee2e6"
              strokeWidth="2"
              fill="none"
              markerEnd="url(#arrowhead)"
            />
            {/* Connection line highlight on hover */}
            <path
              d={pathD}
              stroke="transparent"
              strokeWidth="8"
              fill="none"
              style={{ cursor: 'pointer' }}
              onMouseEnter={(e) => {
                e.target.setAttribute('stroke', '#0d6efd');
                e.target.setAttribute('stroke-opacity', '0.6');
              }}
              onMouseLeave={(e) => {
                e.target.setAttribute('stroke', 'transparent');
              }}
            />
          </g>
        );
      }

      if (node.subordinates) {
        node.subordinates.forEach(child => {
          connections.push(...renderConnections(child, nodePos));
        });
      }

      return connections;
    };

    const renderNodes = (node) => {
      const nodes = [];
      const position = nodePositions[node.employee_id];

      if (position) {
        const isHovered = hoveredEmployee === node.employee_id;
        const isCurrentEmployee = node.is_current_employee;

        nodes.push(
          <g key={node.employee_id}>
            {/* Node shadow */}
            <rect
              x={position.x + 3}
              y={position.y + 3}
              width="120"
              height="60"
              rx="8"
              fill="rgba(0,0,0,0.1)"
            />
            {/* Main node */}
            <rect
              x={position.x}
              y={position.y}
              width="120"
              height="60"
              rx="8"
              fill={isCurrentEmployee ? "#0d6efd" : "#ffffff"}
              stroke={isCurrentEmployee ? "#0d6efd" : isHovered ? "#0d6efd" : "#dee2e6"}
              strokeWidth={isHovered ? "3" : "2"}
              style={{
                cursor: 'pointer',
                filter: isHovered ? 'drop-shadow(0 6px 20px rgba(0,0,0,0.15))' : 'none',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={() => setHoveredEmployee(node.employee_id)}
              onMouseLeave={() => setHoveredEmployee(null)}
            />
            {/* Employee avatar background */}
            <circle
              cx={position.x + 20}
              cy={position.y + 20}
              r="12"
              fill={isCurrentEmployee ? "rgba(255,255,255,0.2)" : "#f8f9fa"}
              stroke={isCurrentEmployee ? "rgba(255,255,255,0.3)" : "#dee2e6"}
            />
            {/* Employee icon */}
            <text
              x={position.x + 20}
              y={position.y + 25}
              textAnchor="middle"
              fontSize="12"
              fill={isCurrentEmployee ? "#ffffff" : "#6c757d"}
            >
              👤
            </text>
            {/* Employee name */}
            <text
              x={position.x + 40}
              y={position.y + 18}
              fontSize="12"
              fontWeight="600"
              fill={isCurrentEmployee ? "#ffffff" : "#212529"}
            >
              {node.employee_name.length > 12 ?
                node.employee_name.substring(0, 12) + '...' :
                node.employee_name}
            </text>
            {/* Employee designation */}
            <text
              x={position.x + 40}
              y={position.y + 32}
              fontSize="10"
              fill={isCurrentEmployee ? "rgba(255,255,255,0.8)" : "#6c757d"}
            >
              {node.designation?.length > 15 ?
                node.designation.substring(0, 15) + '...' :
                node.designation}
            </text>
            {/* Team count badge */}
            {node.total_subordinates_count > 0 && (
              <g>
                <circle
                  cx={position.x + 105}
                  cy={position.y + 15}
                  r="8"
                  fill="#198754"
                />
                <text
                  x={position.x + 105}
                  y={position.y + 19}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="bold"
                  fill="white"
                >
                  {node.total_subordinates_count}
                </text>
              </g>
            )}
            {/* Current employee indicator */}
            {isCurrentEmployee && (
              <text
                x={position.x + 40}
                y={position.y + 46}
                fontSize="9"
                fontWeight="bold"
                fill="rgba(255,255,255,0.9)"
              >
                (You)
              </text>
            )}
          </g>
        );
      }

      if (node.subordinates) {
        node.subordinates.forEach(child => {
          nodes.push(...renderNodes(child));
        });
      }

      return nodes;
    };

    if (!hierarchyData?.hierarchy_tree || Object.keys(nodePositions).length === 0) {
      return (
        <div className="text-center py-5">
          <div className="spinner-border text-primary mb-3" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <h6 className="text-muted">Loading Hierarchy...</h6>
        </div>
      );
    }

    // Calculate SVG dimensions with proper padding
    const positions = Object.values(nodePositions);
    const maxX = Math.max(...positions.map(p => p.x)) + 160;
    const maxY = Math.max(...positions.map(p => p.y)) + 100;
    const minY = Math.min(...positions.map(p => p.y)) - 50;
    const svgHeight = Math.max(400, maxY - minY);

    return (
      <div style={{ position: 'relative' }}>
        <Card className="border-0" style={{
          overflowX: 'auto',
          overflowY: 'auto',
          maxHeight: '600px'
        }}>
          <CardBody className="p-2">
            <svg
              width={Math.max(800, maxX)}
              height={svgHeight}
              style={{ minWidth: '800px' }}
            >
              {/* Arrow marker definition */}
              <defs>
                <marker
                  id="arrowhead"
                  markerWidth="10"
                  markerHeight="7"
                  refX="9"
                  refY="3.5"
                  orient="auto"
                >
                  <polygon
                    points="0 0, 10 3.5, 0 7"
                    fill="#dee2e6"
                  />
                </marker>
              </defs>

              {/* Render connections first (behind nodes) */}
              {renderConnections(hierarchyData.hierarchy_tree)}

              {/* Render nodes */}
              {renderNodes(hierarchyData.hierarchy_tree)}
            </svg>
          </CardBody>
        </Card>
      </div>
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

        case 'holidays':
        case 'holiday':
          return (
            <>
              <small className="fw-semibold">{event.name || 'Holiday'}</small>
              {event.description && (
                <div><small className="text-muted">{event.description}</small></div>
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
            <Col md={10}>
              <h4 className="mb-1">Welcome back, {profileData?.employee_first_name || 'Employee'}!</h4>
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
          {/* Enhanced Hierarchy Tree with Nodes */}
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

          {/* Recent Activities */}
          <Card>
            <CardHeader className="d-flex justify-content-between align-items-center">
              <CardTitle as="h4">
                <IconifyIcon icon="solar:history-broken" className="me-2" />
                Recent Activities
              </CardTitle>
              <Button variant="outline-primary" size="sm">
                View All
              </Button>
            </CardHeader>
            <CardBody>
              {mockActivities.map((activity) => (
                <div key={activity.id} className="d-flex align-items-start mb-3 pb-3 border-bottom">
                  <div className={`avatar-sm bg-${activity.color} bg-opacity-10 rounded flex-centered me-3 flex-shrink-0`}>
                    <IconifyIcon icon={activity.icon} className={`text-${activity.color}`} />
                  </div>
                  <div className="flex-grow-1">
                    <h6 className="mb-1">{activity.title}</h6>
                    <p className="text-muted mb-1 fs-13">{activity.description}</p>
                    <small className="text-muted">{activity.timestamp}</small>
                  </div>
                </div>
              ))}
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
                onClick={fetchEmployeeCalendar}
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

          {/* Monthly Summary */}
          <Card className="mb-3">
            <CardHeader>
              <CardTitle as="h5">
                <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                Monthly Summary
              </CardTitle>
            </CardHeader>
            <CardBody>
              {calendarData?.summary && (
                <>
                  <div className="mb-3">
                    <h6 className="text-primary mb-2">Attendance</h6>
                    <Row className="text-center">
                      <Col xs={3}>
                        <div className="avatar-sm bg-success bg-opacity-10 rounded mx-auto mb-1 flex-centered">
                          <IconifyIcon icon="solar:user-check-broken" className="text-success" />
                        </div>
                        <small className="text-muted d-block">Present</small>
                        <strong className="text-success">
                          {calendarData.summary.attendance_summary?.present_days || 0}
                        </strong>
                      </Col>
                      <Col xs={3}>
                        <div className="avatar-sm bg-danger bg-opacity-10 rounded mx-auto mb-1 flex-centered">
                          <IconifyIcon icon="solar:user-cross-broken" className="text-danger" />
                        </div>
                        <small className="text-muted d-block">Absent</small>
                        <strong className="text-danger">
                          {calendarData.summary.attendance_summary?.absent_days || 0}
                        </strong>
                      </Col>
                      <Col xs={3}>
                        <div className="avatar-sm bg-warning bg-opacity-10 rounded mx-auto mb-1 flex-centered">
                          <IconifyIcon icon="solar:clock-circle-broken" className="text-warning" />
                        </div>
                        <small className="text-muted d-block">Late</small>
                        <strong className="text-warning">
                          {calendarData.summary.attendance_summary?.late_days || 0}
                        </strong>
                      </Col>
                      <Col xs={3}>
                        <div className="avatar-sm bg-info bg-opacity-10 rounded mx-auto mb-1 flex-centered">
                          <IconifyIcon icon="solar:calendar-remove-broken" className="text-info" />
                        </div>
                        <small className="text-muted d-block">Leave</small>
                        <strong className="text-info">
                          {calendarData.summary.attendance_summary?.leave_days || 0}
                        </strong>
                      </Col>
                    </Row>
                    {calendarData.summary.attendance_summary?.half_days > 0 && (
                      <div className="text-center mt-2">
                        <small className="text-muted">Half Days: </small>
                        <strong className="text-secondary">
                          {calendarData.summary.attendance_summary.half_days}
                        </strong>
                      </div>
                    )}
                  </div>

                  <div className="mb-3">
                    <h6 className="text-primary mb-2">Financial</h6>
                    <ul className="list-unstyled mb-0">
                      <li className="d-flex justify-content-between mb-1">
                        <span className="text-muted">Salary Received:</span>
                        <strong className="text-success">
                          ৳{calendarData.summary.financial_summary?.total_salary_received?.toLocaleString() || '0'}
                        </strong>
                      </li>
                      <li className="d-flex justify-content-between mb-1">
                        <span className="text-muted">Bonuses:</span>
                        <strong className="text-info">
                          ৳{calendarData.summary.financial_summary?.total_bonuses?.toLocaleString() || '0'}
                        </strong>
                      </li>
                      <li className="d-flex justify-content-between mb-1">
                        <span className="text-muted">Overtime Earnings:</span>
                        <strong className="text-warning">
                          ৳{calendarData.summary.financial_summary?.total_overtime_earnings?.toLocaleString() || '0'}
                        </strong>
                      </li>
                      {calendarData.summary.financial_summary?.total_loan_disbursed > 0 && (
                        <li className="d-flex justify-content-between mb-1">
                          <span className="text-muted">Loan Disbursed:</span>
                          <strong className="text-primary">
                            ৳{calendarData.summary.financial_summary.total_loan_disbursed.toLocaleString()}
                          </strong>
                        </li>
                      )}
                      {calendarData.summary.financial_summary?.total_advances_received > 0 && (
                        <li className="d-flex justify-content-between mb-1">
                          <span className="text-muted">Advances:</span>
                          <strong className="text-secondary">
                            ৳{calendarData.summary.financial_summary.total_advances_received.toLocaleString()}
                          </strong>
                        </li>
                      )}
                    </ul>
                  </div>

                  <div>
                    <h6 className="text-primary mb-2">Events</h6>
                    <ul className="list-unstyled mb-0">
                      {calendarData.summary.event_type_counts && Object.entries(calendarData.summary.event_type_counts).map(([type, count]) => (
                        <li key={type} className="d-flex justify-content-between mb-1">
                          <span className="text-muted text-capitalize">{type.replace('_', ' ')}:</span>
                          <Badge bg="secondary">{count}</Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Fixed Hierarchy Hover Tooltip */}
      {hoveredEmployee && (
        <Card
          className="position-fixed shadow-lg border-primary"
          style={{
            top: '50%',
            right: '20px',
            transform: 'translateY(-50%)',
            zIndex: 1050,
            minWidth: '280px',
            maxWidth: '320px',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}
        >
          <CardBody className="p-3">
            {(() => {
              const findEmployee = (node) => {
                if (node.employee_id === hoveredEmployee) return node;
                if (node.subordinates) {
                  for (const child of node.subordinates) {
                    const found = findEmployee(child);
                    if (found) return found;
                  }
                }
                return null;
              };

              const employee = findEmployee(hierarchyData.hierarchy_tree);

              if (!employee) return null;

              return (
                <div>
                  {/* Close button */}
                  <button
                    className="btn-close position-absolute top-0 end-0 m-2"
                    onClick={() => setHoveredEmployee(null)}
                    style={{ fontSize: '10px' }}
                  ></button>

                  <div className="d-flex align-items-center mb-3">
                    <div className="avatar-md bg-primary bg-opacity-10 rounded-circle me-3 flex-centered" style={{ width: '48px', height: '48px' }}>
                      {employee.employee_photo_url ? (
                        <Image
                          src={employee.employee_photo_url}
                          alt={employee.employee_name}
                          width={40}
                          height={40}
                          className="rounded-circle"
                        />
                      ) : (
                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-4" />
                      )}
                    </div>
                    <div className="flex-grow-1">
                      <h6 className="mb-1 fw-bold">{employee.employee_name}</h6>
                      {employee.is_current_employee && (
                        <Badge bg="primary" className="fs-10 mb-1">You</Badge>
                      )}
                      <p className="text-muted mb-0 fs-12">{employee.employee_id}</p>
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="row g-2">
                      <div className="col-12">
                        <div className="d-flex align-items-center">
                          <IconifyIcon icon="solar:case-minimalistic-broken" className="text-primary me-2" />
                          <small className="text-muted">Designation:</small>
                        </div>
                        <div className="fw-semibold fs-12">{employee.designation}</div>
                      </div>
                      <div className="col-12">
                        <div className="d-flex align-items-center">
                          <IconifyIcon icon="solar:buildings-broken" className="text-primary me-2" />
                          <small className="text-muted">Department:</small>
                        </div>
                        <div className="fw-semibold fs-12">{employee.department}</div>
                      </div>
                      <div className="col-12">
                        <div className="d-flex align-items-center">
                          <IconifyIcon icon="solar:building-broken" className="text-primary me-2" />
                          <small className="text-muted">Company:</small>
                        </div>
                        <div className="fw-semibold fs-12">{employee.company}</div>
                      </div>
                    </div>
                  </div>

                  <div className="row g-2 text-center">
                    <div className="col-4">
                      <Card className="bg-light border-0">
                        <CardBody className="p-2">
                          <div className="fw-bold text-primary">{employee.direct_subordinates_count}</div>
                          <small className="text-muted">Direct Reports</small>
                        </CardBody>
                      </Card>
                    </div>
                    <div className="col-4">
                      <Card className="bg-light border-0">
                        <CardBody className="p-2">
                          <div className="fw-bold text-success">{employee.total_subordinates_count}</div>
                          <small className="text-muted">Total Team</small>
                        </CardBody>
                      </Card>
                    </div>
                    <div className="col-4">
                      <Card className="bg-light border-0">
                        <CardBody className="p-2">
                          <Badge bg={getStatusBadgeVariant(employee.status)} className="w-100">
                            {employee.status}
                          </Badge>
                        </CardBody>
                      </Card>
                    </div>
                  </div>
                </div>
              );
            })()}
          </CardBody>
        </Card>
      )}
    </>
  );
};

export default EmployeeDashboardPage;