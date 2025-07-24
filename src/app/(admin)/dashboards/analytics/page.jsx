// pages/employee-dashboard/page.jsx
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Col, Row, Alert, Button, Badge, ListGroup, Modal, Calendar } from 'react-bootstrap';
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
  const [calendarFilters, setCalendarFilters] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    event_types: 'attendance,leaves,holidays,payroll,bonuses'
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

  // New function to fetch stats data
  const fetchStatsData = useCallback(async () => {
    try {
      setStatsLoading(true);
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`
      };

      const params = new URLSearchParams({
        month: calendarFilters.month.toString(),
        year: calendarFilters.year.toString()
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
  }, [API_BASE_URL, API_TOKEN, calendarFilters.month, calendarFilters.year]);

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
          employee_id: profileData?.employee_id || 'EMP001',
          employee_name: profileData?.employee_full_name || 'John Doe'
        },
        calendar_period: {
          start_date: `${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-01`,
          end_date: `${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-30`,
          month_name: new Date(calendarFilters.year, calendarFilters.month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          total_days: 30
        },
        calendar_events: {
          [`${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-15`]: [
            { type: 'holiday', name: 'Independence Day', description: 'National Holiday' },
          ],
          [`${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-20`]: [
            { type: 'leave', leave_type: 'Annual Leave', status: 'approved', reason: 'Family vacation' },
          ],
          [`${calendarFilters.year}-${calendarFilters.month.toString().padStart(2, '0')}-25`]: [
            { type: 'salary_payment', gross_salary: 50000, net_salary: 42000 },
          ]
        },
        summary: {
          total_event_days: 3,
          event_type_counts: { holidays: 1, leaves: 1, salary_payment: 1 },
          attendance_summary: { present_days: 20, absent_days: 2, leave_days: 3 },
          financial_summary: { total_salary_received: 42000, total_bonuses: 5000 }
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

  // Updated useEffect to call both calendar and stats when filters change
  useEffect(() => {
    if (calendarData) {
      Promise.all([
        fetchEmployeeCalendar(),
        fetchStatsData()
      ]);
    }
  }, [calendarFilters.month, calendarFilters.year, fetchEmployeeCalendar, fetchStatsData]);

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

  const getDaysInMonth = (year, month) => {
    return new Date(year, month, 0).getDate();
  };

  const getFirstDayOfMonth = (year, month) => {
    return new Date(year, month - 1, 1).getDay();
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

  // Updated navigation functions
  const goToPreviousMonth = () => {
    const newMonth = calendarFilters.month === 1 ? 12 : calendarFilters.month - 1;
    const newYear = calendarFilters.month === 1 ? calendarFilters.year - 1 : calendarFilters.year;
    setCalendarFilters(prev => ({ ...prev, month: newMonth, year: newYear }));
  };

  const goToNextMonth = () => {
    const newMonth = calendarFilters.month === 12 ? 1 : calendarFilters.month + 1;
    const newYear = calendarFilters.month === 12 ? calendarFilters.year + 1 : calendarFilters.year;
    setCalendarFilters(prev => ({ ...prev, month: newMonth, year: newYear }));
  };

  const goToToday = () => {
    const today = new Date();
    setCalendarFilters(prev => ({
      ...prev,
      month: today.getMonth() + 1,
      year: today.getFullYear()
    }));
    setSelectedDate(today);
  };

  // New functions for month/year selection
  const handleMonthYearChange = (month, year) => {
    setCalendarFilters(prev => ({ ...prev, month, year }));
    setShowMonthYearPicker(false);
  };

  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = currentYear - 5; i <= currentYear + 1; i++) {
      years.push(i);
    }
    return years;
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

  // MUI-Style Interactive Calendar Component
  const InteractiveCalendar = () => {
    const year = calendarFilters.year;
    const month = calendarFilters.month;
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    const today = new Date();

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const days = [];

    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      days.push(
        <div key={`empty-${i}`} className="mui-calendar-day empty"></div>
      );
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const isToday = date.toDateString() === today.toDateString();
      const isSelected = date.toDateString() === selectedDate.toDateString();
      const hasEvents = hasEventsOnDate(date);
      const eventType = getEventTypeForDate(date);
      const eventsCount = calendarData?.calendar_events?.[date.toISOString().split('T')[0]]?.length || 0;

      days.push(
        <button
          key={day}
          className={`mui-calendar-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${hasEvents ? 'has-events' : ''}`}
          onClick={() => handleDateSelect(date)}
          type="button"
        >
          <span className="day-text">{day}</span>
          {hasEvents && (
            <div className="event-indicators">
              <div className={`event-dot ${eventType}`}></div>
            </div>
          )}
        </button>
      );
    }

    return (
      <div className="mui-calendar" style={{ position: 'relative' }}>
        <style jsx>{`
          .mui-calendar {
            font-family: "Roboto", "Helvetica", "Arial", sans-serif;
            background: #fff;
            border-radius: 4px;
          }
          
          .calendar-navigation {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 16px 20px;
            border-bottom: 1px solid #e0e0e0;
          }
          
          .nav-section {
            display: flex;
            align-items: center;
            gap: 8px;
          }
          
          .nav-button {
            width: 32px;
            height: 32px;
            border: none;
            background: transparent;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.2s ease;
            color: #666;
          }
          
          .nav-button:hover {
            background-color: #f5f5f5;
            color: #333;
          }
          
          .nav-button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
          
          .month-year-text {
            font-size: 16px;
            font-weight: 500;
            color: #333;
            min-width: 140px;
            text-align: center;
          }
          
          .today-btn {
            background: transparent;
            border: 1px solid #1976d2;
            color: #1976d2;
            padding: 4px 12px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s ease;
          }
          
          .today-btn:hover {
            background: #1976d2;
            color: white;
          }
          
          .calendar-header {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
            background: #fafafa;
            border-bottom: 1px solid #e0e0e0;
          }
          
          .day-header {
            padding: 8px 4px;
            text-align: center;
            font-size: 12px;
            font-weight: 500;
            color: #666;
          }
          
          .calendar-grid {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
          }
          
          .mui-calendar-day {
            width: 100%;
            height: 36px;
            border: none;
            background: transparent;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            position: relative;
            transition: all 0.2s ease;
            color: #333;
            font-size: 14px;
          }
          
          .mui-calendar-day:not(.empty):hover {
            background-color: #f5f5f5;
          }
          
          .mui-calendar-day.empty {
            cursor: default;
          }
          
          .mui-calendar-day.today {
            background-color: #1976d2;
            color: white;
            border-radius: 50%;
            font-weight: 600;
          }
          
          .mui-calendar-day.today:hover {
            background-color: #1565c0;
          }
          
          .mui-calendar-day.selected:not(.today) {
            background-color: #e3f2fd;
            color: #1976d2;
            border-radius: 50%;
            font-weight: 500;
          }
          
          .mui-calendar-day.has-events .day-text {
            font-weight: 600;
          }
          
          .event-indicators {
            position: absolute;
            bottom: 2px;
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            gap: 2px;
          }
          
          .event-dot {
            width: 4px;
            height: 4px;
            border-radius: 50%;
            background-color: #1976d2;
          }
          
          .event-dot.holiday {
            background-color: #f44336;
          }
          
          .event-dot.leave {
            background-color: #ff9800;
          }
          
          .event-dot.salary_payment {
            background-color: #2196f3;
          }
          
          .event-dot.bonus {
            background-color: #4caf50;
          }
          
          .event-dot.attendance {
            background-color: #9c27b0;
          }
          
          .calendar-legend {
            padding: 12px 16px;
            border-top: 1px solid #e0e0e0;
            background: #fafafa;
          }
          
          .legend-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
            gap: 8px;
          }
          
          .legend-item {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 11px;
            color: #666;
          }
          
          .legend-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
          }
        `}</style>

        {/* Updated Navigation with Month/Year Picker */}
        <div className="calendar-navigation">
          <div className="nav-section">
            <button
              className="nav-button"
              onClick={goToPreviousMonth}
              disabled={calendarLoading}
              type="button"
            >
              <IconifyIcon icon="solar:alt-arrow-left-broken" width={16} />
            </button>
            <button
              className="month-year-text"
              onClick={() => setShowMonthYearPicker(!showMonthYearPicker)}
              style={{ cursor: 'pointer', border: 'none', background: 'transparent' }}
            >
              {monthNames[month - 1]} {year}
              <IconifyIcon icon="solar:alt-arrow-down-broken" width={12} className="ms-1" />
            </button>
            <button
              className="nav-button"
              onClick={goToNextMonth}
              disabled={calendarLoading}
              type="button"
            >
              <IconifyIcon icon="solar:alt-arrow-right-broken" width={16} />
            </button>
          </div>
          <button
            className="today-btn"
            onClick={goToToday}
            type="button"
          >
            Today
          </button>
        </div>

        {/* Month/Year Picker Modal */}
        {showMonthYearPicker && (
          <div style={{
            position: 'absolute',
            top: '50px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'white',
            border: '1px solid #e0e0e0',
            borderRadius: '8px',
            padding: '16px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1000,
            minWidth: '200px'
          }}>
            <div className="mb-3">
              <label className="form-label">Month</label>
              <select
                className="form-select form-select-sm"
                value={calendarFilters.month}
                onChange={(e) => setCalendarFilters(prev => ({ ...prev, month: parseInt(e.target.value) }))}
              >
                {monthNames.map((monthName, idx) => (
                  <option key={idx} value={idx + 1}>{monthName}</option>
                ))}
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label">Year</label>
              <select
                className="form-select form-select-sm"
                value={calendarFilters.year}
                onChange={(e) => setCalendarFilters(prev => ({ ...prev, year: parseInt(e.target.value) }))}
              >
                {generateYearOptions().map(yearOption => (
                  <option key={yearOption} value={yearOption}>{yearOption}</option>
                ))}
              </select>
            </div>
            <div className="d-flex gap-2">
              <button
                className="btn btn-primary btn-sm flex-grow-1"
                onClick={() => setShowMonthYearPicker(false)}
              >
                Apply
              </button>
              <button
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setShowMonthYearPicker(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Day Headers */}
        <div className="calendar-header">
          {dayNames.map(day => (
            <div key={day} className="day-header">{day}</div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="calendar-grid">
          {days}
        </div>

        {/* Legend */}
        <div className="calendar-legend">
          <div className="legend-grid">
            <div className="legend-item">
              <div className="legend-dot" style={{ backgroundColor: '#f44336' }}></div>
              <span>Holiday</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot" style={{ backgroundColor: '#ff9800' }}></div>
              <span>Leave</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot" style={{ backgroundColor: '#2196f3' }}></div>
              <span>Salary</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot" style={{ backgroundColor: '#4caf50' }}></div>
              <span>Bonus</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot" style={{ backgroundColor: '#9c27b0' }}></div>
              <span>Attendance</span>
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
        leave: 'warning',
        holiday: 'danger',
        salary_payment: 'info',
        bonus: 'primary',
        overtime: 'secondary'
      };
      return colors[type] || 'secondary';
    };

    const getEventIcon = (type) => {
      const icons = {
        attendance: 'solar:user-check-broken',
        leave: 'solar:calendar-remove-broken',
        holiday: 'solar:calendar-date-broken',
        salary_payment: 'solar:card-broken',
        bonus: 'solar:gift-broken',
        overtime: 'solar:clock-circle-broken'
      };
      return icons[type] || 'solar:calendar-broken';
    };

    return (
      <div className={`d-flex align-items-center p-2 border rounded mb-2 bg-${getEventColor(event.type)} bg-opacity-10`}>
        <IconifyIcon
          icon={getEventIcon(event.type)}
          className={`text-${getEventColor(event.type)} me-2`}
        />
        <div className="flex-grow-1">
          <small className="fw-semibold">
            {event.type === 'holiday' && event.name}
            {event.type === 'leave' && event.leave_type}
            {event.type === 'salary_payment' && 'Salary Payment'}
            {event.type === 'bonus' && 'Bonus Payment'}
            {event.type === 'overtime' && 'Overtime'}
          </small>
          {event.description && <div><small className="text-muted">{event.description}</small></div>}
          {event.reason && <div><small className="text-muted">{event.reason}</small></div>}
          {event.net_salary && <div><small className="text-success">৳{event.net_salary.toLocaleString()}</small></div>}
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

      {/* Backdrop for month/year picker */}
      {showMonthYearPicker && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.1)',
            zIndex: 999
          }}
          onClick={() => setShowMonthYearPicker(false)}
        />
      )}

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
            {/* <Col md={2} className="text-end">
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() => {
                  fetchEmployeeCalendar();
                  fetchStatsData();
                }}
                disabled={calendarLoading || statsLoading}
              >
                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                {(calendarLoading || statsLoading) ? 'Refreshing...' : 'Refresh Data'}
              </Button>
            </Col> */}
          </Row>
        </CardBody>
      </Card>

      {/* Updated Quick Stats */}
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
                <div className="text-center py-3">
                  <div className="spinner-border spinner-border-sm text-primary" />
                  <p className="text-muted mt-2 mb-0">Loading calendar...</p>
                </div>
              ) : calendarError ? (
                <Alert variant="warning" className="py-2 px-3">
                  <small>Unable to load calendar data</small>
                </Alert>
              ) : (
                <InteractiveCalendar />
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
                      <Col xs={4}>
                        <div className="avatar-sm bg-success bg-opacity-10 rounded mx-auto mb-1 flex-centered">
                          <IconifyIcon icon="solar:user-check-broken" className="text-success" />
                        </div>
                        <small className="text-muted d-block">Present</small>
                        <strong className="text-success">
                          {calendarData.summary.attendance_summary?.present_days || 0}
                        </strong>
                      </Col>
                      <Col xs={4}>
                        <div className="avatar-sm bg-danger bg-opacity-10 rounded mx-auto mb-1 flex-centered">
                          <IconifyIcon icon="solar:user-cross-broken" className="text-danger" />
                        </div>
                        <small className="text-muted d-block">Absent</small>
                        <strong className="text-danger">
                          {calendarData.summary.attendance_summary?.absent_days || 0}
                        </strong>
                      </Col>
                      <Col xs={4}>
                        <div className="avatar-sm bg-warning bg-opacity-10 rounded mx-auto mb-1 flex-centered">
                          <IconifyIcon icon="solar:calendar-remove-broken" className="text-warning" />
                        </div>
                        <small className="text-muted d-block">Leave</small>
                        <strong className="text-warning">
                          {calendarData.summary.attendance_summary?.leave_days || 0}
                        </strong>
                      </Col>
                    </Row>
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
                      <li className="d-flex justify-content-between">
                        <span className="text-muted">Bonuses:</span>
                        <strong className="text-info">
                          ৳{calendarData.summary.financial_summary?.total_bonuses?.toLocaleString() || '0'}
                        </strong>
                      </li>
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

          {/* Quick Actions */}
          {/* <Card className="mb-3">
            <CardHeader>
              <CardTitle as="h4">
                <IconifyIcon icon="solar:rocket-broken" className="me-2" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardBody>
              <div className="d-grid gap-2">
                <Button variant="primary" size="sm">
                  <IconifyIcon icon="solar:calendar-add-broken" className="me-2" />
                  Request Leave
                </Button>
                <Button variant="outline-primary" size="sm">
                  <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                  Check Attendance
                </Button>
                <Button variant="outline-primary" size="sm">
                  <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                  View Team
                </Button>
                <Button variant="outline-primary" size="sm">
                  <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                  Pay Slip
                </Button>
              </div>
            </CardBody>
          </Card> */}

          {/* Performance Overview */}
          {/* <Card>
            <CardHeader>
              <CardTitle as="h4">
                <IconifyIcon icon="solar:chart-broken" className="me-2" />
                Performance Overview
              </CardTitle>
            </CardHeader>
            <CardBody>
              <Row className="text-center">
                <Col xs={6} className="mb-3">
                  <div className="avatar-md bg-success bg-opacity-10 rounded mx-auto mb-2 flex-centered">
                    <IconifyIcon icon="solar:cup-broken" className="text-success fs-4" />
                  </div>
                  <h5 className="mb-1">{statsData.attendance_rate}%</h5>
                  <p className="text-muted mb-0 fs-13">Attendance Rate</p>
                </Col>
                <Col xs={6} className="mb-3">
                  <div className="avatar-md bg-info bg-opacity-10 rounded mx-auto mb-2 flex-centered">
                    <IconifyIcon icon="solar:checklist-minimalistic-broken" className="text-info fs-4" />
                  </div>
                  <h5 className="mb-1">42</h5>
                  <p className="text-muted mb-0 fs-13">Tasks Completed</p>
                </Col>
                <Col xs={6}>
                  <div className="avatar-md bg-warning bg-opacity-10 rounded mx-auto mb-2 flex-centered">
                    <IconifyIcon icon="solar:star-broken" className="text-warning fs-4" />
                  </div>
                  <h5 className="mb-1">4.8</h5>
                  <p className="text-muted mb-0 fs-13">Performance Rating</p>
                </Col>
                <Col xs={6}>
                  <div className="avatar-md bg-primary bg-opacity-10 rounded mx-auto mb-2 flex-centered">
                    <IconifyIcon icon="solar:calendar-minimalistic-broken" className="text-primary fs-4" />
                  </div>
                  <h5 className="mb-1">
                    ৳{statsData.monthly_salary.toLocaleString()}
                  </h5>
                  <p className="text-muted mb-0 fs-13">Monthly Salary</p>
                </Col>
              </Row>
            </CardBody>
          </Card> */}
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