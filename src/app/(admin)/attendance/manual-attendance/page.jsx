'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const STATUS_CYCLE = ['absent', 'present', 'late', 'half day', 'on leave', 'exchanged leave', 'holiday'];

const tableStyles = `
.manual-attendance-table-container {
  position: relative;
  max-height: calc(100vh - 300px);
  overflow: auto;
  border: 1px solid #dee2e6;
  border-radius: 0.375rem;
}

.manual-attendance-table {
  margin-bottom: 0;
  min-width: 1550px; /* Increased to accommodate leave type column */
}

.manual-attendance-table thead th {
  position: sticky;
  top: 0;
  background-color: #f8f9fa !important;
  z-index: 10;
  border-bottom: 2px solid #dee2e6;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.manual-attendance-table tbody tr:hover {
  background-color: #f8f9fa;
}

/* Scroll indicators */
.scroll-indicator {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(0,0,0,0.7);
  color: white;
  padding: 8px 12px;
  border-radius: 20px;
  z-index: 20;
  animation: pulse 2s infinite;
}

.scroll-indicator-right {
  right: 10px;
}

.scroll-indicator-left {
  left: 10px;
}

@keyframes pulse {
  0% { opacity: 0.6; }
  50% { opacity: 1; }
  100% { opacity: 0.6; }
}

/* Better mobile/tablet handling */
@media (max-width: 1200px) {
  .manual-attendance-table {
    min-width: 1750px; /* Increased for mobile */
  }
  
  .manual-attendance-table-container {
    border-radius: 0;
    margin: 0 -15px; /* Extend to edges on mobile */
  }
}
`;

