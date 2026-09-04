'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

// Searchable Employee Dropdown Component
const SearchableEmployeeDropdown = ({
    employees,
    value,
    onChange,
    placeholder = "Select Employee",
    isInvalid = false,
    name = "employee",
    assignments = [] // Add this prop to show assignment status
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState(null);

    useEffect(() => {
        if (value) {
            const employee = employees.find(emp => emp.employee_id.toString() === value.toString());
            setSelectedEmployee(employee);
        } else {
            setSelectedEmployee(null);
        }
    }, [value, employees]);

    const filteredEmployees = useMemo(() => {
        if (!searchTerm) return employees;
        return employees.filter(employee =>
            employee.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.employee_id?.toString().includes(searchTerm)
        );
    }, [employees, searchTerm]);

    // Check if employee has active assignment - wrapped in useCallback
    const hasActiveAssignment = useCallback((employeeId) => {
        return assignments.some(assignment =>
            assignment.employee === employeeId && assignment.is_active
        );
    }, [assignments]);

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

    // Group employees by assignment status
    const groupedEmployees = useMemo(() => {
        const assigned = [];
        const unassigned = [];

        filteredEmployees.forEach(employee => {
            if (hasActiveAssignment(employee.employee_id)) {
                assigned.push(employee);
            } else {
                unassigned.push(employee);
            }
        });

        return { assigned, unassigned };
    }, [filteredEmployees, hasActiveAssignment]);

    return (
        <div className="position-relative">
            <div
                className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                    {selectedEmployee ? `${selectedEmployee.full_name} (ID: ${selectedEmployee.employee_id})` : placeholder}
                </span>
                <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
            </div>

            {isOpen && (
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
                            autoFocus
                        />
                    </div>

                    {groupedEmployees.assigned.length === 0 && groupedEmployees.unassigned.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No employees found
                        </div>
                    ) : (
                        <>
                            {/* Unassigned Employees Section */}
                            {groupedEmployees.unassigned.length > 0 && (
                                <>
                                    <div className="dropdown-header bg-success bg-opacity-10 text-success fw-medium">
                                        <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                        Available for Assignment ({groupedEmployees.unassigned.length})
                                    </div>
                                    {groupedEmployees.unassigned.map(employee => (
                                        <button
                                            key={`unassigned-${employee.employee_id}`}
                                            type="button"
                                            className="dropdown-item d-flex align-items-center"
                                            onClick={() => handleSelect(employee)}
                                        >
                                            <div className="me-2">
                                                <div className="avatar-xs bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:user-broken" className="text-success fs-12" />
                                                </div>
                                            </div>
                                            <div className="flex-grow-1">
                                                <div className="fw-medium">{employee.full_name}</div>
                                                <small className="text-muted">ID: {employee.employee_id}</small>
                                            </div>
                                            <Badge bg="success" className="fs-10">Available</Badge>
                                        </button>
                                    ))}
                                </>
                            )}

                            {/* Assigned Employees Section */}
                            {groupedEmployees.assigned.length > 0 && (
                                <>
                                    <div className="dropdown-header bg-warning bg-opacity-10 text-warning fw-medium">
                                        <IconifyIcon icon="solar:user-check-broken" className="me-1" />
                                        Already Assigned ({groupedEmployees.assigned.length})
                                    </div>
                                    {groupedEmployees.assigned.map(employee => (
                                        <button
                                            key={`assigned-${employee.employee_id}`}
                                            type="button"
                                            className="dropdown-item d-flex align-items-center"
                                            onClick={() => handleSelect(employee)}
                                        >
                                            <div className="me-2">
                                                <div className="avatar-xs bg-warning bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:user-broken" className="text-warning fs-12" />
                                                </div>
                                            </div>
                                            <div className="flex-grow-1">
                                                <div className="fw-medium">{employee.full_name}</div>
                                                <small className="text-muted">ID: {employee.employee_id}</small>
                                            </div>
                                            <Badge bg="warning" className="fs-10">Assigned</Badge>
                                        </button>
                                    ))}
                                </>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

const EmployeeSalaryStructurePage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Add these states near the other state declarations
    const [companyFilter, setCompanyFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [allEmployees, setAllEmployees] = useState([]);
    const [filteredEmployees, setFilteredEmployees] = useState([]);
    const [filteredEmployeesWithoutStructure, setFilteredEmployeesWithoutStructure] = useState([]);


    // States
    const [assignments, setAssignments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [salaryStructures, setSalaryStructures] = useState([]);
    const [employeesWithoutStructure, setEmployeesWithoutStructure] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showDeactivateModal, setShowDeactivateModal] = useState(false);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);

    // Form states
    const [selectedAssignment, setSelectedAssignment] = useState(null);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [assignmentHistory, setAssignmentHistory] = useState([]);
    const [formData, setFormData] = useState({
        employee: '',
        salary_structure: '',
        effective_from: new Date().toISOString().split('T')[0],
        effective_to: '',
        custom_base_salary: '',
        custom_hourly_rate: '',
        is_active: true
    });

    const [bulkAssignData, setBulkAssignData] = useState({
        employee_ids: [],
        salary_structure_id: '',
        effective_from: new Date().toISOString().split('T')[0],
        custom_base_salary: ''
    });

    const [deactivateData, setDeactivateData] = useState({
        effective_to: new Date().toISOString().split('T')[0]
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-salary-structure', [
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


    // ==================== API FUNCTIONS ====================

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    const fetchAssignments = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAssignments(data);
            } else {
                throw new Error('Failed to fetch salary structure assignments');
            }
        } catch (error) {
            // console.error('Error fetching assignments:', error);
            showAlert('Failed to fetch salary structure assignments', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchRelatedData = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/related-data/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEmployees(data.employees || []);
                setSalaryStructures(data.salary_structures || []);
            }
        } catch (error) {
            // console.error('Error fetching related data:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployeesWithoutStructure = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-management/employees-without-structure/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEmployeesWithoutStructure(data.employees || []);
            }
        } catch (error) {
            // console.error('Error fetching employees without structure:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchFilterData = useCallback(async () => {
        try {
            const companiesResponse = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (companiesResponse.ok) {
                const companiesData = await companiesResponse.json();
                setCompanies(companiesData);
            }

            // You can add similar calls for locations and departments if needed
        } catch (error) {
            console.error('Error fetching filter data:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchAllEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAllEmployees(data || []);
            }
        } catch (error) {
            console.error('Error fetching all employees:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Update the useEffect that fetches data
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchAssignments();
            fetchRelatedData();
            fetchEmployeesWithoutStructure();
            fetchFilterData();
            fetchAllEmployees();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchAssignments, fetchRelatedData, fetchEmployeesWithoutStructure, fetchFilterData, fetchAllEmployees]);

    useEffect(() => {
        if (employeesWithoutStructure.length === 0 || allEmployees.length === 0) {
            setFilteredEmployeesWithoutStructure([]);
            return;
        }

        const fullEmployeeDetails = employeesWithoutStructure.map(empWithout => {
            const fullDetails = allEmployees.find(emp => emp.employee_id === empWithout.employee_id);
            return {
                ...empWithout,
                ...fullDetails,
                employee_company: companies.find(c => c.id === fullDetails?.employee_company) || null,
                employee_working_location: locations.find(l => l.id === fullDetails?.employee_working_location) || null,
                employee_department: departments.find(d => d.id === fullDetails?.employee_department) || null
            };
        });

        const companyFilterId = parseInt(companyFilter);
        const locationFilterId = parseInt(locationFilter);
        const departmentFilterId = parseInt(departmentFilter);

        const filtered = fullEmployeeDetails.filter(employee => {
            const companyMatch = !companyFilter || (employee.employee_company?.id === companyFilterId);
            const locationMatch = !locationFilter || (employee.employee_working_location?.id === locationFilterId);
            const departmentMatch = !departmentFilter || (employee.employee_department?.id === departmentFilterId);
            return companyMatch && locationMatch && departmentMatch;
        });

        setFilteredEmployeesWithoutStructure(filtered);
    }, [employeesWithoutStructure, allEmployees, companies, locations, departments, companyFilter, locationFilter, departmentFilter]);



    useEffect(() => {
        if (companyFilter) {
            // Fetch locations for the selected company
            fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            })
                .then(response => response.json())
                .then(data => {
                    setLocations(data);
                })
                .catch(error => {
                    console.error('Error fetching locations:', error);
                });
        } else {
            setLocations([]);
            setLocationFilter('');
        }
    }, [companyFilter, API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (companyFilter && locationFilter) {
            // Fetch departments for the selected company and location
            fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            })
                .then(response => response.json())
                .then(data => {
                    setDepartments(data);
                })
                .catch(error => {
                    console.error('Error fetching departments:', error);
                });
        } else {
            setDepartments([]);
            setDepartmentFilter('');
        }
    }, [companyFilter, locationFilter, API_BASE_URL, API_TOKEN]);

    const fetchAssignmentHistory = async (employeeId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/assignment-history/?employee_id=${employeeId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAssignmentHistory(data.assignments || []);
                setShowHistoryModal(true);
            }
        } catch (error) {
            // console.error('Error fetching assignment history:', error);
            showAlert('Failed to fetch assignment history', 'danger');
        }
    };

    const createAssignment = async (assignmentData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(assignmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create assignment');
        }

        return response.json();
    };

    const updateAssignment = async (id, assignmentData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(assignmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update assignment');
        }

        return response.json();
    };

    const deleteAssignment = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete assignment');
        }
    };

    const deactivateAssignment = async (id, effectiveTo) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/${id}/deactivate/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ effective_to: effectiveTo }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to deactivate assignment');
        }

        return response.json();
    };

    const bulkAssignStructure = async (assignmentData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-management/bulk-assign-structure/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(assignmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to bulk assign structures');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            employee: '',
            salary_structure: '',
            effective_from: new Date().toISOString().split('T')[0],
            effective_to: '',
            custom_base_salary: '',
            custom_hourly_rate: '',
            is_active: true
        });
        setFormErrors({});
        setSelectedAssignment(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.employee) {
            errors.employee = 'Employee is required';
        }
        if (!formData.salary_structure) {
            errors.salary_structure = 'Salary structure is required';
        }
        if (!formData.effective_from) {
            errors.effective_from = 'Effective from date is required';
        }
        if (formData.effective_to && formData.effective_to <= formData.effective_from) {
            errors.effective_to = 'Effective to date must be after effective from date';
        }
        if (formData.custom_base_salary && formData.custom_base_salary <= 0) {
            errors.custom_base_salary = 'Custom base salary must be greater than zero';
        }
        if (formData.custom_hourly_rate && formData.custom_hourly_rate <= 0) {
            errors.custom_hourly_rate = 'Custom hourly rate must be greater than zero';
        }
        if (formData.custom_base_salary && formData.custom_hourly_rate) {
            errors.custom_base_salary = 'Cannot provide both custom base salary and custom hourly rate';
            errors.custom_hourly_rate = 'Cannot provide both custom base salary and custom hourly rate';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleAssignClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to assign salary structures', 'warning');
            return;
        }
        resetForm();
        setShowAssignModal(true);
    };

    const handleEditClick = async (assignment) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update assignments', 'warning');
            return;
        }

        setSelectedAssignment(assignment);
        setFormData({
            employee: assignment.employee,
            salary_structure: assignment.salary_structure,
            effective_from: assignment.effective_from,
            effective_to: assignment.effective_to || '',
            custom_base_salary: assignment.custom_base_salary || '',
            custom_hourly_rate: assignment.custom_hourly_rate || '',
            is_active: assignment.is_active
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleSelectAllEmployees = () => {
        const allFilteredIds = filteredEmployeesWithoutStructure.map(emp => emp.employee_id);
        setBulkAssignData(prev => ({
            ...prev,
            employee_ids: [...new Set([...prev.employee_ids, ...allFilteredIds])]
        }));
    };

    const handleDeselectAllEmployees = () => {
        const filteredIds = filteredEmployeesWithoutStructure.map(emp => emp.employee_id);
        setBulkAssignData(prev => ({
            ...prev,
            employee_ids: prev.employee_ids.filter(id => !filteredIds.includes(id))
        }));
    };

    const handleViewClick = (assignment) => {
        setSelectedAssignment(assignment);
        setShowViewModal(true);
    };

    const handleDeleteClick = (assignment) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete assignments', 'warning');
            return;
        }
        setSelectedAssignment(assignment);
        setShowDeleteModal(true);
    };

    const handleDeactivateClick = (assignment) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to deactivate assignments', 'warning');
            return;
        }
        setSelectedAssignment(assignment);
        setDeactivateData({
            effective_to: new Date().toISOString().split('T')[0]
        });
        setShowDeactivateModal(true);
    };

    const handleHistoryClick = (employeeId) => {
        setSelectedEmployee(employeeId);
        fetchAssignmentHistory(employeeId);
    };

    const handleBulkAssignClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to assign salary structures', 'warning');
            return;
        }
        setBulkAssignData({
            employee_ids: [],
            salary_structure_id: '',
            effective_from: new Date().toISOString().split('T')[0],
            custom_base_salary: ''
        });
        setShowBulkAssignModal(true);
    };

    // Form handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleAssignSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createAssignment(formData);
            setShowAssignModal(false);
            resetForm();
            await fetchAssignments();
            await fetchEmployeesWithoutStructure();
            showAlert('Salary structure assigned successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await updateAssignment(selectedAssignment.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchAssignments();
            showAlert('Assignment updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteAssignment(selectedAssignment.id);
            setShowDeleteModal(false);
            await fetchAssignments();
            await fetchEmployeesWithoutStructure();
            showAlert('Assignment deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedAssignment(null);
        }
    };

    const handleDeactivateSubmit = async () => {
        setSubmitLoading(true);
        try {
            await deactivateAssignment(selectedAssignment.id, deactivateData.effective_to);
            setShowDeactivateModal(false);
            await fetchAssignments();
            showAlert('Assignment deactivated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkAssignSubmit = async () => {
        if (bulkAssignData.employee_ids.length === 0 || !bulkAssignData.salary_structure_id) {
            showAlert('Please select employees and salary structure', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            const result = await bulkAssignStructure(bulkAssignData);
            setShowBulkAssignModal(false);
            await fetchAssignments();
            await fetchEmployeesWithoutStructure();
            showAlert(`Successfully assigned structure to ${result.assignments?.length || bulkAssignData.employee_ids.length} employees`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredAssignments = useMemo(() => {
        return assignments.filter(assignment => {
            const matchesSearch = searchTerm === '' ||
                assignment.employee_full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                assignment.structure_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                assignment.employee?.toString().includes(searchTerm); // Add employee ID search

            const matchesEmployee = employeeFilter === '' || assignment.employee.toString() === employeeFilter;
            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && assignment.is_active) ||
                (statusFilter === 'inactive' && !assignment.is_active);

            return matchesSearch && matchesEmployee && matchesStatus;
        });
    }, [assignments, searchTerm, employeeFilter, statusFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredAssignments.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentAssignments = filteredAssignments.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, employeeFilter, statusFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setEmployeeFilter('');
        setStatusFilter('');
        setCurrentPage(1);
    };

    const getStatusBadge = (isActive, effectiveTo) => {
        const today = new Date().toISOString().split('T')[0];

        if (!isActive) {
            return <Badge bg="secondary" className="fs-12">Inactive</Badge>;
        }

        if (effectiveTo && effectiveTo <= today) {
            return <Badge bg="warning" className="fs-12">Expired</Badge>;
        }

        return <Badge bg="success" className="fs-12">Active</Badge>;
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Employee Salary Structure Assignment" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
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
                <PageTitle title="Employee Salary Structure Assignment" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading assignments...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="employee-salary-structure" requiredAction="view">
            <>
                <PageTitle title="Employee Salary Structure Assignment" />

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

                {/* Stats Cards */}
                <Row className="mb-4">
                    <Col md={3}>
                        <Card className="border-0 bg-primary bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:users-group-rounded-broken" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{assignments.length}</h4>
                                <p className="text-muted mb-0 fs-12">Total Assignments</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">{assignments.filter(a => a.is_active).length}</h4>
                                <p className="text-muted mb-0 fs-12">Active Assignments</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:user-minus-broken" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">{employeesWithoutStructure.length}</h4>
                                <p className="text-muted mb-0 fs-12">Unassigned Employees</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-info fs-24 mb-2" />
                                <h4 className="mb-1 text-info">{salaryStructures.length}</h4>
                                <p className="text-muted mb-0 fs-12">Available Structures</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Salary Structure Assignments
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && employeesWithoutStructure.length > 0 && (
                                            <AppButton variant="success" size="sm" onClick={handleBulkAssignClick}>
                                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                                Bulk Assign
                                            </AppButton>
                                        )}
                                        {uiPermissions.canCreate && (
                                            <AppButton variant="primary" size="sm" onClick={handleAssignClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Assign Structure
                                            </AppButton>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={7}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search by employee name, ID, or structure name..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    {/* <Col md={3}>
                                        <Form.Select
                                            value={employeeFilter}
                                            onChange={(e) => setEmployeeFilter(e.target.value)}
                                        >
                                            <option value="">All Employees</option>
                                            {employees.map(employee => (
                                                <option key={employee.employee_id} value={employee.employee_id}>
                                                    {employee.full_name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col> */}
                                    <Col md={3}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <AppButton
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !employeeFilter && !statusFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </AppButton>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || employeeFilter || statusFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredAssignments.length} of {assignments.length} assignments
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {employeeFilter && <span className="ms-1">• Employee: {employees.find(e => e.employee_id.toString() === employeeFilter)?.full_name}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentAssignments.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Assignments Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredAssignments.length === 0 && assignments.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by assigning salary structures to employees"
                                            }
                                        </p>
                                        {filteredAssignments.length === 0 && assignments.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <AppButton variant="primary" onClick={handleAssignClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Assign Structure
                                                    </AppButton>
                                                )}
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Employee</th>
                                                    <th>Salary Structure</th>
                                                    <th>Effective Period</th>
                                                    <th>Base Salary</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '250px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentAssignments.map((assignment, idx) => (
                                                    <tr key={assignment.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {assignment.employee_full_name}
                                                                    </span>
                                                                    <small className="text-muted d-block">
                                                                        ID: {assignment.employee}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <span className="fw-medium text-dark">
                                                                    {assignment.structure_name}
                                                                </span>
                                                                <br />
                                                                <small className="text-muted">
                                                                    {assignment.company_name}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    From: {new Date(assignment.effective_from).toLocaleDateString()}
                                                                </div>
                                                                <small className="text-muted">
                                                                    To: {assignment.effective_to ? new Date(assignment.effective_to).toLocaleDateString() : 'Ongoing'}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    ৳{formatCurrency(assignment.base_salary)}
                                                                </div>
                                                                {assignment.custom_base_salary && (
                                                                    <small className="text-info">
                                                                        Custom Override
                                                                    </small>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getStatusBadge(assignment.is_active, assignment.effective_to)}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1 flex-wrap align-items-center">
                                                                <AppButton
                                                                    variant="soft-primary"
                                                                    onClick={() => handleViewClick(assignment)}
                                                                    className="d-flex align-items-center"
                                                                    title="View assignment details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>

                                                                <AppButton
                                                                    variant="soft-info"
                                                                    onClick={() => handleHistoryClick(assignment.employee)}
                                                                    className="d-flex align-items-center"
                                                                    title="View assignment history"
                                                                >
                                                                    <IconifyIcon icon="solar:history-broken" />
                                                                </AppButton>

                                                                {uiPermissions.canUpdate && assignment.is_active && (
                                                                    <>
                                                                        <AppButton
                                                                            variant="soft-primary"
                                                                            onClick={() => handleEditClick(assignment)}
                                                                            className="d-flex align-items-center"
                                                                            title="Edit Assignment"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </AppButton>

                                                                        <AppButton
                                                                            variant="soft-warning"
                                                                            onClick={() => handleDeactivateClick(assignment)}
                                                                            className="d-flex align-items-center"
                                                                            title="Deactivate"
                                                                        >
                                                                            <IconifyIcon icon="solar:pause-broken" />
                                                                        </AppButton>
                                                                    </>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        onClick={() => handleDeleteClick(assignment)}
                                                                        className="d-flex align-items-center"
                                                                        title="Delete Assignment"
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                                                    </AppButton>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredAssignments.length)} of {filteredAssignments.length} assignments
                                        </div>
                                        <nav aria-label="Page navigation">
                                            <ul className="pagination justify-content-end mb-0">
                                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        Previous
                                                    </AppButton>
                                                </li>

                                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                                    let pageNum;
                                                    if (totalPages <= 5) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage <= 3) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage >= totalPages - 2) {
                                                        pageNum = totalPages - 4 + i;
                                                    } else {
                                                        pageNum = currentPage - 2 + i;
                                                    }

                                                    return (
                                                        <li key={pageNum} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
                                                            <AppButton
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </AppButton>
                                                        </li>
                                                    );
                                                })}

                                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === totalPages}
                                                    >
                                                        Next
                                                    </AppButton>
                                                </li>
                                            </ul>
                                        </nav>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* ==================== MODALS ==================== */}

                {/* Assign Structure Modal */}
                <Modal show={showAssignModal} onHide={() => setShowAssignModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Assign Salary Structure
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                    <SearchableEmployeeDropdown
                                        employees={employees}
                                        value={formData.employee}
                                        onChange={handleInputChange}
                                        placeholder="Select Employee"
                                        isInvalid={!!formErrors.employee}
                                        name="employee"
                                        assignments={assignments} // Add this prop
                                    />
                                    {formErrors.employee && (
                                        <div className="invalid-feedback d-block">
                                            {formErrors.employee}
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Salary Structure <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="salary_structure"
                                        value={formData.salary_structure}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.salary_structure}
                                    >
                                        <option value="">Select Structure</option>
                                        {salaryStructures.map(structure => (
                                            <option key={structure.id} value={structure.id}>
                                                {structure.structure_name} - {structure.company_name} - {structure.base_salary}
                                                {structure.min_salary && structure.max_salary
                                                    ? ` (Range: ${structure.min_salary}-${structure.max_salary})`
                                                    : ' (No range set)'
                                                }
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.salary_structure}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="effective_from"
                                        value={formData.effective_from}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.effective_from}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.effective_from}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Effective To</Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="effective_to"
                                        value={formData.effective_to}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.effective_to}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.effective_to}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Custom Base Salary</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="custom_base_salary"
                                        value={formData.custom_base_salary}
                                        onChange={handleInputChange}
                                        placeholder="Override default base salary"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.custom_base_salary}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.custom_base_salary}
                                    </Form.Control.Feedback>
                                    <Form.Text className="text-muted">
                                        Leave blank to use structure&apos;s default base salary
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Custom Hourly Rate</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="custom_hourly_rate"
                                        value={formData.custom_hourly_rate}
                                        onChange={handleInputChange}
                                        placeholder="Override default hourly rate"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.custom_hourly_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.custom_hourly_rate}
                                    </Form.Control.Feedback>
                                    <Form.Text className="text-muted">
                                        Leave blank to use structure&apos;s default hourly rate
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="switch"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowAssignModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleAssignSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Assigning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Assign Structure
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Assignment Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Salary Structure Assignment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                    <SearchableEmployeeDropdown
                                        employees={employees}
                                        value={formData.employee}
                                        onChange={handleInputChange}
                                        placeholder="Select Employee"
                                        isInvalid={!!formErrors.employee}
                                        name="employee"
                                        assignments={assignments} // Add this prop
                                    />
                                    {formErrors.employee && (
                                        <div className="invalid-feedback d-block">
                                            {formErrors.employee}
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Salary Structure <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="salary_structure"
                                        value={formData.salary_structure}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.salary_structure}
                                    >
                                        <option value="">Select Structure</option>
                                        {salaryStructures.map(structure => (
                                            <option key={structure.id} value={structure.id}>
                                                {structure.structure_name} - {structure.company_name} - {structure.base_salary}
                                                {structure.min_salary && structure.max_salary
                                                    ? ` (Range: ${structure.min_salary}-${structure.max_salary})`
                                                    : ' (No range set)'
                                                }
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.salary_structure}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="effective_from"
                                        value={formData.effective_from}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.effective_from}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.effective_from}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Effective To</Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="effective_to"
                                        value={formData.effective_to}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.effective_to}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.effective_to}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Custom Base Salary</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="custom_base_salary"
                                        value={formData.custom_base_salary}
                                        onChange={handleInputChange}
                                        placeholder="Override default base salary"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.custom_base_salary}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.custom_base_salary}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Custom Hourly Rate</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="custom_hourly_rate"
                                        value={formData.custom_hourly_rate}
                                        onChange={handleInputChange}
                                        placeholder="Override default hourly rate"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.custom_hourly_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.custom_hourly_rate}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="switch"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Assignment
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* View Assignment Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Assignment Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedAssignment && (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-4">
                                        <h6 className="text-muted mb-2">Employee Information</h6>
                                        <div className="d-flex align-items-center mb-2">
                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                            </div>
                                            <div>
                                                <div className="fw-medium">{selectedAssignment.employee_full_name}</div>
                                                <small className="text-muted">ID: {selectedAssignment.employee}</small>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <h6 className="text-muted mb-2">Salary Structure</h6>
                                        <div className="fw-medium">{selectedAssignment.structure_name}</div>
                                        <small className="text-muted">{selectedAssignment.company_name}</small>
                                    </div>

                                    <div className="mb-4">
                                        <h6 className="text-muted mb-2">Effective Period</h6>
                                        <div>From: <span className="fw-medium">{new Date(selectedAssignment.effective_from).toLocaleDateString()}</span></div>
                                        <div>To: <span className="fw-medium">{selectedAssignment.effective_to ? new Date(selectedAssignment.effective_to).toLocaleDateString() : 'Ongoing'}</span></div>
                                    </div>
                                </Col>

                                <Col md={6}>
                                    <div className="mb-4">
                                        <h6 className="text-muted mb-2">Salary Information</h6>
                                        <div className="mb-2">
                                            <span className="text-muted">Base Salary:</span>
                                            <span className="fw-medium ms-2">৳{formatCurrency(selectedAssignment.base_salary)}</span>
                                        </div>
                                        {selectedAssignment.custom_base_salary && (
                                            <div className="mb-2">
                                                <span className="text-muted">Custom Base Salary:</span>
                                                <span className="fw-medium ms-2 text-info">৳{formatCurrency(selectedAssignment.custom_base_salary)}</span>
                                            </div>
                                        )}
                                        {selectedAssignment.custom_hourly_rate && (
                                            <div className="mb-2">
                                                <span className="text-muted">Custom Hourly Rate:</span>
                                                <span className="fw-medium ms-2 text-info">৳{formatCurrency(selectedAssignment.custom_hourly_rate)}</span>
                                            </div>
                                        )}
                                        <div className="mb-2">
                                            <span className="text-muted">Status:</span>
                                            <span className="ms-2">{getStatusBadge(selectedAssignment.is_active, selectedAssignment.effective_to)}</span>
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <h6 className="text-muted mb-2">Assignment Info</h6>
                                        <div className="mb-2">
                                            <span className="text-muted">Created:</span>
                                            <span className="fw-medium ms-2">{new Date(selectedAssignment.created_at).toLocaleDateString()}</span>
                                        </div>
                                        <div className="mb-2">
                                            <span className="text-muted">Last Updated:</span>
                                            <span className="fw-medium ms-2">{new Date(selectedAssignment.updated_at).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                </Col>
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && selectedAssignment?.is_active && (
                            <AppButton variant="primary" onClick={() => {
                                setShowViewModal(false);
                                handleEditClick(selectedAssignment);
                            }}>
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Assignment
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Assignment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedAssignment && (
                            <div>
                                <div className="text-center mb-4">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-48 mb-3" />
                                    <h5>Are you sure?</h5>
                                    <p className="text-muted">
                                        This action will permanently delete the salary structure assignment for:
                                    </p>
                                </div>

                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center mb-2">
                                        <IconifyIcon icon="solar:user-broken" className="text-muted me-2" />
                                        <span className="fw-medium">{selectedAssignment.employee_full_name}</span>
                                    </div>
                                    <div className="d-flex align-items-center mb-2">
                                        <IconifyIcon icon="solar:hierarchy-square-broken" className="text-muted me-2" />
                                        <span>{selectedAssignment.structure_name}</span>
                                    </div>
                                    <div className="d-flex align-items-center">
                                        <IconifyIcon icon="solar:calendar-broken" className="text-muted me-2" />
                                        <span>{new Date(selectedAssignment.effective_from).toLocaleDateString()} - {selectedAssignment.effective_to ? new Date(selectedAssignment.effective_to).toLocaleDateString() : 'Ongoing'}</span>
                                    </div>
                                </div>

                                <div className="alert alert-danger mt-3 mb-0">
                                    <small>
                                        <strong>Warning:</strong> This action cannot be undone. All related data will be permanently removed.
                                    </small>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete Assignment
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Deactivate Assignment Modal */}
                <Modal show={showDeactivateModal} onHide={() => setShowDeactivateModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-warning">
                            <IconifyIcon icon="solar:pause-broken" className="me-2" />
                            Deactivate Assignment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedAssignment && (
                            <div>
                                <div className="text-center mb-4">
                                    <IconifyIcon icon="solar:clock-circle-broken" className="text-warning fs-48 mb-3" />
                                    <h5>Deactivate Salary Structure Assignment</h5>
                                    <p className="text-muted">
                                        Set an end date for the assignment:
                                    </p>
                                </div>

                                <div className="bg-light p-3 rounded mb-3">
                                    <div className="d-flex align-items-center mb-2">
                                        <IconifyIcon icon="solar:user-broken" className="text-muted me-2" />
                                        <span className="fw-medium">{selectedAssignment.employee_full_name}</span>
                                    </div>
                                    <div className="d-flex align-items-center">
                                        <IconifyIcon icon="solar:hierarchy-square-broken" className="text-muted me-2" />
                                        <span>{selectedAssignment.structure_name}</span>
                                    </div>
                                </div>

                                <Form.Group>
                                    <Form.Label>Effective To Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        value={deactivateData.effective_to}
                                        onChange={(e) => setDeactivateData({ effective_to: e.target.value })}
                                        min={selectedAssignment.effective_from}
                                    />
                                    <Form.Text className="text-muted">
                                        The assignment will be deactivated from this date
                                    </Form.Text>
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDeactivateModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="warning"
                            onClick={handleDeactivateSubmit}
                            disabled={submitLoading || !deactivateData.effective_to}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deactivating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:pause-broken" className="me-1" />
                                    Deactivate Assignment
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Assignment History Modal */}
                <Modal show={showHistoryModal} onHide={() => setShowHistoryModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:history-broken" className="me-2" />
                            Assignment History
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {assignmentHistory.length === 0 ? (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:history-broken" className="fs-48 text-muted mb-3" />
                                <h5 className="text-muted">No History Found</h5>
                                <p className="text-muted">No assignment history available for this employee.</p>
                            </div>
                        ) : (
                            <div className="table-responsive">
                                <Table hover className="mb-0">
                                    <thead className="bg-light-subtle">
                                        <tr>
                                            <th>Structure</th>
                                            <th>Effective Period</th>
                                            <th>Base Salary</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {assignmentHistory.map((assignment, index) => (
                                            <tr key={assignment.id}>
                                                <td>
                                                    <div className="fw-medium">{assignment.structure_name}</div>
                                                    <small className="text-muted">{assignment.company_name}</small>
                                                </td>
                                                <td>
                                                    <div>
                                                        <small className="text-muted d-block">From: {new Date(assignment.effective_from).toLocaleDateString()}</small>
                                                        <small className="text-muted">To: {assignment.effective_to ? new Date(assignment.effective_to).toLocaleDateString() : 'Ongoing'}</small>
                                                    </div>
                                                </td>
                                                <td>
                                                    <div className="fw-medium">৳{formatCurrency(assignment.base_salary)}</div>
                                                    {assignment.custom_base_salary && (
                                                        <small className="text-info">Custom Override</small>
                                                    )}
                                                </td>
                                                <td>
                                                    {getStatusBadge(assignment.is_active, assignment.effective_to)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowHistoryModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Assign Modal */}
                <Modal show={showBulkAssignModal} onHide={() => setShowBulkAssignModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                            Bulk Assign Salary Structure
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="mb-4">
                            <p className="text-muted">
                                Assign salary structure to multiple employees at once. Select employees who don&apos;t have an active salary structure assignment.
                            </p>
                        </div>

                        {/* Add filter section */}
                        <Row className="mb-4">
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Company</Form.Label>
                                    <Form.Select
                                        value={companyFilter}
                                        onChange={(e) => {
                                            setCompanyFilter(e.target.value);
                                            setLocationFilter('');
                                            setDepartmentFilter('');
                                        }}
                                    >
                                        <option value="">All Companies</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Location</Form.Label>
                                    <Form.Select
                                        value={locationFilter}
                                        onChange={(e) => {
                                            setLocationFilter(e.target.value);
                                            setDepartmentFilter('');
                                        }}
                                        disabled={!companyFilter}
                                    >
                                        <option value="">All Locations</option>
                                        {locations
                                            .filter(loc => loc.company === parseInt(companyFilter))
                                            .map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Department</Form.Label>
                                    <Form.Select
                                        value={departmentFilter}
                                        onChange={(e) => setDepartmentFilter(e.target.value)}
                                        disabled={!companyFilter || !locationFilter}
                                    >
                                        <option value="">All Departments</option>
                                        {departments
                                            .filter(dept =>
                                                dept.company === parseInt(companyFilter) &&
                                                dept.location === parseInt(locationFilter))
                                            .map(department => (
                                                <option key={department.id} value={department.id}>
                                                    {department.name}
                                                </option>
                                            ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <Form.Label className="mb-0">Employees <span className="text-danger">*</span></Form.Label>
                                        {employeesWithoutStructure.length > 0 && (
                                            <div className="d-flex gap-2">
                                                <AppButton
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={handleSelectAllEmployees}
                                                    disabled={bulkAssignData.employee_ids.length === employeesWithoutStructure.length}
                                                >
                                                    <IconifyIcon icon="solar:check-square-broken" className="me-1" />
                                                    Select All
                                                </AppButton>
                                                <AppButton
                                                    variant="outline-secondary"
                                                    size="sm"
                                                    onClick={handleDeselectAllEmployees}
                                                    disabled={bulkAssignData.employee_ids.length === 0}
                                                >
                                                    <IconifyIcon icon="solar:close-square-broken" className="me-1" />
                                                    Deselect All
                                                </AppButton>
                                            </div>
                                        )}
                                    </div>
                                    <div className="border rounded p-3" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                        {filteredEmployeesWithoutStructure.length === 0 ? (
                                            <div className="text-center text-muted py-3">
                                                <IconifyIcon icon="solar:user-check-broken" className="fs-24 mb-2" />
                                                <div>
                                                    {employeesWithoutStructure.length === 0
                                                        ? "All employees have salary structures assigned"
                                                        : "No employees match the selected filters"}
                                                </div>
                                            </div>
                                        ) : (
                                            filteredEmployeesWithoutStructure.map(employee => (
                                                <Form.Check
                                                    key={employee.employee_id}
                                                    type="checkbox"
                                                    id={`employee-${employee.employee_id}`}
                                                    label={
                                                        <div className="d-flex align-items-center">
                                                            <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                <IconifyIcon icon="solar:user-broken" className="text-primary fs-12" />
                                                            </div>
                                                            <div>
                                                                <div className="fw-medium">{employee.full_name || `${employee.employee_full_name}`}</div>
                                                                <small className="text-muted">ID: {employee.employee_id}</small>
                                                                <div className="d-flex gap-2 mt-1">
                                                                    {employee.employee_company && (
                                                                        <Badge bg="info" className="fs-11">
                                                                            {employee.employee_company.name || employee.company_name}
                                                                        </Badge>
                                                                    )}
                                                                    {employee.employee_working_location && (
                                                                        <Badge bg="secondary" className="fs-11">
                                                                            {employee.employee_working_location.name}
                                                                        </Badge>
                                                                    )}
                                                                    {employee.employee_department && (
                                                                        <Badge bg="success" className="fs-11">
                                                                            {employee.employee_department.name || employee.department_name}
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    }
                                                    checked={bulkAssignData.employee_ids.includes(employee.employee_id)}
                                                    onChange={(e) => {
                                                        const employeeId = employee.employee_id;
                                                        setBulkAssignData(prev => ({
                                                            ...prev,
                                                            employee_ids: e.target.checked
                                                                ? [...prev.employee_ids, employeeId]
                                                                : prev.employee_ids.filter(id => id !== employeeId)
                                                        }));
                                                    }}
                                                    className="mb-2"
                                                />
                                            ))
                                        )}
                                    </div>
                                    <div className="d-flex justify-content-between align-items-center mt-2">
                                        <Form.Text className="text-muted">
                                            Selected: {bulkAssignData.employee_ids.length} of {filteredEmployeesWithoutStructure.length} employees (filtered from {employeesWithoutStructure.length} total)
                                        </Form.Text>
                                        {bulkAssignData.employee_ids.length > 0 && (
                                            <small className="text-success">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                {bulkAssignData.employee_ids.length} employee{bulkAssignData.employee_ids.length > 1 ? 's' : ''} selected
                                            </small>
                                        )}
                                    </div>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Salary Structure <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={bulkAssignData.salary_structure_id}
                                        onChange={(e) => setBulkAssignData(prev => ({ ...prev, salary_structure_id: e.target.value }))}
                                    >
                                        <option value="">Select Structure</option>
                                        {salaryStructures.map(structure => (
                                            <option key={structure.id} value={structure.id}>
                                                {structure.structure_name} - {structure.company_name} - {structure.base_salary}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        value={bulkAssignData.effective_from}
                                        onChange={(e) => setBulkAssignData(prev => ({ ...prev, effective_from: e.target.value }))}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Custom Base Salary (Optional)</Form.Label>
                                    <Form.Control
                                        type="number"
                                        value={bulkAssignData.custom_base_salary}
                                        onChange={(e) => setBulkAssignData(prev => ({ ...prev, custom_base_salary: e.target.value }))}
                                        placeholder="Override default base salary for all selected employees"
                                        step="0.01"
                                        min="0"
                                    />
                                    <Form.Text className="text-muted">
                                        Leave blank to use each structure&apos;s default base salary
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowBulkAssignModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="success"
                            onClick={handleBulkAssignSubmit}
                            disabled={submitLoading || bulkAssignData.employee_ids.length === 0 || !bulkAssignData.salary_structure_id}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Assigning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                    Assign to {bulkAssignData.employee_ids.length} Employees
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .hover-shadow:hover {
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        transform: translateY(-1px);
                        transition: all 0.2s ease;
                    }

                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }

                    .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .avatar-xs {
                        width: 24px;
                        height: 24px;
                        font-size: 0.75rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .fs-12 {
                        font-size: 0.75rem;
                    }

                    .fs-15 {
                        font-size: 0.9375rem;
                    }

                    .fs-18 {
                        font-size: 1.125rem;
                    }

                    .fs-24 {
                        font-size: 1.5rem;
                    }

                    .fs-48 {
                        font-size: 3rem;
                    }

                    .dropdown-menu.show {
                        border: 1px solid #dee2e6;
                        border-radius: 0.375rem;
                    }

                    .dropdown-item:hover {
                        background-color: #f8f9fa;
                    }

                    .dropdown-item:active {
                        background-color: #e9ecef;
                    }

                    .fs-10 {
        font-size: 0.625rem;
    }
    
    .dropdown-header {
        padding: 0.5rem 1rem;
        margin-bottom: 0;
        font-size: 0.75rem;
        color: inherit;
        white-space: nowrap;
        background-color: transparent;
        border-bottom: 1px solid #dee2e6;
    }
    
    .dropdown-item .badge {
        font-size: 0.625rem;
        padding: 0.25rem 0.5rem;
    }
    
    .dropdown-item:hover .badge {
        background-color: inherit !important;
    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeSalaryStructurePage;