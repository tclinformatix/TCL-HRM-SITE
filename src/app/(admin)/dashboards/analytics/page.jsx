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
  const [selectedEmployeeDetails, setSelectedEmployeeDetails] = useState(null);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);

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

      // Check if employee ID exists before making API call
      if (!profileData?.employee_id) {
        console.warn('No employee ID available for stats fetch');
        setStatsLoading(false);
        return;
      }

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

      // Check if employee ID exists before making API call
      if (!profileData?.employee_id) {
        console.warn('No employee ID available for hierarchy fetch');
        return;
      }

      const params = new URLSearchParams({
        employee_id: profileData.employee_id,
        scope: 'department',
        include_pictures: 'true',
        max_levels_up: 3,
        max_levels_down: 3
      });

      const response = await fetch(`${API_BASE_URL}/api/dashboard/employee-dashboard/employee-hierarchy-tree/?${params}`, {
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
    }
  }, [API_BASE_URL, API_TOKEN, profileData?.employee_id]);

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

  useEffect(() => {
    const loadData = async () => {
      if (!userLoading) {
        // Check if user data is loaded but no employee_id exists
        if (profileData && !profileData.employee_id) {
          setLoading(false); // Stop loading since we have user data but no employee_id
          return;
        }

        // Only fetch data if employee_id exists
        if (profileData?.employee_id) {
          setLoading(true);
          await Promise.all([
            fetchEmployeeHierarchy(),
            fetchEmployeeCalendar(),
            fetchStatsData()
          ]);
          setLoading(false);
        }
      }
    };

    loadData();
  }, [userLoading, profileData?.employee_id, fetchEmployeeHierarchy, fetchEmployeeCalendar, fetchStatsData]);


  const handleRetry = () => {
    if (profileData?.employee_id) {
      fetchEmployeeHierarchy();
      fetchEmployeeCalendar();
      fetchStatsData();
    } else {
      console.warn('Cannot retry: No employee ID available');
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

  // Enhanced Organization Hierarchy with Corrected Structure and Circular Reference Protection
  const HierarchyNodes = () => {
    if (!hierarchyData?.hierarchy_tree) {
      return (
        <div className="text-center py-5">
          <div className="spinner-border text-primary mb-3" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <h6 className="text-muted">Loading Hierarchy...</h6>
        </div>
      );
    }

    const handleNodeClick = (employee) => {
      setSelectedEmployeeDetails(employee);
      setShowEmployeeModal(true);
    };

    // Build hierarchy focused on current employee
    const buildCurrentEmployeeCentricHierarchy = () => {
      const tree = hierarchyData.hierarchy_tree;

      // Find current employee in the tree
      const findCurrentEmployee = (node, visited = new Set()) => {
        if (!node || visited.has(node.employee_id)) return null;
        visited.add(node.employee_id);

        if (node.is_current_employee) return node;
        if (node.subordinates) {
          for (const child of node.subordinates) {
            const found = findCurrentEmployee(child, new Set(visited));
            if (found) return found;
          }
        }
        return null;
      };

      const currentEmployee = findCurrentEmployee(tree);
      if (!currentEmployee) return tree;

      // Get all managers from current employee's all_managers array
      const allManagers = currentEmployee.all_managers || [];

      // Sort managers by hierarchy level (ascending)
      const sortedManagers = [...allManagers].sort((a, b) => a.hierarchy_level - b.hierarchy_level);

      // Create manager nodes
      const managerNodes = sortedManagers.map(manager => ({
        employee_id: manager.manager_id,
        employee_name: manager.manager_name,
        designation: manager.designation,
        department: manager.department,
        hierarchy_level: manager.hierarchy_level,
        is_current_employee: false,
        subordinates: [],
        employee_photo_url: null,
        company: currentEmployee.company,
        status: 'Active',
        total_subordinates_count: 0,
        direct_subordinates_count: 0,
        all_managers: [],
        level_from_current: -manager.hierarchy_level,
        relationship_type: 'reports_to'
      }));

      // Add current employee
      const currentEmpNode = {
        ...currentEmployee,
        level_from_current: 0,
        relationship_type: 'self'
      };

      // Get subordinates from original tree
      const subordinates = currentEmployee.subordinates || [];
      const subordinateNodes = subordinates.map(sub => ({
        ...sub,
        level_from_current: 1,
        relationship_type: 'manages'
      }));

      // Get all other employees who might report to current employee (from the full tree)
      const allNodes = [];
      const collectAllNodes = (node, visited = new Set()) => {
        if (!node || visited.has(node.employee_id)) return;
        visited.add(node.employee_id);

        if (!node.is_current_employee) {
          allNodes.push(node);
        }

        if (node.subordinates) {
          node.subordinates.forEach(child => collectAllNodes(child, new Set(visited)));
        }
      };
      collectAllNodes(tree);

      // Find additional subordinates who might report to current employee
      const additionalSubordinates = allNodes.filter(node => {
        const nodeManagers = node.all_managers || [];
        return nodeManagers.some(manager => manager.manager_id === currentEmployee.employee_id);
      }).map(sub => ({
        ...sub,
        level_from_current: 1,
        relationship_type: 'manages'
      }));

      // Combine subordinates (remove duplicates)
      const allSubordinates = [...subordinateNodes];
      additionalSubordinates.forEach(addSub => {
        if (!allSubordinates.find(existing => existing.employee_id === addSub.employee_id)) {
          allSubordinates.push(addSub);
        }
      });

      return {
        managers: managerNodes,
        currentEmployee: currentEmpNode,
        subordinates: allSubordinates,
        allConnectedEmployees: [...managerNodes, ...allSubordinates]
      };
    };

    const hierarchyStructure = buildCurrentEmployeeCentricHierarchy();

    // Position calculation - arrange in a circle around current employee
    const centerX = 400;
    const centerY = 300;
    const radius = 200;
    const nodeWidth = 120;
    const nodeHeight = 80;

    const positions = new Map();

    // Position current employee at center
    positions.set(hierarchyStructure.currentEmployee.employee_id, {
      x: centerX - nodeWidth / 2,
      y: centerY - nodeHeight / 2,
      level: 0
    });

    // Position all connected employees in a circle around current employee
    const allConnected = hierarchyStructure.allConnectedEmployees;
    const totalConnected = allConnected.length;

    allConnected.forEach((employee, index) => {
      const angle = (index * 2 * Math.PI) / totalConnected;
      const x = centerX + radius * Math.cos(angle) - nodeWidth / 2;
      const y = centerY + radius * Math.sin(angle) - nodeHeight / 2;

      positions.set(employee.employee_id, {
        x,
        y,
        level: employee.level_from_current,
        angle: angle
      });
    });

    // Render node function - oval/circular style
    const renderNode = (employee, x, y, isCurrentEmp = false) => (
      <g key={`node-${employee.employee_id}`}>
        {/* Node shadow */}
        <ellipse
          cx={x + nodeWidth / 2 + 2}
          cy={y + nodeHeight / 2 + 2}
          rx={nodeWidth / 2}
          ry={nodeHeight / 2}
          fill="rgba(0,0,0,0.15)"
        />

        {/* Main node - oval shape */}
        <ellipse
          cx={x + nodeWidth / 2}
          cy={y + nodeHeight / 2}
          rx={nodeWidth / 2}
          ry={nodeHeight / 2}
          fill={isCurrentEmp ? "#0d6efd" : "#ffffff"}
          stroke={isCurrentEmp ? "#0d6efd" : "#333333"}
          strokeWidth={isCurrentEmp ? "3" : "2"}
          style={{ cursor: 'pointer' }}
          onClick={() => handleNodeClick(employee)}
          className="hierarchy-node"
        />

        {/* Employee photo/avatar */}
        <circle
          cx={x + nodeWidth / 2}
          cy={y + 25}
          r="15"
          fill={isCurrentEmp ? "rgba(255,255,255,0.2)" : "#f8f9fa"}
          stroke={isCurrentEmp ? "rgba(255,255,255,0.3)" : "#dee2e6"}
          strokeWidth="1"
        />

        {employee.employee_photo_url && employee.employee_photo_url !== "http://127.0.0.1:8000/media_files/default.jpg" ? (
          <image
            x={x + nodeWidth / 2 - 15}
            y={y + 10}
            width="30"
            height="30"
            xlinkHref={employee.employee_photo_url}
            clipPath="circle(15px at 15px 15px)"
          />
        ) : (
          <text
            x={x + nodeWidth / 2}
            y={y + 30}
            textAnchor="middle"
            fontSize="12"
            fill={isCurrentEmp ? "#ffffff" : "#6c757d"}
          >
            👤
          </text>
        )}

        {/* Employee name */}
        <text
          x={x + nodeWidth / 2}
          y={y + 50}
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill={isCurrentEmp ? "#ffffff" : "#212529"}
        >
          {employee.employee_name && employee.employee_name.length > 15 ?
            employee.employee_name.substring(0, 15) + '...' :
            employee.employee_name || 'Unknown'}
        </text>

        {/* Employee designation */}
        <text
          x={x + nodeWidth / 2}
          y={y + 62}
          textAnchor="middle"
          fontSize="8"
          fill={isCurrentEmp ? "rgba(255,255,255,0.8)" : "#6c757d"}
        >
          {employee.designation && employee.designation.length > 18 ?
            employee.designation.substring(0, 18) + '...' :
            employee.designation || 'N/A'}
        </text>

        {/* Current employee indicator */}
        {isCurrentEmp && (
          <text
            x={x + nodeWidth / 2}
            y={y + 75}
            textAnchor="middle"
            fontSize="9"
            fontWeight="bold"
            fill="#ffffff"
          >
            YOU
          </text>
        )}

        {/* Level indicator */}
        {!isCurrentEmp && (
          <g>
            <circle
              cx={x + nodeWidth - 15}
              cy={y + 15}
              r="8"
              fill={employee.relationship_type === 'reports_to' ? "#dc3545" : "#28a745"}
            />
            <text
              x={x + nodeWidth - 15}
              y={y + 19}
              textAnchor="middle"
              fontSize="7"
              fontWeight="bold"
              fill="white"
            >
              L{Math.abs(employee.level_from_current || employee.hierarchy_level || 0)}
            </text>
          </g>
        )}
      </g>
    );

    // Simple line arrow function - all arrows originate from current employee
    const renderSimpleArrow = (toEmployee) => {
      const currentPos = positions.get(hierarchyStructure.currentEmployee.employee_id);
      const toPos = positions.get(toEmployee.employee_id);

      if (!currentPos || !toPos) return null;

      const fromX = currentPos.x + nodeWidth / 2;
      const fromY = currentPos.y + nodeHeight / 2;
      const toX = toPos.x + nodeWidth / 2;
      const toY = toPos.y + nodeHeight / 2;

      // Calculate edge points of the ellipses instead of centers
      const dx = toX - fromX;
      const dy = toY - fromY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      const fromRadius = Math.max(nodeWidth / 2, nodeHeight / 2);
      const toRadius = Math.max(nodeWidth / 2, nodeHeight / 2);

      const startX = fromX + (dx / distance) * fromRadius;
      const startY = fromY + (dy / distance) * fromRadius;
      const endX = toX - (dx / distance) * toRadius;
      const endY = toY - (dy / distance) * toRadius;

      const isReportsTo = toEmployee.relationship_type === 'reports_to';
      const arrowColor = isReportsTo ? "#dc3545" : "#28a745";
      const labelText = isReportsTo ? "reports to" : "manages";

      return (
        <g key={`arrow-${toEmployee.employee_id}`}>
          {/* Simple line */}
          <line
            x1={startX}
            y1={startY}
            x2={endX}
            y2={endY}
            stroke={arrowColor}
            strokeWidth="2"
            style={{
              filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.1))'
            }}
          />

          {/* Arrow head */}
          <defs>
            <marker
              id={`arrowhead-${toEmployee.employee_id}`}
              markerWidth="8"
              markerHeight="6"
              refX="7"
              refY="3"
              orient="auto"
              markerUnits="strokeWidth"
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
            strokeWidth="2"
            markerEnd={`url(#arrowhead-${toEmployee.employee_id})`}
          />

          {/* Label positioned along the line */}
          <text
            x={(startX + endX) / 2}
            y={(startY + endY) / 2 - 5}
            textAnchor="middle"
            fontSize="8"
            fontWeight="500"
            fill={arrowColor}
            style={{
              textShadow: '1px 1px 1px rgba(255,255,255,0.8)'
            }}
          >
            {labelText}
          </text>
        </g>
      );
    };

    // Calculate SVG dimensions
    const allPositions = Array.from(positions.values());
    const minX = Math.min(...allPositions.map(p => p.x)) - 50;
    const maxX = Math.max(...allPositions.map(p => p.x + nodeWidth)) + 50;
    const minY = Math.min(...allPositions.map(p => p.y)) - 50;
    const maxY = Math.max(...allPositions.map(p => p.y + nodeHeight)) + 50;

    const svgWidth = maxX - minX;
    const svgHeight = maxY - minY;

    return (
      <div style={{ position: 'relative' }}>
        <style jsx>{`
        .hierarchy-node:hover {
          filter: drop-shadow(0 4px 8px rgba(0,0,0,0.3));
          transform: scale(1.05);
          transition: all 0.2s ease;
        }
      `}</style>

        {/* Legend */}
        <div className="mb-3 p-3 bg-light rounded">
          <div className="row g-3 align-items-center">
            <div className="col-auto">
              <div className="d-flex align-items-center gap-2">
                <svg width="30" height="12">
                  <line x1="0" y1="6" x2="22" y2="6" stroke="#dc3545" strokeWidth="2" />
                  <polygon points="22 6, 18 4, 18 8" fill="#dc3545" />
                </svg>
                <small>I Report To</small>
              </div>
            </div>
            <div className="col-auto">
              <div className="d-flex align-items-center gap-2">
                <svg width="30" height="12">
                  <line x1="0" y1="6" x2="22" y2="6" stroke="#28a745" strokeWidth="2" />
                  <polygon points="22 6, 18 4, 18 8" fill="#28a745" />
                </svg>
                <small>I Manage</small>
              </div>
            </div>
            <div className="col-auto">
              <div className="d-flex align-items-center gap-2">
                <div style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  backgroundColor: '#0d6efd',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '8px',
                  color: 'white',
                  fontWeight: 'bold'
                }}>ME</div>
                <small>Current Employee</small>
              </div>
            </div>
          </div>
        </div>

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
              style={{ minWidth: '800px', minHeight: '600px' }}
            >
              {/* Render all arrows first (so they appear behind nodes) */}
              {hierarchyStructure.allConnectedEmployees.map(employee =>
                renderSimpleArrow(employee)
              )}

              {/* Render all connected nodes */}
              {hierarchyStructure.allConnectedEmployees.map(employee => {
                const pos = positions.get(employee.employee_id);
                return renderNode(employee, pos.x, pos.y, false);
              })}

              {/* Render current employee node last (on top) */}
              {(() => {
                const pos = positions.get(hierarchyStructure.currentEmployee.employee_id);
                return renderNode(hierarchyStructure.currentEmployee, pos.x, pos.y, true);
              })()}
            </svg>
          </CardBody>
        </Card>

        {/* Summary card */}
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
                  <small className="text-muted">I Manage</small>
                </div>
                <div className="col-md-3">
                  <h6 className="text-info mb-1">{hierarchyData.hierarchy_analytics.total_employees}</h6>
                  <small className="text-muted">Total in Department</small>
                </div>
                <div className="col-md-3">
                  <h6 className="text-warning mb-1">{hierarchyStructure.allConnectedEmployees.length}</h6>
                  <small className="text-muted">Connected Employees</small>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    );
  };

  const EmployeeDetailsModal = () => {
    if (!selectedEmployeeDetails) return null;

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
                {selectedEmployeeDetails.employee_photo_url ? (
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
              </Row>

              <hr className="my-3" />

              <Row className="text-center">
                <Col sm={4}>
                  <Card className="bg-light border-0">
                    <CardBody className="py-3">
                      <h4 className="text-primary mb-1">{selectedEmployeeDetails.direct_subordinates_count || 0}</h4>
                      <small className="text-muted">Direct Reports</small>
                    </CardBody>
                  </Card>
                </Col>
                <Col sm={4}>
                  <Card className="bg-light border-0">
                    <CardBody className="py-3">
                      <h4 className="text-success mb-1">{selectedEmployeeDetails.total_subordinates_count || 0}</h4>
                      <small className="text-muted">Total Team</small>
                    </CardBody>
                  </Card>
                </Col>
                <Col sm={4}>
                  <Card className="bg-light border-0">
                    <CardBody className="py-3">
                      <h4 className="text-info mb-1">{selectedEmployeeDetails.level_from_target || 0}</h4>
                      <small className="text-muted">Hierarchy Level</small>
                    </CardBody>
                  </Card>
                </Col>
              </Row>

              {/* Show all managers if available */}
              {selectedEmployeeDetails.all_managers && selectedEmployeeDetails.all_managers.length > 0 && (
                <>
                  <hr className="my-3" />
                  <div>
                    <h6 className="text-primary mb-2">
                      <IconifyIcon icon="solar:hierarchy-square-2-broken" className="me-2" />
                      Reports To
                    </h6>
                    {selectedEmployeeDetails.all_managers.map((manager, index) => (
                      <div key={index} className="d-flex align-items-center justify-content-between p-2 bg-light rounded mb-2">
                        <div>
                          <div className="fw-semibold">{manager.manager_name}</div>
                          <small className="text-muted">{manager.designation} • {manager.department}</small>
                        </div>
                        <Badge bg="outline-primary">Level {manager.hierarchy_level}</Badge>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEmployeeModal(false)}>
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
                  {/* <div className="alert alert-info" role="alert">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    <strong>Admin Access:</strong> Please use the admin dashboard to manage employee data and view organization-wide statistics.
                  </div>
                  <div className="d-flex gap-2 justify-content-center">
                    <Button
                      variant="primary"
                      onClick={() => window.location.href = '/admin-dashboard'}
                    >
                      <IconifyIcon icon="solar:settings-broken" className="me-2" />
                      Go to Admin Dashboard
                    </Button>
                    <Button
                      variant="outline-secondary"
                      onClick={() => window.location.href = '/'}
                    >
                      <IconifyIcon icon="solar:home-broken" className="me-2" />
                      Return Home
                    </Button>
                  </div> */}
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
      <EmployeeDetailsModal />
    </>
  );
};

export default EmployeeDashboardPage;