const ManualAttendancePage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // PERMISSIONS: Hook for manual-attendance permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('manual-attendance', ['view', 'create', 'update']);

    // PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canManage: hasAnyPermission(['create', 'update']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update']),
        isSuperUser: isSuperUser,
        // Add helper for current operation
        canPerformCurrentOperation: (mode) => {
            if (mode === 'create') return hasPermission('create');
            if (mode === 'update') return hasPermission('update');
            return false;
        }
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);
    const [allEmployees, setAllEmployees] = useState([]);

    // Error Modal States
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [errorDetails, setErrorDetails] = useState([]);

    // Add these new states after existing state declarations
    const [leaveTypes, setLeaveTypes] = useState([]);
    const [leaveTypeSelection, setLeaveTypeSelection] = useState({}); // Track selected leave type per employee

    const [showScrollIndicators, setShowScrollIndicators] = useState(false);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const tableContainerRef = useRef(null);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Form States
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Attendance Data
    const [attendanceData, setAttendanceData] = useState([]);

    // Change Tracking States
    const [hasChanges, setHasChanges] = useState(false);
    const [originalData, setOriginalData] = useState([]);

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Notes Modal States
    const [showNotesModal, setShowNotesModal] = useState(false);
    const [selectedNotes, setSelectedNotes] = useState('');
    const [showEditNotesModal, setShowEditNotesModal] = useState(false);
    const [editingNotes, setEditingNotes] = useState('');
    const [editingEmployeeId, setEditingEmployeeId] = useState(null);


    // Check if selected date is today
    const isToday = selectedDate === new Date().toISOString().split('T')[0];

    // Helper function to convert HH:MM to HH:MM:SS format
    const formatTimeForAPI = (timeString) => {
        if (!timeString || timeString === '') return '';

        // If already in HH:MM:SS format, return as is
        if (timeString.includes(':') && timeString.split(':').length === 3) {
            return timeString;
        }

        // If in HH:MM format, add :00 seconds
        if (timeString.includes(':') && timeString.split(':').length === 2) {
            return `${timeString}:00`;
        }

        return timeString;
    };

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);



    const safeCompare = (value, compareWith) => {
        if (value === null || value === undefined) return false;
        return value.toString() === compareWith.toString();
    };

    // Add this function after existing helper functions
    const fetchLeaveTypes = useCallback(async (selectedCompany) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/?company_id=${selectedCompany}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLeaveTypes(data);
            }
        } catch (error) {
            console.error('Error fetching leave types:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setCompanies(data);
                if (data.length > 0) {
                    setSelectedCompany(data[0].id.toString());
                }
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchAllDepartments = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setDepartments(data);
            }
        } catch (error) {
            // console.error('Error fetching departments:', error);
            setDepartments([]);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchAllLocations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLocations(data);
            }
        } catch (error) {
            // console.error('Error fetching locations:', error);
            setLocations([]);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // API Functions
    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await fetchCompanies();
            await Promise.all([
                fetchAllLocations(),
                fetchAllDepartments(),
            ]);
        } catch (error) {
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchCompanies, fetchAllDepartments, fetchAllLocations, showAlert]); // Add these dependencies

    // Fetch employees and their attendance data using list_employees endpoint
    const fetchEmployeesWithAttendance = useCallback(async () => {
        if (!selectedCompany || !selectedLocation || !selectedDate) return;

        try {
            setEmployeesLoading(true);
            const params = new URLSearchParams({
                company_id: selectedCompany,
                location_id: selectedLocation, // Required by backend
                date: selectedDate,
            });

            // Add department filter if selected
            if (selectedDepartment) {
                params.append('department_id', selectedDepartment);
            }

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/list-employees/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                const employees = data.employees || [];
                setAllEmployees(employees);

                // Transform employee data with attendance records
                const attendanceData = employees.map(employee => {
                    // Get department name
                    let departmentName = 'Not Assigned';
                    let departmentId = null;
                    if (employee.department?.id && departments.length > 0) {
                        const dept = departments.find(d => d.id === employee.department.id);
                        if (dept) {
                            departmentName = dept.name;
                            departmentId = dept.id;
                        }
                    }

                    // Get location name from API response
                    let locationName = 'Not Assigned';
                    let locationId = null;
                    if (data.location) {
                        locationName = data.location.name;
                        locationId = data.location.id;
                    }

                    // Check if employee has existing attendance record
                    const attendanceRecord = employee.attendance_record;
                    const hasExistingRecord = attendanceRecord && attendanceRecord.id;
                    
                    let applied_for_leave = false;
                    let leave_link = '';
                    let status = 'absent';
                    let checkInTime = '';
                    let checkOutTime = '';
                    let manually_attendance_notes = '';
                    let checkInLocation = '';
                    let checkOutLocation = '';
                    let workhours = 0;
                    let overtimeHours = 0;
                    let recordId = null;
                    let originalLeaveId = null; // Add this to capture original leave ID

                    if (hasExistingRecord) {
                        applied_for_leave = attendanceRecord.leave_details.applied_for_leave
                        leave_link = attendanceRecord.leave_details.link
                        status = attendanceRecord.status || 'absent';
                        checkInTime = attendanceRecord.check_in_time ?
                            new Date(attendanceRecord.check_in_time).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) : '';
                        checkOutTime = attendanceRecord.check_out_time ?
                            new Date(attendanceRecord.check_out_time).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) : '';
                        manually_attendance_notes = attendanceRecord.manually_attendance_notes || '';
                        checkInLocation = attendanceRecord.check_in_location || '';
                        checkOutLocation = attendanceRecord.check_out_location || '';
                        workhours = parseFloat(attendanceRecord.workhours || 0);
                        overtimeHours = parseFloat(attendanceRecord.overtime_hours || 0);
                        recordId = attendanceRecord.id;
                        if (status === 'on leave') {
                            originalLeaveId = attendanceRecord.leave_id || null;
                        }
                    } else if (employee.is_holiday) {
                        // If no existing record and it's a holiday, set status to 'holiday'
                        status = 'holiday';
                    }

                    return {
                        id: recordId,
                        employee_id: employee.employee_id,
                        employee_name: employee.full_name,
                        department: departmentName,
                        department_id: departmentId,
                        location: locationName,
                        location_id: locationId,
                        designation: employee.designation?.title || 'Not Assigned',
                        company: data.company?.name || 'Not Assigned',
                        status: status,
                        check_in_time: checkInTime,
                        check_out_time: checkOutTime,
                        manually_attendance_notes: manually_attendance_notes,
                        check_in_location: checkInLocation,
                        check_out_location: checkOutLocation,
                        workhours: workhours,
                        overtime_hours: overtimeHours,
                        existing_record: hasExistingRecord,
                        is_holiday: employee.is_holiday,
                        original_leave_id: originalLeaveId,
                        applied_for_leave: applied_for_leave,
                        leave_link: leave_link
                    };
                });

                setAttendanceData(attendanceData);
                setOriginalData(JSON.parse(JSON.stringify(attendanceData)));
                setHasChanges(false);

                // Set initial leave type selections for existing 'on leave' records
                const initialLeaveSelections = {};
                attendanceData.forEach(emp => {
                    if (emp.status === 'on leave' && emp.original_leave_id) {
                        initialLeaveSelections[emp.employee_id] = emp.original_leave_id;
                    }
                });
                setLeaveTypeSelection(initialLeaveSelections);

            } else {
                throw new Error('Failed to fetch employees and attendance data');
            }
        } catch (error) {
            showAlert('Failed to fetch employees and attendance data', 'danger');
        } finally {
            setEmployeesLoading(false);
        }
    }, [selectedCompany, selectedLocation, selectedDate, selectedDepartment, departments, API_BASE_URL, API_TOKEN, showAlert]);

    const formatTimeHours = (decimalHours) => {
        if (!decimalHours || decimalHours === 0) return '0 hours';

        const hours = Math.floor(decimalHours);
        const minutes = Math.round((decimalHours - hours) * 60);

        if (hours === 0) {
            return `${minutes} minutes`;
        } else if (minutes === 0) {
            return `${hours} hour${hours > 1 ? 's' : ''}`;
        } else {
            return `${hours} hour${hours > 1 ? 's' : ''} ${minutes} minutes`;
        }
    };

    // Helper to check if a record has changed
    const hasRecordChanged = (current, original) => {
        if (!original) {
            // New record, always considered changed if it's in the current list
            return true;
        }

        // Deep comparison of relevant fields
        return (
            current.status !== original.status ||
            current.check_in_time !== original.check_in_time ||
            current.check_out_time !== original.check_out_time ||
            current.manually_attendance_notes !== original.manually_attendance_notes ||
            current.check_in_location !== original.check_in_location ||
            current.check_out_location !== original.check_out_location ||
            current.original_leave_id !== original.original_leave_id // Check for changes in original leave ID
        );
    };

    const createManualAttendance = async () => {
        // PERMISSIONS: Check permissions based on operation mode
        const requiredPermission = operationMode === 'create' ? 'create' : 'update';
        const hasRequiredPermission = operationMode === 'create' ? uiPermissions.canCreate : uiPermissions.canUpdate;

        if (!hasRequiredPermission) {
            showAlert(`You do not have permission to ${requiredPermission} attendance records`, 'warning');
            return;
        }

        if (!selectedCompany || !selectedLocation || !selectedDate) {
            showAlert('Please select company, location and date', 'warning');
            return;
        }

        const originalDataMap = originalData.reduce((map, emp) => {
            map[emp.employee_id] = emp;
            return map;
        }, {});

        // Identify all changed records
        const allChangedRecords = attendanceData.filter(emp => {
            const originalEmp = originalDataMap[emp.employee_id];
            const originalLeaveId = originalEmp?.original_leave_id || '';
            const currentLeaveId = leaveTypeSelection[emp.employee_id] || '';

            // 1. Check if core fields changed
            const coreFieldsChanged = hasRecordChanged(emp, originalEmp);

            // 2. Check if leave selection changed (only applies to 'on leave' status)
            const leaveSelectionChanged = emp.status === 'on leave' && currentLeaveId.toString() !== originalLeaveId.toString();

            return coreFieldsChanged || leaveSelectionChanged;
        });

        // Final list of records to send to API: must be in the current filter *and* have changes
        const recordsToUpdate = allChangedRecords.filter(changedEmp =>
            allFilteredRecords.some(filteredEmp => filteredEmp.employee_id === changedEmp.employee_id)
        );

        if (recordsToUpdate.length === 0) {
            showAlert('No records to process', 'warning');
            return;
        }

        // Validate leave type selection for employees with "on leave" status
        const onLeaveEmployees = recordsToUpdate.filter(emp => emp.status === 'on leave');
        const missingLeaveType = onLeaveEmployees.filter(emp => {
            // For existing records, check if they have either original leave ID or new selection
            if (emp.existing_record) {
                return !leaveTypeSelection[emp.employee_id] && !emp.original_leave_id;
            }
            // For new records, require selection
            return !leaveTypeSelection[emp.employee_id];
        });

        if (missingLeaveType.length > 0) {
            const employeeNames = missingLeaveType.map(emp => emp.employee_name).join(', ');
            showAlert(`Please select leave type for employees on leave: ${employeeNames}`, 'warning');
            return;
        }

        try {
            setSubmitting(true);

            // Separate employees into those with existing records and those without
            const newRecords = recordsToUpdate.filter(emp => !emp.existing_record);
            const existingRecords = recordsToUpdate.filter(emp => emp.existing_record);

            let successCount = 0;
            let errorCount = 0;
            const allErrors = [];

            // Handle new records with bulk create
            if (newRecords.length > 0) {
                try {
                    const createRequestData = {
                        date: selectedDate,
                        company_id: selectedCompany,
                        location_id: selectedLocation,
                        department_id: selectedDepartment || null,
                        employees: newRecords.map(emp => ({
                            employee_id: emp.employee_id,
                            status: emp.status,
                            check_in_time: formatTimeForAPI(emp.check_in_time),
                            check_out_time: formatTimeForAPI(emp.check_out_time),
                            manually_attendance_notes: emp.manually_attendance_notes,
                            check_in_location: emp.check_in_location,
                            check_out_location: emp.check_out_location,
                            // Add leave_id for on leave status
                            ...(emp.status === 'on leave' && { leave_id: leaveTypeSelection[emp.employee_id] })
                        }))
                    };

                    const createResponse = await fetch(
                        `${API_BASE_URL}/api/service_attendance/attendance-records/create-manual-attendance/`,
                        {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${API_TOKEN}`,
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify(createRequestData)
                        }
                    );

                    if (createResponse.ok) {
                        const createResult = await createResponse.json();
                        successCount += createResult.summary?.successful_creations || 0;
                        if (createResult.errors) {
                            allErrors.push(...createResult.errors);
                            errorCount += createResult.errors.length;
                        }
                    } else {
                        const error = await createResponse.json();
                        allErrors.push({ error: `Bulk create failed: ${error.detail}` });
                        errorCount += newRecords.length;
                    }
                } catch (error) {
                    allErrors.push({ error: `Bulk create failed: ${error.message}` });
                    errorCount += newRecords.length;
                }
            }

            // Handle existing records with individual updates
            if (existingRecords.length > 0) {
                for (const emp of existingRecords) {
                    try {
                        const updateRequestData = {
                            employee_id: emp.employee_id,
                            date: selectedDate,
                            status: emp.status,
                            check_in_time: formatTimeForAPI(emp.check_in_time),
                            check_out_time: formatTimeForAPI(emp.check_out_time),
                            manually_attendance_notes: emp.manually_attendance_notes,
                            check_in_location: emp.check_in_location,
                            check_out_location: emp.check_out_location
                        };

                        // Handle leave ID logic for existing records
                        if (emp.status === 'on leave') {
                            // Current status is 'on leave' - pass both old and new leave IDs
                            updateRequestData.old_leave_id = emp.original_leave_id || null; // From fetch response
                            updateRequestData.new_leave_id = leaveTypeSelection[emp.employee_id] || null; // From input field
                        } else if (emp.original_leave_id) {
                            // Status changed from 'on leave' to something else - pass old leave ID
                            updateRequestData.old_leave_id = emp.original_leave_id;
                        }

                        const updateResponse = await fetch(
                            `${API_BASE_URL}/api/service_attendance/attendance-records/edit-manual-attendance/`,
                            {
                                method: 'PATCH',
                                headers: {
                                    'Authorization': `Bearer ${API_TOKEN}`,
                                    'Content-Type': 'application/json',
                                },
                                body: JSON.stringify(updateRequestData)
                            }
                        );

                        if (updateResponse.ok) {
                            successCount++;
                        } else {
                            const error = await updateResponse.json();
                            allErrors.push({
                                employee_id: emp.employee_id,
                                error: error.detail || error.error || 'Update failed'
                            });
                            errorCount++;
                        }
                    } catch (error) {
                        allErrors.push({
                            employee_id: emp.employee_id,
                            error: error.message
                        });
                        errorCount++;
                    }
                }
            }

            // Show results
            if (successCount > 0) {
                const actionText = newRecords.length > 0 && existingRecords.length > 0
                    ? 'processed'
                    : newRecords.length > 0
                        ? 'created'
                        : 'updated';

                showAlert(
                    `Successfully ${actionText} ${successCount} attendance records${errorCount > 0 ? `, ${errorCount} errors occurred` : ''}`,
                    errorCount > 0 ? 'warning' : 'success'
                );

                // Reset changes and refresh data
                setHasChanges(false);
                fetchEmployeesWithAttendance();

                // Show error modal if there are errors
                if (allErrors.length > 0) {
                    setErrorDetails(allErrors);
                    setShowErrorModal(true);
                }
            } else {
                showAlert('No records were processed successfully. Check for errors.', 'danger');
                if (allErrors.length > 0) {
                    setErrorDetails(allErrors);
                    setShowErrorModal(true);
                }
            }

        } catch (error) {
            showAlert(`Failed to process attendance records: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Handle cancel changes
    const handleCancel = useCallback(() => {
        setAttendanceData(JSON.parse(JSON.stringify(originalData))); // Reset to original data
        setHasChanges(false);
    }, [originalData]);

    // ✅ PERMISSIONS: Handle status cycle click with permission check
    const handleStatusCycle = useCallback((employeeId) => {
        if (!uiPermissions.canManage) {
            showAlert('You do not have permission to modify attendance records', 'warning');
            return;
        }

        setAttendanceData(prev => {
            const updated = prev.map(emp => {
                if (emp.employee_id === employeeId) {
                    const currentIndex = STATUS_CYCLE.indexOf(emp.status);
                    const nextIndex = (currentIndex + 1) % STATUS_CYCLE.length;
                    const newStatus = STATUS_CYCLE[nextIndex];
                    const oldStatus = emp.status;

                    // Handle leave type selection changes
                    if (oldStatus === 'on leave' && newStatus !== 'on leave') {
                        // Changing from 'on leave' to something else
                        // Keep the original leave ID for backend processing, clear current selection
                        setLeaveTypeSelection(prevSelection => {
                            const newSelection = { ...prevSelection };
                            delete newSelection[employeeId];
                            return newSelection;
                        });
                    } else if (oldStatus !== 'on leave' && newStatus === 'on leave') {
                        // Changing to 'on leave' - set to original if it exists, otherwise clear
                        setLeaveTypeSelection(prevSelection => ({
                            ...prevSelection,
                            [employeeId]: emp.original_leave_id || ''
                        }));
                    }

                    return { ...emp, status: newStatus };
                }
                return emp;
            });

            setHasChanges(true);
            return updated;
        });
    }, [uiPermissions.canManage, showAlert]);



    // ✅ PERMISSIONS: Handle other attendance field updates with permission check
    const handleAttendanceUpdate = useCallback((employeeId, field, value) => {
        if (!uiPermissions.canManage) {
            showAlert('You do not have permission to modify attendance records', 'warning');
            return;
        }

        setAttendanceData(prev => {
            const updated = prev.map(emp => {
                if (emp.employee_id === employeeId) {
                    const updatedEmp = { ...emp, [field]: value };

                    if (field === 'check_in_time' || field === 'check_out_time') {
                        if (updatedEmp.check_in_time && updatedEmp.check_out_time) {
                            const checkIn = new Date(`2000-01-01T${updatedEmp.check_in_time}`);
                            const checkOut = new Date(`2000-01-01T${updatedEmp.check_out_time}`);
                            const diffMs = checkOut - checkIn;
                            const diffHours = diffMs / (1000 * 60 * 60);

                            if (diffHours > 0) {
                                updatedEmp.workhours = diffHours;
                                updatedEmp.overtime_hours = Math.max(0, diffHours - 8);
                            }
                        }
                    }

                    return updatedEmp;
                }
                return emp;
            });

            setHasChanges(true);
            return updated;
        });
    }, [uiPermissions.canManage, showAlert]);

    // Add this function after handleAttendanceUpdate
    const handleLeaveTypeSelection = useCallback((employeeId, leaveTypeId) => {
        if (!uiPermissions.canManage) {
            showAlert('You do not have permission to modify attendance records', 'warning');
            return;
        }

        setLeaveTypeSelection(prev => ({
            ...prev,
            [employeeId]: leaveTypeId
        }));
        setHasChanges(true);
    }, [uiPermissions.canManage, showAlert]);

    // Handle notes view modal
    const handleNotesView = useCallback((notes) => {
        setSelectedNotes(notes || 'No remarks available');
        setShowNotesModal(true);
    }, []);

    // ✅ PERMISSIONS: Handle notes edit modal with permission check
    const handleNotesEdit = useCallback((employeeId, currentNotes) => {
        if (!uiPermissions.canManage) {
            showAlert('You do not have permission to modify attendance records', 'warning');
            return;
        }

        setEditingEmployeeId(employeeId);
        setEditingNotes(currentNotes || '');
        setShowEditNotesModal(true);
    }, [uiPermissions.canManage, showAlert]);

    // Handle notes save
    const handleNotesSave = useCallback(() => {
        if (editingEmployeeId) {
            handleAttendanceUpdate(editingEmployeeId, 'manually_attendance_notes', editingNotes);
        }
        setShowEditNotesModal(false);
        setEditingEmployeeId(null);
        setEditingNotes('');
    }, [editingEmployeeId, editingNotes, handleAttendanceUpdate]);

    // Handle notes cancel
    const handleNotesCancel = useCallback(() => {
        setShowEditNotesModal(false);
        setEditingEmployeeId(null);
        setEditingNotes('');
    }, []);



    // ✅ PERMISSIONS: Modified initial data loading with permission check
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            // console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchInitialData]);

    // Company change handler
    useEffect(() => {
        if (selectedCompany) {
            setSelectedDepartment('');
            setAttendanceData([]);
            setOriginalData([]);
            setHasChanges(false);
            setLeaveTypeSelection({}); // Clear leave type selections

            // Auto-select first location when company changes - FIXED
            const companyLocations = locations.filter(location =>
                location && location.company && safeCompare(location.company, selectedCompany)
            );
            if (companyLocations.length > 0) {
                setSelectedLocation(companyLocations[0].id.toString());
            } else {
                setSelectedLocation('');
            }

            // Fetch leave types for the new company
            fetchLeaveTypes(selectedCompany);
        } else {
            // Clear everything when no company is selected
            setSelectedLocation('');
            setSelectedDepartment('');
            setAttendanceData([]);
            setOriginalData([]);
            setHasChanges(false);
            setLeaveTypes([]);
            setLeaveTypeSelection({});
        }
    }, [selectedCompany, locations, fetchLeaveTypes]);

    // Location change handler
    useEffect(() => {
        if (selectedLocation) {
            // Clear attendance data when location changes to prevent showing wrong data
            setAttendanceData([]);
            setOriginalData([]);
            setHasChanges(false);
        }
    }, [selectedLocation]);

    // ✅ PERMISSIONS: Load employees and attendance data when all required filters are selected
    useEffect(() => {
        if (selectedCompany && selectedLocation && selectedDate && !hasChanges && uiPermissions.canView) {
            fetchEmployeesWithAttendance();
        } else if (!selectedCompany || !selectedLocation || !selectedDate) {
            // Clear data when required filters are not selected
            setAttendanceData([]);
            setOriginalData([]);
            setHasChanges(false);
        }
    }, [selectedCompany, selectedLocation, selectedDepartment, selectedDate, hasChanges, fetchEmployeesWithAttendance, uiPermissions.canView]);

    // Filter and search employees - NO PAGINATION
    const allFilteredRecords = useMemo(() => {
        let filtered = attendanceData;

        // Filter by department (employees are already filtered by location in backend)
        if (selectedDepartment) {
            filtered = filtered.filter(emp => {
                // Match department by ID
                return emp.department_id && safeCompare(emp.department_id, selectedDepartment);
            });
        }

        // Filter by search term
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(emp =>
                emp.employee_name?.toLowerCase().includes(searchLower) ||
                emp.employee_id?.toString().includes(searchTerm.trim())
            );
        }

        return filtered;
    }, [attendanceData, selectedDepartment, searchTerm]);

    // Add touch support for better mobile experience
    const addTouchSupport = useCallback(() => {
        const container = tableContainerRef.current;
        if (!container) return;

        let isScrolling = false;
        let startX = 0;
        let scrollLeft = 0;

        const handleTouchStart = (e) => {
            isScrolling = true;
            startX = e.touches[0].pageX - container.offsetLeft;
            scrollLeft = container.scrollLeft;
        };

        const handleTouchMove = (e) => {
            if (!isScrolling) return;
            e.preventDefault();
            const x = e.touches[0].pageX - container.offsetLeft;
            const walk = (x - startX) * 2; // Multiply by 2 for faster scrolling
            container.scrollLeft = scrollLeft - walk;
        };

        const handleTouchEnd = () => {
            isScrolling = false;
        };

        container.addEventListener('touchstart', handleTouchStart);
        container.addEventListener('touchmove', handleTouchMove);
        container.addEventListener('touchend', handleTouchEnd);

        return () => {
            container.removeEventListener('touchstart', handleTouchStart);
            container.removeEventListener('touchmove', handleTouchMove);
            container.removeEventListener('touchend', handleTouchEnd);
        };
    }, []);

    // Add effect to initialize touch support
    useEffect(() => {
        const cleanup = addTouchSupport();
        return cleanup;
    }, [addTouchSupport]);

    // Add this function to handle scroll detection
    const handleScroll = useCallback((e) => {
        const container = e.target;
        const scrollLeft = container.scrollLeft;
        const scrollWidth = container.scrollWidth;
        const clientWidth = container.clientWidth;

        setCanScrollLeft(scrollLeft > 0);
        setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }, []);

    // Add scroll indicator check effect
    useEffect(() => {
        const container = tableContainerRef.current;
        if (container) {
            const hasHorizontalScroll = container.scrollWidth > container.clientWidth;
            setShowScrollIndicators(hasHorizontalScroll);

            if (hasHorizontalScroll) {
                setCanScrollRight(true);
                setCanScrollLeft(false);
            }
        }
    }, [allFilteredRecords]);

    const getStatusColor = (status) => {
        const statusColors = {
            'present': 'success',
            'absent': 'danger',
            'late': 'warning',
            'half day': 'info',
            'on leave': 'secondary',
            'exchanged leave': 'primary',
            'holiday': 'info',
        };
        return statusColors[status] || 'secondary';
    };

    // Get current operation mode
    const hasAnyExistingRecords = attendanceData.some(emp => emp.existing_record);
    const operationMode = hasAnyExistingRecords ? 'update' : 'create';

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Attendance Management" title="Manual Attendance" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Checking permissions...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (loading) {
        return (
            <>
                <PageTitle subName="Attendance Management" title="Manual Attendance" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading system data...</p>
                                <div className="d-flex justify-content-center gap-3 mt-3">
                                    <Badge bg="primary">Companies</Badge>
                                    <Badge bg="primary">Locations</Badge>
                                    <Badge bg="primary">Departments</Badge>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        // ✅ PERMISSIONS: PageAccessGuard wrapper
        <PageAccessGuard featureName="manual-attendance" requiredAction="view">
            <>
                <PageTitle subName="Attendance Management" title="Manual Attendance" />

                {/* Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Main Content with sticky footer */}
                <Row>
                    <Col xl={12}>
                        <Card style={{ position: 'relative', minHeight: '70vh' }}>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Manual Attendance Management
                                        {hasChanges && (
                                            <Badge bg="warning" className="ms-2">
                                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                                Changes Pending
                                            </Badge>
                                        )}
                                    </CardTitle>
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Date <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={selectedDate}
                                                onChange={(e) => setSelectedDate(e.target.value)}
                                                max={new Date().toISOString().split('T')[0]}
                                                disabled={hasChanges || uiPermissions.isReadOnly}
                                            />
                                            {hasAnyExistingRecords && (
                                                <small className="text-info">
                                                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                                    Update mode: Modifying existing records
                                                </small>
                                            )}
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Company <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={(e) => setSelectedCompany(e.target.value)}
                                                disabled={hasChanges || uiPermissions.isReadOnly}
                                            >
                                                <option value="">Select Company</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Location <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                value={selectedLocation}
                                                onChange={(e) => setSelectedLocation(e.target.value)}
                                                disabled={!selectedCompany || hasChanges || uiPermissions.isReadOnly}
                                            >
                                                <option value="">
                                                    {selectedCompany ? 'Select Location' : 'Select Company First'}
                                                </option>
                                                {locations
                                                    .filter(location => !selectedCompany || safeCompare(location.company, selectedCompany))
                                                    .map(location => (
                                                        <option key={location.id} value={location.id}>
                                                            {location.name}
                                                        </option>
                                                    ))}
                                            </Form.Select>
                                            {selectedCompany && !selectedLocation && !hasChanges && !uiPermissions.isReadOnly && (
                                                <small className="text-primary">
                                                    <IconifyIcon icon="solar:arrow-up-broken" className="me-1" />
                                                    Please select a location to continue
                                                </small>
                                            )}
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Department</Form.Label>
                                            <Form.Select
                                                value={selectedDepartment}
                                                onChange={(e) => setSelectedDepartment(e.target.value)}
                                                disabled={!selectedCompany || hasChanges || uiPermissions.isReadOnly}
                                            >
                                                <option value="">All Departments</option>
                                                {departments
                                                    .filter(dept => {
                                                        if (!selectedCompany) return false;

                                                        // Check if department belongs to selected company
                                                        const belongsToCompany = safeCompare(dept.company, selectedCompany);

                                                        if (selectedLocation) {
                                                            // If location is selected, check both company and location
                                                            const belongsToLocation = safeCompare(dept.location, selectedLocation);
                                                            return belongsToCompany && belongsToLocation;
                                                        }

                                                        // If no location selected, just check company
                                                        return belongsToCompany;
                                                    })
                                                    .map(dept => (
                                                        <option key={dept.id} value={dept.id}>
                                                            {dept.name}
                                                        </option>
                                                    ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by name or employee ID..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {selectedCompany && selectedLocation && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            <strong>Selected:</strong> Company: {companies.find(c => c && c.id && safeCompare(c.id, selectedCompany))?.name || 'Unknown'}
                                            {' • Location: '}{locations.find(l => l && l.id && safeCompare(l.id, selectedLocation))?.name || 'Unknown'}
                                            {selectedDepartment && (
                                                <span> • Department Filter: {departments.find(d => d && d.id && safeCompare(d.id, selectedDepartment))?.name || 'Unknown'}</span>
                                            )}
                                            {searchTerm && <span> • Search: &quot;{searchTerm}&quot;</span>}
                                            <span> • Showing {allFilteredRecords.length} employee{allFilteredRecords.length !== 1 ? 's' : ''}</span>
                                        </small>
                                        {hasChanges && (
                                            <div className="mt-2">
                                                <Alert variant="warning" className="py-2 mb-0">
                                                    <small>
                                                        <IconifyIcon icon="solar:danger-broken" className="me-1" />
                                                        You have unsaved changes. Filters are disabled until you save or cancel your changes.
                                                    </small>
                                                </Alert>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Instructions */}
                                {selectedCompany && selectedLocation && !uiPermissions.isReadOnly && (
                                    <div className="mt-3">
                                        <div className="bg-light rounded p-3">
                                            <h6 className="mb-2">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                Instructions
                                            </h6>
                                            <small className="text-muted">
                                                1. Use department filter and search to find specific employees<br />
                                                2. Click on status buttons to cycle through: absent → present → late → half day → on leave → exchanged leave → holiday → absent<br />
                                                3. Edit attendance details directly in the table fields<br />
                                                4. <strong>On laptops:</strong> Use horizontal scroll or swipe gestures to view all columns<br />
                                                5. Review all entries before clicking &quot;{operationMode === 'create' ? 'Create' : 'Update'} Attendance&quot;<br />
                                                6. Use &quot;Cancel Changes&quot; to reset all modifications
                                            </small>
                                        </div>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0" style={{ paddingBottom: '100px' }}>
                                <style dangerouslySetInnerHTML={{ __html: tableStyles }} />
                                {!selectedCompany || !selectedLocation ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:buildings-broken" className="fs-48 text-primary mb-3" />
                                        <h5 className="text-primary">Setup Required</h5>
                                        <p className="text-muted mb-3">
                                            Please select both company and location to load employees.
                                        </p>
                                        <div className="d-flex justify-content-center gap-3">
                                            <Badge bg={selectedCompany ? 'success' : 'secondary'}>
                                                Company {selectedCompany ? '✓' : 'Required'}
                                            </Badge>
                                            <Badge bg={selectedLocation ? 'success' : 'secondary'}>
                                                Location {selectedLocation ? '✓' : 'Required'}
                                            </Badge>
                                        </div>
                                    </div>
                                ) : employeesLoading ? (
                                    <div className="text-center py-5">
                                        <Spinner animation="border" variant="primary" />
                                        <p className="mt-2">Loading employees and attendance data...</p>
                                    </div>
                                ) : allFilteredRecords.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:users-group-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">
                                            {attendanceData.length === 0 ?
                                                'No Employees Found' :
                                                'No Matching Results'
                                            }
                                        </h5>
                                        <p className="text-muted mb-3">
                                            {attendanceData.length === 0 ?
                                                'No employees found for the selected company and filters.' :
                                                'No employees match your current filters. Try adjusting your search criteria.'
                                            }
                                        </p>
                                    </div>
                                ) : (
                                    <div
                                        ref={tableContainerRef}
                                        className="manual-attendance-table-container position-relative"
                                        onScroll={handleScroll}
                                    >

                                        <Table className="manual-attendance-table align-middle text-nowrap table-hover">
                                            <thead>
                                                <tr>
                                                    <th style={{ width: '60px', minWidth: '60px' }}>#</th>
                                                    <th style={{ width: '200px', minWidth: '200px' }}>Employee</th>
                                                    <th style={{ width: '180px', minWidth: '180px' }}>Department & Location</th>
                                                    <th style={{ width: '120px', minWidth: '120px' }}>Status</th>

                                                    {/* Conditionally show Leave Type column if any employee has "on leave" status */}
                                                    {allFilteredRecords.some(emp => emp.status === 'on leave') && (
                                                        <th style={{ width: '150px', minWidth: '150px' }}>Leave Type</th>
                                                    )}

                                                    <th style={{ width: '110px', minWidth: '110px' }}>Check In</th>
                                                    <th style={{ width: '110px', minWidth: '110px' }}>Check Out</th>
                                                    <th style={{ width: '140px', minWidth: '140px' }}>Check In Location</th>
                                                    <th style={{ width: '140px', minWidth: '140px' }}>Check Out Location</th>
                                                    <th style={{ width: '80px', minWidth: '80px' }}>Hours</th>
                                                    <th style={{ width: '80px', minWidth: '80px' }}>Overtime</th>
                                                    <th style={{ width: '200px', minWidth: '200px' }}>Remarks</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {/* Your existing tbody content remains the same */}
                                                {allFilteredRecords.map((employee, idx) => (
                                                    <tr key={employee.employee_id}>
                                                        {/* Existing columns remain the same */}
                                                        <td>{idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center">
                                                                <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                                </div>
                                                                <div>
                                                                    <span className="fw-medium">{employee.employee_name}</span>
                                                                    <br />
                                                                    <small className="text-muted">ID: {employee.employee_id}</small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-primary">{employee.department}</div>
                                                                <small className="text-muted">{employee.location}</small>
                                                                <br />
                                                                <small className="text-muted">{employee.designation}</small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {employee.applied_for_leave && employee.leave_link && (
                                                                <div className="mb-1">
                                                                    <a
                                                                        href={employee.leave_link}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="text-primary fw-medium small"
                                                                        style={{ textDecoration: 'none' }}
                                                                        onMouseEnter={e => e.target.style.textDecoration = 'underline'}
                                                                        onMouseLeave={e => e.target.style.textDecoration = 'none'}
                                                                    >
                                                                        *Applied for leave
                                                                    </a>
                                                                </div>
                                                            )}
                                                            <Button
                                                                variant={`outline-${getStatusColor(employee.status)}`}
                                                                size="sm"
                                                                onClick={() => handleStatusCycle(employee.employee_id)}
                                                                disabled={submitting || uiPermissions.isReadOnly}
                                                                style={{ minWidth: '90px' }}
                                                                title={uiPermissions.isReadOnly ? "Read-only access" : "Click to cycle status"}
                                                            >
                                                                {employee.status}
                                                            </Button>
                                                        </td>

                                                        {/* NEW: Leave Type Selection Column - conditionally render */}
                                                        {allFilteredRecords.some(emp => emp.status === 'on leave') && (
                                                            employee.status === 'on leave' ? (
                                                                <td>
                                                                    <Form.Select
                                                                        size="sm"
                                                                        value={leaveTypeSelection[employee.employee_id] || employee.original_leave_id || ''}
                                                                        onChange={(e) => handleLeaveTypeSelection(employee.employee_id, e.target.value)}
                                                                        disabled={submitting || uiPermissions.isReadOnly}
                                                                        style={{ minWidth: '150px' }}
                                                                        className={(!leaveTypeSelection[employee.employee_id] && !employee.original_leave_id) ? 'border-warning' : ''}
                                                                    >
                                                                        <option value="">Select Leave Type</option>
                                                                        {leaveTypes.map(leaveType => (
                                                                            <option key={leaveType.id} value={leaveType.id}>
                                                                                {leaveType.leave_type}
                                                                            </option>
                                                                        ))}
                                                                    </Form.Select>
                                                                    {(!leaveTypeSelection[employee.employee_id] && !employee.original_leave_id) && (
                                                                        <small className="text-warning">
                                                                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                                                            Required
                                                                        </small>
                                                                    )}
                                                                    {employee.existing_record && employee.original_leave_id && (
                                                                        <small className="text-muted d-block mt-1">
                                                                            Original: {leaveTypes.find(lt => lt.id.toString() === employee.original_leave_id.toString())?.leave_type || 'Unknown'}
                                                                        </small>
                                                                    )}
                                                                </td>
                                                            ) : (
                                                                <td>
                                                                    <small className="text-muted">N/A</small>
                                                                </td>
                                                            )
                                                        )}

                                                        {/* Existing time and location columns remain the same */}
                                                        <td>
                                                            <Form.Control
                                                                type="time"
                                                                size="sm"
                                                                value={employee.check_in_time}
                                                                onChange={(e) => handleAttendanceUpdate(employee.employee_id, 'check_in_time', e.target.value)}
                                                                disabled={submitting || uiPermissions.isReadOnly}
                                                            />
                                                        </td>
                                                        <td>
                                                            <Form.Control
                                                                type="time"
                                                                size="sm"
                                                                value={employee.check_out_time}
                                                                onChange={(e) => handleAttendanceUpdate(employee.employee_id, 'check_out_time', e.target.value)}
                                                                disabled={submitting || uiPermissions.isReadOnly}
                                                            />
                                                        </td>
                                                        <td>
                                                            <Form.Control
                                                                type="text"
                                                                size="sm"
                                                                placeholder="Location..."
                                                                value={employee.check_in_location}
                                                                onChange={(e) => handleAttendanceUpdate(employee.employee_id, 'check_in_location', e.target.value)}
                                                                disabled={submitting || uiPermissions.isReadOnly}
                                                            />
                                                        </td>
                                                        <td>
                                                            <Form.Control
                                                                type="text"
                                                                size="sm"
                                                                placeholder="Location..."
                                                                value={employee.check_out_location}
                                                                onChange={(e) => handleAttendanceUpdate(employee.employee_id, 'check_out_location', e.target.value)}
                                                                disabled={submitting || uiPermissions.isReadOnly}
                                                            />
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {formatTimeHours(employee.workhours || 0)}

                                                                {/* {employee.workhours ? `${employee.workhours.toFixed(1)}h` : '--'} */}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg={employee.overtime_hours > 0 ? "warning" : "secondary"} className="fs-12">
                                                                {formatTimeHours(employee.overtime_hours || 0)}
                                                                {/* {employee.overtime_hours ? `${employee.overtime_hours.toFixed(1)}h` : '0h'} */}
                                                            </Badge>
                                                        </td>

                                                        {/* Existing notes column remains the same */}
                                                        <td>
                                                            <div>
                                                                {employee.manually_attendance_notes ? (
                                                                    <div>
                                                                        <small className="text-muted">
                                                                            {employee.manually_attendance_notes.length > 15
                                                                                ? `${employee.manually_attendance_notes.substring(0, 15)}...`
                                                                                : employee.manually_attendance_notes
                                                                            }
                                                                        </small>
                                                                        {employee.manually_attendance_notes.length > 15 && (
                                                                            <Button
                                                                                variant="link"
                                                                                size="sm"
                                                                                className="p-0 ms-1 text-decoration-none"
                                                                                onClick={() => handleNotesView(employee.manually_attendance_notes)}
                                                                            >
                                                                                <small>View More</small>
                                                                            </Button>
                                                                        )}
                                                                        <br />
                                                                        {!uiPermissions.isReadOnly && (
                                                                            <Button
                                                                                variant="link"
                                                                                size="sm"
                                                                                className="p-0 text-decoration-none"
                                                                                onClick={() => handleNotesEdit(employee.employee_id, employee.manually_attendance_notes)}
                                                                                disabled={submitting}
                                                                            >
                                                                                <small>
                                                                                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                                                                    Edit
                                                                                </small>
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    <div>
                                                                        <small className="text-muted">No remarks</small>
                                                                        <br />
                                                                        {!uiPermissions.isReadOnly && (
                                                                            <Button
                                                                                variant="link"
                                                                                size="sm"
                                                                                className="p-0 text-decoration-none"
                                                                                onClick={() => handleNotesEdit(employee.employee_id, '')}
                                                                                disabled={submitting}
                                                                            >
                                                                                <small>
                                                                                    <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                                                                    Add Remarks
                                                                                </small>
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                )}
                            </CardBody>

                            {/* ✅ PERMISSIONS: Sticky Bottom Footer with permission checks */}
                            <CardFooter
                                style={{
                                    position: 'sticky',
                                    bottom: '0',
                                    backgroundColor: '#fff',
                                    borderTop: '1px solid #dee2e6',
                                    zIndex: 1000,
                                    boxShadow: '0 -2px 10px rgba(0,0,0,0.1)'
                                }}
                            >
                                <div className="d-flex justify-content-between align-items-center">
                                    <div className="text-muted">
                                        Showing {allFilteredRecords.length} employee{allFilteredRecords.length !== 1 ? 's' : ''}
                                        {hasChanges && (
                                            <Badge bg="warning" className="ms-2">
                                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                                Changes Pending
                                            </Badge>
                                        )}
                                        {uiPermissions.isReadOnly && (
                                            <Badge bg="secondary" className="ms-2">
                                                Read Only Access
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="d-flex gap-2">
                                        {hasChanges && uiPermissions.canManage && (
                                            <Button
                                                variant="outline-secondary"
                                                onClick={handleCancel}
                                                disabled={submitting}
                                            >
                                                <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                Cancel Changes
                                            </Button>
                                        )}

                                        {/* PERMISSIONS: Only show save button if user can manage */}
                                        {((operationMode === 'create' && uiPermissions.canCreate) ||
                                            (operationMode === 'update' && uiPermissions.canUpdate)) && (
                                                <Button
                                                    variant="primary"
                                                    onClick={createManualAttendance}
                                                    disabled={submitting || allFilteredRecords.length === 0}
                                                >
                                                    {submitting ? (
                                                        <>
                                                            <Spinner animation="border" size="sm" className="me-1" />
                                                            {operationMode === 'create' ? 'Creating...' : 'Updating...'}
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                            {operationMode === 'create' ? 'Create Attendance' : 'Update Attendance'}
                                                        </>
                                                    )}
                                                </Button>
                                            )}
                                    </div>
                                </div>
                            </CardFooter>
                        </Card>
                    </Col>
                </Row>

                {/* Notes Modal (View) */}
                <Modal show={showNotesModal} onHide={() => setShowNotesModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:notes-broken" className="me-2" />
                            Remarks
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="p-3">
                            <div className="border rounded p-3 bg-light">
                                <pre className="mb-0" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                                    {selectedNotes}
                                </pre>
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowNotesModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* ✅ PERMISSIONS: Edit Notes Modal with permission check */}
                <Modal show={showEditNotesModal} onHide={handleNotesCancel} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            {editingNotes ? 'Edit Remarks' : 'Add Remarks'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="p-3">
                            <Form.Group>
                                <Form.Label>Remarks</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={6}
                                    value={editingNotes}
                                    onChange={(e) => setEditingNotes(e.target.value)}
                                    placeholder="Enter remarks here..."
                                    disabled={submitting || uiPermissions.isReadOnly}
                                />
                                <Form.Text className="text-muted">
                                    Add any relevant information about this employee&apos;s attendance.
                                </Form.Text>
                            </Form.Group>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleNotesCancel} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleNotesSave}
                            disabled={submitting || uiPermissions.isReadOnly}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Save Remarks
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
                {/* Error Response Modal */}
                <Modal show={showErrorModal} onHide={() => setShowErrorModal(false)} centered size="lg">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2 text-danger" />
                            Operation Errors
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="p-3">
                            {errorDetails.length > 0 && (
                                <div>
                                    <h6>The following errors occurred:</h6>
                                    <div className="mt-3">
                                        {errorDetails.map((error, index) => (
                                            <Alert key={index} variant="danger" className="mb-2">
                                                <div className="d-flex align-items-start">
                                                    <IconifyIcon icon="solar:close-circle-broken" className="me-2 mt-1 text-danger" />
                                                    <div>
                                                        {error.employee_id && (
                                                            <div className="fw-medium">Employee ID: {error.employee_id}</div>
                                                        )}
                                                        <div>{error.error}</div>
                                                    </div>
                                                </div>
                                            </Alert>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowErrorModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default ManualAttendancePage;