'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const EmployeeSpecificHolidayPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Day options
    const DAY_CHOICES = [
        { value: 'monday', label: 'Monday' },
        { value: 'tuesday', label: 'Tuesday' },
        { value: 'wednesday', label: 'Wednesday' },
        { value: 'thursday', label: 'Thursday' },
        { value: 'friday', label: 'Friday' },
        { value: 'saturday', label: 'Saturday' },
        { value: 'sunday', label: 'Sunday' }
    ];

    // Add after DAY_CHOICES definition
    const SearchableEmployeeDropdown = ({
        employees,
        value,
        onChange,
        placeholder = "Select Employee",
        isInvalid = false,
        name = "employee",
        disabled = false
    }) => {
        const [isOpen, setIsOpen] = useState(false);
        const [searchTerm, setSearchTerm] = useState('');
        const [selectedEmployee, setSelectedEmployee] = useState(null);
        const dropdownRef = useRef(null);

        useEffect(() => {
            if (value) {
                const employee = employees.find(emp =>
                    emp.employee_id?.toString() === value.toString()
                );
                setSelectedEmployee(employee);
            } else {
                setSelectedEmployee(null);
            }
        }, [value, employees]);

        useEffect(() => {
            const handleClickOutside = (event) => {
                if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                    setIsOpen(false);
                    setSearchTerm('');
                }
            };

            if (isOpen) {
                document.addEventListener('mousedown', handleClickOutside);
            }

            return () => {
                document.removeEventListener('mousedown', handleClickOutside);
            };
        }, [isOpen]);

        const filteredEmployees = useMemo(() => {
            if (!searchTerm) return employees;
            return employees.filter(employee =>
                `${employee.employee_full_name}`
                    .toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_id?.toString().toLowerCase().includes(searchTerm.toLowerCase())
            );
        }, [employees, searchTerm]);

        const handleSelect = (employee) => {
            setSelectedEmployee(employee);
            onChange({
                target: {
                    name: name,
                    value: employee.employee_id
                }
            });
            setIsOpen(false);
            setSearchTerm('');
        };

        return (
            <div className="position-relative" ref={dropdownRef}>
                <div
                    className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
                    style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
                    onClick={() => !disabled && setIsOpen(!isOpen)}
                >
                    <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                        {selectedEmployee ?
                            `${selectedEmployee.employee_full_name} (ID: ${selectedEmployee.employee_id})` :
                            placeholder
                        }
                    </span>
                    <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
                </div>

                {isOpen && !disabled && (
                    <div
                        className="dropdown-menu show w-100 shadow-lg"
                        style={{
                            position: 'absolute',
                            top: '100%',
                            left: 0,
                            right: 0,
                            zIndex: 1050,
                            maxHeight: '350px',
                            overflow: 'auto'
                        }}
                    >
                        <div className="p-2">
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search employees by name or ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                autoFocus
                            />
                        </div>

                        {filteredEmployees.length === 0 ? (
                            <div className="dropdown-item-text text-muted text-center py-3">
                                No employees found
                            </div>
                        ) : (
                            filteredEmployees.map(employee => (
                                <button
                                    key={employee.employee_id}
                                    type="button"
                                    className="dropdown-item d-flex align-items-center"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleSelect(employee);
                                    }}
                                >
                                    <div className="me-2">
                                        <div className="avatar-xs bg-light rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:user-broken" className="text-muted fs-12" />
                                        </div>
                                    </div>
                                    <div className="flex-grow-1">
                                        <div className="fw-medium">
                                            {employee.employee_full_name}
                                        </div>
                                        <small className="text-muted">ID: {employee.employee_id}</small>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>
        );
    };

    // Basic States
    const [holidays, setHolidays] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [dayFilter, setDayFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Bulk update filter states
    const [bulkCompanyFilter, setBulkCompanyFilter] = useState('');
    const [bulkDepartmentFilter, setBulkDepartmentFilter] = useState('');
    const [bulkDesignationFilter, setBulkDesignationFilter] = useState('');
    const [bulkLocationFilter, setBulkLocationFilter] = useState('');

    const [utils, setUtils] = useState({
        companies: [],
        departments: [],
        designations: [],
        locations: [],
        employees: []
    });

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showBulkUpdateModal, setShowBulkUpdateModal] = useState(false);

    // Form states
    const [selectedHoliday, setSelectedHoliday] = useState(null);
    const [formData, setFormData] = useState({
        employee: '',
        holiday_days: []
    });

    // Bulk update states
    const [bulkUpdateData, setBulkUpdateData] = useState({
        employees: []
    });
    const [selectedEmployees, setSelectedEmployees] = useState([]);
    const [selectedDays, setSelectedDays] = useState([]);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-specific-holidays', [
        'view', 'create', 'update', 'delete'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // ==================== API FUNCTIONS ====================

    const fetchHolidays = useCallback(async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (companyFilter) params.append('company_id', companyFilter);

            const response = await fetch(`${API_BASE_URL}/api/business_company/employee-specific/fetch-employee-specific-holidays/?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setHolidays(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch employee specific holidays');
            }
        } catch (error) {
            showAlert('Failed to fetch employee specific holidays', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, companyFilter, showAlert]);

    const fetchUtils = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/employee-specific/fetch-utils/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            })
            if (response.ok) {
                const data = await response.json();
                setUtils({
                    companies: Array.isArray(data.companies) ? data.companies : [],
                    departments: Array.isArray(data.departments) ? data.departments : [],
                    designations: Array.isArray(data.designations) ? data.designations : [],
                    locations: Array.isArray(data.locations) ? data.locations : [],
                    employees: Array.isArray(data.employees) ? data.employees : []
                });
                setCompanies(Array.isArray(data.companies) ? data.companies : []);
                setEmployees(Array.isArray(data.employees) ? data.employees : []);
            }
        } catch (error) {
            console.error('Error fetching utils:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        fetchHolidays();
        fetchUtils();
    }, [fetchHolidays, fetchUtils]);

    // ==================== FORM HANDLERS ====================

    const validateForm = () => {
        const errors = {};
        if (!formData.employee) errors.employee = 'Employee is required';
        if (!formData.holiday_days || formData.holiday_days.length === 0) {
            errors.holiday_days = 'At least one holiday day must be selected';
        }
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const handleDayToggle = (day) => {
        setFormData(prev => {
            const currentDays = prev.holiday_days || [];
            const newDays = currentDays.includes(day)
                ? currentDays.filter(d => d !== day)
                : [...currentDays, day];
            return { ...prev, holiday_days: newDays };
        });
        if (formErrors.holiday_days) {
            setFormErrors(prev => ({ ...prev, holiday_days: '' }));
        }
    };

    const resetForm = () => {
        setFormData({
            employee: '',
            holiday_days: []
        });
        setFormErrors({});
    };

    // ==================== CRUD OPERATIONS ====================

    const handleCreate = async () => {
        if (!validateForm()) return;

        try {
            setSubmitLoading(true);

            // Format the data to send each day as a separate holiday_days entry
            const requestData = {
                employee: formData.employee,
                holiday_days: formData.holiday_days // Keep as array, backend might need it
            };

            const response = await fetch(`${API_BASE_URL}/api/business_company/employee-specific/create-employee-specific-holidays/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(requestData),
            });

            const data = await response.json();

            if (response.ok && !data.error) {
                showAlert('Employee specific holiday created successfully', 'success');
                setShowAddModal(false);
                resetForm();
                fetchHolidays();
            } else {
                // Display error in modal
                if (data.error) {
                    if (typeof data.error === 'object') {
                        const errorMessages = Object.entries(data.error)
                            .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                            .join('\n');
                        setFormErrors(data.error);
                    } else {
                        showAlert(data.error, 'danger');
                    }
                } else {
                    showAlert('Failed to create employee specific holiday', 'danger');
                }
            }
        } catch (error) {
            showAlert('Error creating employee specific holiday', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleUpdate = async () => {
        if (!validateForm()) return;

        try {
            setSubmitLoading(true);

            const requestData = {
                employee: formData.employee,
                holiday_days: formData.holiday_days
            };

            const response = await fetch(`${API_BASE_URL}/api/business_company/employee-specific/${selectedHoliday.id}/update-employee-specific-holidays/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(requestData),
            });

            const data = await response.json();

            if (response.ok && !data.error) {
                showAlert('Employee specific holiday updated successfully', 'success');
                setShowEditModal(false);
                resetForm();
                fetchHolidays();
            } else {
                // Display error in modal
                if (data.error) {
                    if (typeof data.error === 'object') {
                        const errorMessages = Object.entries(data.error)
                            .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                            .join('\n');
                        setFormErrors(data.error);
                    } else {
                        showAlert(data.error, 'danger');
                    }
                } else {
                    showAlert('Failed to update employee specific holiday', 'danger');
                }
            }
        } catch (error) {
            showAlert('Error updating employee specific holiday', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDelete = async () => {
        try {
            setSubmitLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/employee-specific/${selectedHoliday.id}/delete-employee-specific-holidays/`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            const data = await response.json();

            if (response.ok && !data.error) {
                showAlert('Employee specific holiday deleted successfully', 'success');
                setShowDeleteModal(false);
                setSelectedHoliday(null);
                fetchHolidays();
            } else {
                showAlert(data.error || 'Failed to delete employee specific holiday', 'danger');
            }
        } catch (error) {
            showAlert('Error deleting employee specific holiday', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkUpdate = async () => {
        if (selectedEmployees.length === 0) {
            showAlert('Please select at least one employee', 'warning');
            return;
        }
        if (selectedDays.length === 0) {
            showAlert('Please select at least one holiday day', 'warning');
            return;
        }

        try {
            setSubmitLoading(true);
            const employeesData = selectedEmployees.map(empId => ({
                employee: empId,
                holiday_days: selectedDays
            }));

            const response = await fetch(`${API_BASE_URL}/api/business_company/employee-specific/bulk-update/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({ employees: employeesData }),
            });

            const data = await response.json();

            if (response.ok) {
                const successCount = data.successful || 0;
                const failedCount = data.failed || 0;
                showAlert(
                    `Bulk update completed: ${successCount} successful, ${failedCount} failed`,
                    failedCount === 0 ? 'success' : 'warning'
                );
                setShowBulkUpdateModal(false);
                setSelectedEmployees([]);
                setSelectedDays([]);
                setEmployeeSearchTerm('');
                fetchHolidays();
            } else {
                showAlert(data.error || 'Failed to perform bulk update', 'danger');
            }
        } catch (error) {
            showAlert('Error performing bulk update', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // ==================== MODAL HANDLERS ====================

    const handleOpenAddModal = () => {
        resetForm();
        setShowAddModal(true);
    };

    const handleOpenEditModal = (holiday) => {
        setSelectedHoliday(holiday);
        setFormData({
            employee: holiday.employee || '',
            holiday_days: Array.isArray(holiday.holiday_days) ? holiday.holiday_days : []
        });
        setShowEditModal(true);
    };

    const handleOpenDeleteModal = (holiday) => {
        setSelectedHoliday(holiday);
        setShowDeleteModal(true);
    };

    const handleOpenViewModal = (holiday) => {
        setSelectedHoliday(holiday);
        setShowViewModal(true);
    };

    const handleOpenBulkUpdateModal = () => {
        setSelectedEmployees([]);
        setSelectedDays([]);
        setEmployeeSearchTerm('');
        setBulkCompanyFilter('');
        setBulkDepartmentFilter('');
        setBulkDesignationFilter('');
        setBulkLocationFilter('');
        setShowBulkUpdateModal(true);
    };

    const handleEmployeeToggle = (employeeId) => {
        setSelectedEmployees(prev => {
            if (prev.includes(employeeId)) {
                return prev.filter(id => id !== employeeId);
            } else {
                return [...prev, employeeId];
            }
        });
    };

    const handleBulkDayToggle = (day) => {
        setSelectedDays(prev =>
            prev.includes(day)
                ? prev.filter(d => d !== day)
                : [...prev, day]
        );
    };

    // ==================== FILTERING & PAGINATION ====================

    const filteredHolidays = useMemo(() => {
        return holidays.filter(holiday => {
            const employeeName = holiday.employee_details?.employee_name?.toLowerCase() || '';
            const employeeId = holiday.employee?.toLowerCase() || '';
            const matchesSearch = employeeName.includes(searchTerm.toLowerCase()) ||
                employeeId.includes(searchTerm.toLowerCase());

            const matchesCompany = !companyFilter ||
                holiday.employee_details?.company_id?.toString() === companyFilter;

            const matchesDay = !dayFilter ||
                (holiday.holiday_days && holiday.holiday_days.includes(dayFilter));

            return matchesSearch && matchesCompany && matchesDay;
        });
    }, [holidays, searchTerm, companyFilter, dayFilter]);

    const paginatedHolidays = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredHolidays.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredHolidays, currentPage, itemsPerPage]);

    const totalPages = Math.ceil(filteredHolidays.length / itemsPerPage);

    // Filter utils based on company selection
    const filteredDepartments = useMemo(() => {
        if (!bulkLocationFilter) return utils.departments;
        return utils.departments.filter(dept =>
            dept.location?.toString() === bulkLocationFilter
        );
    }, [utils.departments, bulkLocationFilter]);

    const filteredDesignations = useMemo(() => {
        if (!bulkCompanyFilter) return utils.designations;
        return utils.designations.filter(desig =>
            desig.company?.toString() === bulkCompanyFilter
        );
    }, [utils.designations, bulkCompanyFilter]);

    const filteredLocations = useMemo(() => {
        if (!bulkCompanyFilter) return utils.locations;
        return utils.locations.filter(loc =>
            loc.company?.toString() === bulkCompanyFilter
        );
    }, [utils.locations, bulkCompanyFilter]);

    const filteredEmployeesForBulk = useMemo(() => {
        return utils.employees.filter(employee => {
            const fullName = employee.employee_full_name?.toLowerCase() || '';
            const empId = employee.employee_id?.toLowerCase() || '';
            const matchesSearch = fullName.includes(employeeSearchTerm.toLowerCase()) ||
                empId.includes(employeeSearchTerm.toLowerCase());

            const matchesCompany = !bulkCompanyFilter ||
                employee.employee_company?.toString() === bulkCompanyFilter;

            const matchesDepartment = !bulkDepartmentFilter ||
                employee.employee_department?.toString() === bulkDepartmentFilter;

            const matchesDesignation = !bulkDesignationFilter ||
                employee.employee_designation?.toString() === bulkDesignationFilter;

            const matchesLocation = !bulkLocationFilter ||
                employee.employee_working_location?.toString() === bulkLocationFilter;

            return matchesSearch && matchesCompany && matchesDepartment &&
                matchesDesignation && matchesLocation;
        });
    }, [utils.employees, employeeSearchTerm, bulkCompanyFilter, bulkDepartmentFilter,
        bulkDesignationFilter, bulkLocationFilter]);

    // Reset dependent filters when company changes
    useEffect(() => {
        if (bulkCompanyFilter) {
            setBulkDepartmentFilter('');
            setBulkDesignationFilter('');
            setBulkLocationFilter('');
        }
    }, [bulkCompanyFilter]);

    // ==================== UTILITY FUNCTIONS ====================

    const getEmployeeInfo = (employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId);
        return employee || null;
    };

    const formatDays = (days) => {
        if (!days || days.length === 0) return 'No days';
        return days.map(day => day.charAt(0).toUpperCase() + day.slice(1)).join(', ');
    };

    const getDayBadgeVariant = (day) => {
        const variants = {
            monday: 'primary',
            tuesday: 'success',
            wednesday: 'info',
            thursday: 'warning',
            friday: 'danger',
            saturday: 'secondary',
            sunday: 'dark'
        };
        return variants[day] || 'secondary';
    };

    // ==================== RENDER ====================

    if (permissionsLoading || loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
                <Spinner animation="border" role="status">
                    <span className="visually-hidden">Loading...</span>
                </Spinner>
            </div>
        );
    }

    return (
        <PageAccessGuard featureName="employee-specific-holidays" requiredAction="view">
            <>
                <PageTitle
                    title="Employee Specific Holidays"
                    subName="Attendance"
                />

                {/* Alert */}
                {alert.show && (
                    <Alert
                        variant={alert.type}
                        dismissible
                        onClose={() => setAlert({ show: false, message: '', type: '' })}
                        className="mb-3"
                    >
                        {alert.message}
                    </Alert>
                )}

                {/* Filters and Actions */}
                <Card className="mb-3">
                    <CardBody>
                        <Row className="g-3">
                            <Col md={3}>
                                <Form.Control
                                    type="text"
                                    placeholder="Search by employee name or ID..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </Col>
                            <Col md={2}>
                                <Form.Select
                                    value={companyFilter}
                                    onChange={(e) => setCompanyFilter(e.target.value)}
                                >
                                    <option value="">All Companies</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Col>
                            <Col md={2}>
                                <Form.Select
                                    value={dayFilter}
                                    onChange={(e) => setDayFilter(e.target.value)}
                                >
                                    <option value="">All Days</option>
                                    {DAY_CHOICES.map(day => (
                                        <option key={day.value} value={day.value}>
                                            {day.label}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Col>
                            <Col md={5} className="text-end">
                                {uiPermissions.canCreate && (
                                    <>
                                        <AppButton
                                            variant="info"
                                            className="me-2"
                                            onClick={handleOpenBulkUpdateModal}
                                        >
                                            <IconifyIcon icon="mdi:account-multiple" className="me-2" />
                                            Bulk Update
                                        </AppButton>
                                        <AppButton
                                            variant="primary"
                                            onClick={handleOpenAddModal}
                                        >
                                            <IconifyIcon icon="mdi:plus" className="me-2" />
                                            Add Holiday
                                        </AppButton>
                                    </>
                                )}
                            </Col>
                        </Row>
                    </CardBody>
                </Card>

                {/* Data Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Employee Specific Holidays List</CardTitle>
                    </CardHeader>
                    <CardBody>
                        <div className="table-responsive">
                            <Table hover className="mb-0">
                                <thead>
                                    <tr>
                                        <th>Employee ID</th>
                                        <th>Employee Name</th>
                                        <th>Location</th>
                                        <th>Department</th>
                                        <th>Designation</th>
                                        <th>Company</th>
                                        <th>Holiday Days</th>
                                        <th>Total Days</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedHolidays.length === 0 ? (
                                        <tr>
                                            <td colSpan="9" className="text-center py-4">
                                                <IconifyIcon icon="mdi:calendar-remove" className="fs-48 text-muted mb-2" />
                                                <p className="text-muted mb-0">No employee specific holidays found</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedHolidays.map((holiday) => (
                                            <tr key={holiday.id}>
                                                <td>
                                                    <span className="fw-medium">
                                                        {holiday.employee || 'N/A'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded me-2">
                                                            <div className="avatar-title text-primary">
                                                                {holiday.employee_details?.employee_name?.charAt(0) || 'E'}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <div className="fw-medium">
                                                                {holiday.employee_details?.employee_name || 'N/A'}
                                                            </div>
                                                            <small className="text-muted">
                                                                {holiday.employee_details?.designation || 'No designation'}
                                                            </small>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className="text-muted">
                                                        {holiday.employee_details?.location || '—'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="text-muted">
                                                        {holiday.employee_details?.department || '—'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="text-muted">
                                                        {holiday.employee_details?.designation || '—'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="text-muted">
                                                        {holiday.employee_details?.company || 'N/A'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="d-flex flex-wrap gap-1">
                                                        {holiday.holiday_days && holiday.holiday_days.length > 0 ? (
                                                            holiday.holiday_days.map(day => (
                                                                <Badge
                                                                    key={day}
                                                                    bg={getDayBadgeVariant(day)}
                                                                    className="px-2 py-1"
                                                                >
                                                                    {day.charAt(0).toUpperCase() + day.slice(1, 3)}
                                                                </Badge>
                                                            ))
                                                        ) : (
                                                            <span className="text-muted">No days</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>
                                                    <Badge bg="secondary" className="px-2 py-1">
                                                        {holiday.holiday_days?.length || 0} days
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <div className="d-flex gap-2">
                                                        <AppButton
                                                            variant="soft-info"
                                                            onClick={() => handleOpenViewModal(holiday)}
                                                        >
                                                            <IconifyIcon icon="solar:eye-broken" />
                                                        </AppButton>
                                                        {uiPermissions.canUpdate && (
                                                            <AppButton
                                                                variant="soft-warning"
                                                                onClick={() => handleOpenEditModal(holiday)}
                                                            >
                                                                <IconifyIcon icon="solar:pen-2-broken" />
                                                            </AppButton>
                                                        )}
                                                        {uiPermissions.canDelete && (
                                                            <AppButton
                                                                variant="soft-danger"
                                                                onClick={() => handleOpenDeleteModal(holiday)}
                                                            >
                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                                            </AppButton>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </Table>
                        </div>
                    </CardBody>
                    {totalPages > 1 && (
                        <CardFooter>
                            <div className="d-flex justify-content-between align-items-center">
                                <div className="text-muted">
                                    Showing {((currentPage - 1) * itemsPerPage) + 1} to{' '}
                                    {Math.min(currentPage * itemsPerPage, filteredHolidays.length)} of{' '}
                                    {filteredHolidays.length} entries
                                </div>
                                <div className="d-flex gap-2">
                                    <AppButton
                                        size="sm"
                                        variant="outline-primary"
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                    >
                                        <IconifyIcon icon="mdi:chevron-left" />
                                    </AppButton>
                                    {[...Array(totalPages)].map((_, index) => (
                                        <AppButton
                                            key={index}
                                            size="sm"
                                            variant={currentPage === index + 1 ? 'primary' : 'outline-primary'}
                                            onClick={() => setCurrentPage(index + 1)}
                                        >
                                            {index + 1}
                                        </AppButton>
                                    ))}
                                    <AppButton
                                        size="sm"
                                        variant="outline-primary"
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                    >
                                        <IconifyIcon icon="mdi:chevron-right" />
                                    </AppButton>
                                </div>
                            </div>
                        </CardFooter>
                    )}
                </Card>

                {/* Add Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg">
                    <Modal.Header closeButton>
                        <Modal.Title>Add Employee Specific Holiday</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Employee <span className="text-danger">*</span>
                                </Form.Label>
                                <SearchableEmployeeDropdown
                                    employees={employees}
                                    value={formData.employee}
                                    onChange={handleInputChange}
                                    placeholder="Select Employee"
                                    isInvalid={!!formErrors.employee}
                                    name="employee"
                                />
                                <Form.Control.Feedback type="invalid">
                                    {formErrors.employee}
                                </Form.Control.Feedback>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Holiday Days <span className="text-danger">*</span>
                                </Form.Label>
                                <div className="border rounded p-3">
                                    <Row className="g-2">
                                        {DAY_CHOICES.map(day => (
                                            <Col md={6} key={day.value}>
                                                <Form.Check
                                                    type="checkbox"
                                                    id={`day-${day.value}`}
                                                    label={day.label}
                                                    checked={formData.holiday_days?.includes(day.value)}
                                                    onChange={() => handleDayToggle(day.value)}
                                                />
                                            </Col>
                                        ))}
                                    </Row>
                                </div>
                                {formErrors.holiday_days && (
                                    <div className="text-danger small mt-1">
                                        {formErrors.holiday_days}
                                    </div>
                                )}
                            </Form.Group>

                            {formData.holiday_days && formData.holiday_days.length > 0 && (
                                <Alert variant="info">
                                    <IconifyIcon icon="mdi:information" className="me-2" />
                                    Selected {formData.holiday_days.length} day(s): {formatDays(formData.holiday_days)}
                                </Alert>
                            )}
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowAddModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleCreate}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner size="sm" className="me-2" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="mdi:check" className="me-2" />
                                    Create
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg">
                    <Modal.Header closeButton>
                        <Modal.Title>Edit Employee Specific Holiday</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Employee <span className="text-danger">*</span>
                                </Form.Label>
                                <SearchableEmployeeDropdown
                                    employees={employees}
                                    value={formData.employee}
                                    onChange={handleInputChange}
                                    placeholder="Select Employee"
                                    isInvalid={!!formErrors.employee}
                                    name="employee"
                                    disabled={true}
                                />
                                <Form.Text className="text-muted">
                                    Employee cannot be changed. To assign to a different employee, create a new record.
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Holiday Days <span className="text-danger">*</span>
                                </Form.Label>
                                <div className="border rounded p-3">
                                    <Row className="g-2">
                                        {DAY_CHOICES.map(day => (
                                            <Col md={6} key={day.value}>
                                                <Form.Check
                                                    type="checkbox"
                                                    id={`edit-day-${day.value}`}
                                                    label={day.label}
                                                    checked={formData.holiday_days?.includes(day.value)}
                                                    onChange={() => handleDayToggle(day.value)}
                                                />
                                            </Col>
                                        ))}
                                    </Row>
                                </div>
                                {formErrors.holiday_days && (
                                    <div className="text-danger small mt-1">
                                        {formErrors.holiday_days}
                                    </div>
                                )}
                            </Form.Group>

                            {formData.holiday_days && formData.holiday_days.length > 0 && (
                                <Alert variant="info">
                                    <IconifyIcon icon="mdi:information" className="me-2" />
                                    Selected {formData.holiday_days.length} day(s): {formatDays(formData.holiday_days)}
                                </Alert>
                            )}
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleUpdate}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner size="sm" className="me-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="mdi:check" className="me-2" />
                                    Update
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* View Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg">
                    <Modal.Header closeButton>
                        <Modal.Title>Employee Specific Holiday Details</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedHoliday && (
                            <>
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Card className="bg-light">
                                            <CardBody>
                                                <div className="d-flex align-items-center">
                                                    <div className="avatar-lg bg-primary bg-opacity-10 rounded me-3">
                                                        <div className="avatar-title text-primary fs-24">
                                                            {selectedHoliday.employee_details?.employee_name?.charAt(0) || 'E'}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <h5 className="mb-1">
                                                            {selectedHoliday.employee_details?.employee_name || 'N/A'}
                                                        </h5>
                                                        <div className="text-muted">
                                                            ID: {selectedHoliday.employee || 'N/A'}
                                                        </div>
                                                        <div className="text-muted">
                                                            {selectedHoliday.employee_details?.designation || 'No designation'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                <Row className="mb-3">
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="text-muted small">Company</label>
                                            <div className="fw-medium">
                                                {selectedHoliday.employee_details?.company || 'N/A'}
                                            </div>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="text-muted small">Total Holiday Days</label>
                                            <div className="fw-medium">
                                                {selectedHoliday.holiday_days?.length || 0} days per week
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                <div className="mb-3">
                                    <label className="text-muted small mb-2">Holiday Days</label>
                                    <div className="d-flex flex-wrap gap-2">
                                        {selectedHoliday.holiday_days && selectedHoliday.holiday_days.length > 0 ? (
                                            selectedHoliday.holiday_days.map(day => (
                                                <Badge
                                                    key={day}
                                                    bg={getDayBadgeVariant(day)}
                                                    className="px-3 py-2 fs-14"
                                                >
                                                    {day.charAt(0).toUpperCase() + day.slice(1)}
                                                </Badge>
                                            ))
                                        ) : (
                                            <span className="text-muted">No holiday days assigned</span>
                                        )}
                                    </div>
                                </div>

                                <Alert variant="info" className="mb-0">
                                    <IconifyIcon icon="mdi:information" className="me-2" />
                                    This employee has {selectedHoliday.holiday_days?.length || 0} specific holiday day(s)
                                    assigned each week.
                                </Alert>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && (
                            <AppButton
                                variant="warning"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleOpenEditModal(selectedHoliday);
                                }}
                            >
                                <IconifyIcon icon="mdi:pencil" className="me-2" />
                                Edit
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
                    <Modal.Header closeButton>
                        <Modal.Title>Confirm Delete</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center">
                            <IconifyIcon icon="mdi:alert-circle" className="fs-48 text-danger mb-3" />
                            <h5>Are you sure?</h5>
                            <p className="text-muted">
                                Do you want to delete the holiday assignment for{' '}
                                <strong>{selectedHoliday?.employee?.employee_full_name}</strong>?
                                This action cannot be undone.
                            </p>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={handleDelete}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="mdi:delete" className="me-2" />
                                    Delete
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Update Modal */}
                <Modal show={showBulkUpdateModal} onHide={() => setShowBulkUpdateModal(false)} size="lg">
                    <Modal.Header closeButton>
                        <Modal.Title>Bulk Update Employee Holidays</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Alert variant="info">
                            <IconifyIcon icon="mdi:information" className="me-2" />
                            Select multiple employees and assign holiday days to all of them at once.
                            Existing holiday assignments will be updated.
                        </Alert>

                        {/* Employee Selection */}
                        <Form.Group className="mb-3">
                            <Form.Label>
                                Search Employees <span className="text-danger">*</span>
                            </Form.Label>
                            <InputGroup>
                                <InputGroup.Text>
                                    <IconifyIcon icon="mdi:magnify" />
                                </InputGroup.Text>
                                <Form.Control
                                    type="text"
                                    placeholder="Search by name or ID..."
                                    value={employeeSearchTerm}
                                    onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                />
                            </InputGroup>

                            {/* Filter Row */}
                            <Row className="g-2 mt-2 mb-3">
                                <Col md={3}>
                                    <Form.Select
                                        size="sm"
                                        value={bulkCompanyFilter}
                                        onChange={(e) => setBulkCompanyFilter(e.target.value)}
                                    >
                                        <option value="">All Companies</option>
                                        {utils.companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={3}>
                                    <Form.Select
                                        size="sm"
                                        value={bulkLocationFilter}
                                        onChange={(e) => setBulkLocationFilter(e.target.value)}
                                        disabled={!bulkCompanyFilter}
                                    >
                                        <option value="">All Locations</option>
                                        {filteredLocations.map(location => (
                                            <option key={location.id} value={location.id}>
                                                {location.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={3}>
                                    <Form.Select
                                        size="sm"
                                        value={bulkDepartmentFilter}
                                        onChange={(e) => setBulkDepartmentFilter(e.target.value)}
                                        disabled={!bulkLocationFilter}
                                    >
                                        <option value="">All Departments</option>
                                        {filteredDepartments.map(dept => (
                                            <option key={dept.id} value={dept.id}>
                                                {dept.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={3}>
                                    <Form.Select
                                        size="sm"
                                        value={bulkDesignationFilter}
                                        onChange={(e) => setBulkDesignationFilter(e.target.value)}
                                        disabled={!bulkDepartmentFilter}
                                    >
                                        <option value="">All Designations</option>
                                        {filteredDesignations.map(desig => (
                                            <option key={desig.id} value={desig.id}>
                                                {desig.title}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>

                            </Row>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <Form.Label className="mb-0">
                                    Select Employees ({selectedEmployees.length} selected)
                                </Form.Label>
                                <div className="d-flex gap-2">
                                    <AppButton
                                        size="sm"
                                        variant="outline-primary"
                                        onClick={() => setSelectedEmployees(filteredEmployeesForBulk.map(emp => emp.employee_id))}
                                    >
                                        <IconifyIcon icon="mdi:checkbox-multiple-marked" className="me-1" />
                                        Select All
                                    </AppButton>
                                    <AppButton
                                        size="sm"
                                        variant="outline-secondary"
                                        onClick={() => setSelectedEmployees([])}
                                    >
                                        <IconifyIcon icon="mdi:checkbox-multiple-blank-outline" className="me-1" />
                                        Deselect All
                                    </AppButton>
                                </div>
                            </div>
                            <div className="border rounded" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                {filteredEmployeesForBulk.length === 0 ? (
                                    <div className="text-center text-muted py-3">
                                        No employees found
                                    </div>
                                ) : (
                                    <Table hover className="mb-0">
                                        <thead className="sticky-top bg-white">
                                            <tr>
                                                <th style={{ width: '50px' }}>
                                                    <Form.Check
                                                        type="checkbox"
                                                        checked={selectedEmployees.length === filteredEmployeesForBulk.length && filteredEmployeesForBulk.length > 0}
                                                        onChange={(e) => {
                                                            if (e.target.checked) {
                                                                setSelectedEmployees(filteredEmployeesForBulk.map(emp => emp.employee_id));
                                                            } else {
                                                                setSelectedEmployees([]);
                                                            }
                                                        }}
                                                    />
                                                </th>
                                                <th>Employee</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredEmployeesForBulk.map(employee => (
                                                <tr
                                                    key={employee.employee_id}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleEmployeeToggle(employee.employee_id);
                                                    }}
                                                    style={{ cursor: 'pointer' }}
                                                >
                                                    <td onClick={(e) => e.stopPropagation()}>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={selectedEmployees.includes(employee.employee_id)}
                                                            onChange={(e) => {
                                                                e.stopPropagation();
                                                                handleEmployeeToggle(employee.employee_id);
                                                            }}
                                                        />
                                                    </td>
                                                    <td onClick={(e) => e.stopPropagation()}>
                                                        <div className="d-flex align-items-center">
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded me-2 flex-shrink-0">
                                                                <div className="avatar-title text-primary">
                                                                    {employee.employee_full_name?.charAt(0) || 'E'}
                                                                </div>
                                                            </div>
                                                            <div>
                                                                <div className="fw-medium">
                                                                    {employee.employee_full_name}
                                                                </div>
                                                                <small className="text-muted">
                                                                    {employee.employee_id} • {employee.employee_designation || 'No designation'}
                                                                </small>
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                )}
                            </div>
                        </Form.Group>

                        {/* Day Selection */}
                        <Form.Group className="mb-3">
                            <Form.Label>
                                Select Holiday Days <span className="text-danger">*</span>
                            </Form.Label>
                            <div className="border rounded p-3">
                                <Row className="g-2">
                                    {DAY_CHOICES.map(day => (
                                        <Col md={6} key={day.value}>
                                            <Form.Check
                                                type="checkbox"
                                                id={`bulk-day-${day.value}`}
                                                label={day.label}
                                                checked={selectedDays.includes(day.value)}
                                                onChange={() => handleBulkDayToggle(day.value)}
                                            />
                                        </Col>
                                    ))}
                                </Row>
                            </div>
                        </Form.Group>

                        {selectedEmployees.length > 0 && selectedDays.length > 0 && (
                            <Alert variant="success">
                                <IconifyIcon icon="mdi:check-circle" className="me-2" />
                                Ready to update {selectedEmployees.length} employee(s) with {selectedDays.length} holiday day(s)
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowBulkUpdateModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleBulkUpdate}
                            disabled={submitLoading || selectedEmployees.length === 0 || selectedDays.length === 0}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="mdi:check-all" className="me-2" />
                                    Bulk Update
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Custom Styles */}
                <style jsx>{`
                    .hover-shadow:hover {
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        transform: translateY(-1px);
                        transition: all 0.2s ease;
                    }

                    .transition {
                        transition: all 0.2s ease;
                    }

                    .cursor-pointer {
                        cursor: pointer;
                    }

                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }

                    .avatar-xs {
                        width: 24px;
                        height: 24px;
                        font-size: 0.75rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .avatar-md {
                        width: 48px;
                        height: 48px;
                        font-size: 1.25rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .avatar-lg {
                        width: 64px;
                        height: 64px;
                        font-size: 1.5rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .avatar-title {
                        width: 100%;
                        height: 100%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        border-radius: inherit;
                    }

                    .fs-11 {
                        font-size: 0.6875rem;
                    }

                    .fs-12 {
                        font-size: 0.75rem;
                    }

                    .fs-14 {
                        font-size: 0.875rem;
                    }

                    .fs-15 {
                        font-size: 0.9375rem;
                    }

                    .fs-16 {
                        font-size: 1rem;
                    }

                    .fs-18 {
                        font-size: 1.125rem;
                    }

                    .fs-20 {
                        font-size: 1.25rem;
                    }

                    .fs-24 {
                        font-size: 1.5rem;
                    }

                    .fs-48 {
                        font-size: 3rem;
                    }

                    .iconify {
                        display: inline-block;
                        vertical-align: middle;
                    }

                    .flex-shrink-0 {
                        flex-shrink: 0 !important;
                    }

                    .sticky-top {
                        position: sticky;
                        top: 0;
                        z-index: 10;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeSpecificHolidayPage;