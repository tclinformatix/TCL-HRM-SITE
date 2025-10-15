'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import { Button, Card, CardBody, CardHeader, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';

// Searchable Employee Dropdown Component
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

    useEffect(() => {
        if (value) {
            const employee = employees.find(emp => emp.employee_id === value || emp.employee_id?.toString() === value?.toString());
            setSelectedEmployee(employee);
        } else {
            setSelectedEmployee(null);
        }
    }, [value, employees]);

    const filteredEmployees = useMemo(() => {
        if (!searchTerm) return employees;
        return employees.filter(employee =>
            `${employee.employee_full_name}`
                .toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.employee_id?.toString().includes(searchTerm)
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

    const handleClear = (e) => {
        e.stopPropagation();
        setSelectedEmployee(null);
        onChange({
            target: {
                name: name,
                value: '' // This should remain empty string for clearing
            }
        });
    };

    return (
        <div className="position-relative">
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
                <div className="d-flex align-items-center gap-2">
                    {selectedEmployee && !disabled && (
                        <IconifyIcon 
                            icon="solar:close-circle-broken" 
                            className="text-danger"
                            onClick={handleClear}
                            style={{ cursor: 'pointer' }}
                        />
                    )}
                    <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
                </div>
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
                            autoFocus
                        />
                    </div>

                    {filteredEmployees.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No employees found for this company
                        </div>
                    ) : (
                        filteredEmployees.map(employee => (
                            <button
                                key={employee.employee_id}
                                type="button"
                                className="dropdown-item d-flex align-items-center"
                                onClick={() => handleSelect(employee)}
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

const DocumentTemplatesPage = () => {
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        isSuperUser
    } = usePagePermissions('generate-documents', ['view', 'export']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canDownload: hasPermission('export'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // States
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [showGenerationModal, setShowGenerationModal] = useState(false);
    const [generationStep, setGenerationStep] = useState('type'); // 'type', 'selection'
    const [generationType, setGenerationType] = useState(''); // 'existing', 'new'
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [generationLoading, setGenerationLoading] = useState(false);
    const [generationError, setGenerationError] = useState('');
    const [generationSuccess, setGenerationSuccess] = useState(null);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [designations, setDesignations] = useState([]);
    const [salaryStructures, setSalaryStructures] = useState([]);
    const [salaryStructuresLoading, setSalaryStructuresLoading] = useState(false);
    const [selectedSalaryStructureDetails, setSelectedSalaryStructureDetails] = useState(null);

    // Form data for new employee
    const [newEmployeeData, setNewEmployeeData] = useState({
        employee_first_name: '',
        employee_middle_name: '',
        employee_last_name: '',
        employee_personal_phone_no: '',
        employee_email: '',
        employee_present_address: '',
        employee_company: '',
        employee_department: '',
        employee_designation: '',
        employee_working_location: '',
        employee_appointment_location: '',
        employee_joining_date: '',
        employee_hiring_date: '',
        reports_to: '',
        salary_structure: '',
        custom_base_salary: '',
        mobile_bill: '',
        overtime: '',
        notes: ''
    });

    // Employee data
    const [employeeData, setEmployeeData] = useState([]);
    const [employeesLoading, setEmployeesLoading] = useState(false);

    // Dropdown data
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);

    // Filters for employee selection
    const [companyFilter, setCompanyFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');

    // API Configuration
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Alert function
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // Fetch templates
    const fetchTemplates = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/core_hr/document-templates/`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                setTemplates(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching templates:', error);
            showAlert('Failed to fetch templates', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    // Fetch employees
    const fetchEmployees = useCallback(async () => {
        try {
            setEmployeesLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/employee/employees/fetch-all/`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                setEmployeeData(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
        } finally {
            setEmployeesLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Fetch salary structures
    const fetchSalaryStructures = useCallback(async () => {
        try {
            setSalaryStructuresLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-salary-structures/related-data/`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                setSalaryStructures(Array.isArray(data.salary_structures) ? data.salary_structures : []);
            }
        } catch (error) {
            console.error('Error fetching salary structures:', error);
        } finally {
            setSalaryStructuresLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchDropdownData = useCallback(async () => {
        try {
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            const [companiesRes, departmentsRes, locationsRes, designationsRes] = await Promise.all([
                fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, { headers })
            ]);

            if (companiesRes.ok) {
                const companiesData = await companiesRes.json();
                setCompanies(Array.isArray(companiesData) ? companiesData : []);
            }

            if (departmentsRes.ok) {
                const departmentsData = await departmentsRes.json();
                setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
            }

            if (locationsRes.ok) {
                const locationsData = await locationsRes.json();
                setLocations(Array.isArray(locationsData) ? locationsData : []);
            }

            if (designationsRes.ok) {
                const designationsData = await designationsRes.json();
                setDesignations(Array.isArray(designationsData) ? designationsData : []);
            }

        } catch (error) {
            console.error('Error fetching dropdown data:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchTemplates();
            fetchEmployees();
            fetchDropdownData();
            fetchSalaryStructures(); // Add this line
        }
    }, [permissionsLoading, uiPermissions.canView, fetchTemplates, fetchEmployees, fetchDropdownData, fetchSalaryStructures]);

    // // Deselect all employees when filters change
    // useEffect(() => {
    //     if (generationStep === 'selection' && generationType === 'existing') {
    //         setSelectedEmployeeIds([]);
    //     }
    // }, [employeeSearchTerm, companyFilter, departmentFilter, locationFilter]);

    // Fetch and set selected salary structure details
    useEffect(() => {
        if (newEmployeeData.salary_structure) {
            const structure = salaryStructures.find(s => s.id.toString() === newEmployeeData.salary_structure.toString());
            setSelectedSalaryStructureDetails(structure || null);
        } else {
            setSelectedSalaryStructureDetails(null);
        }
    }, [newEmployeeData.salary_structure, salaryStructures]);

    // Filtered templates
    const filteredTemplates = useMemo(() => {
        return templates.filter(template =>
            template.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            template.description?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [templates, searchTerm]);

    // Filtered employees
    const filteredEmployees = useMemo(() => {
        return employeeData.filter(employee => {
            const matchesSearch = employeeSearchTerm === '' ||
                employee.employee_full_name?.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
                employee.employee_id?.toLowerCase().includes(employeeSearchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' ||
                (employee.employee_company && employee.employee_company.toString() === companyFilter);

            const matchesDepartment = departmentFilter === '' ||
                (employee.employee_department && employee.employee_department.toString() === departmentFilter);

            const matchesLocation = locationFilter === '' ||
                (employee.employee_working_location && employee.employee_working_location.toString() === locationFilter);

            return matchesSearch && matchesCompany && matchesDepartment && matchesLocation;
        });
    }, [employeeData, employeeSearchTerm, companyFilter, departmentFilter, locationFilter]);

    // Handle template selection
    const handleTemplateClick = (template) => {
        if (!uiPermissions.canDownload) {
            showAlert('You do not have permission to generate documents', 'danger');
            return;
        }

        setSelectedTemplate(template);
        setShowGenerationModal(true);
        setGenerationStep('type');
        setGenerationType('');
        setSelectedEmployeeIds([]);
        setGenerationError('');
        setGenerationSuccess(null);
    };

    // Handle type selection
    const handleTypeSelection = (type) => {
        setGenerationType(type);
        setGenerationStep('selection');
        setGenerationError('');

        // Reset new employee data when selecting new employee type
        if (type === 'new') {
            setNewEmployeeData({
                employee_first_name: '',
                employee_middle_name: '',
                employee_last_name: '',
                employee_personal_phone_no: '',
                employee_email: '',
                employee_present_address: '',
                employee_company: '',
                employee_department: '',
                employee_designation: '',
                employee_working_location: '',
                employee_appointment_location: '',
                employee_joining_date: '',
                employee_hiring_date: '',
                reports_to: '',
                salary_structure: '',
                custom_base_salary: '',
                mobile_bill: '',
                overtime: '',
                notes: ''
            });
        }
    };

    // Handle employee selection toggle
    const handleEmployeeToggle = (employeeId) => {
        setSelectedEmployeeIds(prev => {
            const isSelected = prev.includes(employeeId);
            return isSelected
                ? prev.filter(id => id !== employeeId)
                : [...prev, employeeId];
        });
    };

    // Select all filtered employees
    const handleSelectAll = () => {
        const allIds = filteredEmployees.map(emp => emp.employee_id);
        setSelectedEmployeeIds(allIds);
    };

    // Deselect all
    const handleDeselectAll = () => {
        setSelectedEmployeeIds([]);
    };

    // Handle document generation
    const handleGenerateDocuments = async () => {
        try {
            setGenerationLoading(true);
            setGenerationError('');

            // NEW EMPLOYEE
            if (generationType === 'new') {
                // Validate new employee data
                const requiredFields = [
                    'employee_first_name',
                    'employee_last_name',
                    'employee_personal_phone_no',
                    'employee_company',
                    'employee_department',
                    'employee_designation',
                    'employee_working_location',
                    'employee_joining_date',
                    'salary_structure',
                    'reports_to'
                ];

                const missingFields = requiredFields.filter(field => !newEmployeeData[field]);
                if (missingFields.length > 0) {
                    setGenerationError(`Required fields missing: ${missingFields.join(', ')}`);
                    return;
                }

                // Validate hiring date vs joining date
                if (newEmployeeData.employee_hiring_date && newEmployeeData.employee_joining_date) {
                    const hiringDate = new Date(newEmployeeData.employee_hiring_date);
                    const joiningDate = new Date(newEmployeeData.employee_joining_date);
                    
                    if (hiringDate > joiningDate) {
                        setGenerationError('Hiring date cannot be after joining date');
                        return;
                    }
                }

                const endpoint = `${API_BASE_URL}/api/core_hr/document-generations/create_for_new_employee/`;
                const payload = {
                    employee_first_name: newEmployeeData.employee_first_name,
                    employee_middle_name: newEmployeeData.employee_middle_name || '',
                    employee_last_name: newEmployeeData.employee_last_name,
                    employee_personal_phone_no: newEmployeeData.employee_personal_phone_no,
                    employee_email: newEmployeeData.employee_email || '',
                    employee_present_address: newEmployeeData.employee_present_address || '',
                    employee_company: parseInt(newEmployeeData.employee_company),
                    employee_department: parseInt(newEmployeeData.employee_department),
                    employee_designation: parseInt(newEmployeeData.employee_designation),
                    employee_working_location: parseInt(newEmployeeData.employee_working_location),
                    employee_appointment_location: newEmployeeData.employee_appointment_location ? parseInt(newEmployeeData.employee_appointment_location) : null,
                    employee_joining_date: newEmployeeData.employee_joining_date,
                    employee_hiring_date: newEmployeeData.employee_hiring_date || newEmployeeData.employee_joining_date,
                    reports_to: newEmployeeData.reports_to || null,
                    template: parseInt(selectedTemplate.id),
                    salary_structure: parseInt(newEmployeeData.salary_structure),
                    custom_base_salary: newEmployeeData.custom_base_salary ? parseFloat(newEmployeeData.custom_base_salary) : null,
                    mobile_bill: newEmployeeData.mobile_bill ? parseFloat(newEmployeeData.mobile_bill) : null,
                    overtime: newEmployeeData.overtime || '',
                    notes: newEmployeeData.notes || ''
                };

                // Step 1: Create document generation
                const createResponse = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });

                const createData = await createResponse.json();

                if (!createResponse.ok) {
                    setGenerationError(createData.error || 'Failed to create document generation');
                    return;
                }

                const documentGenerationId = createData.id;

                // Step 2: Download the DOCX file
                const downloadEndpoint = `${API_BASE_URL}/api/core_hr/document-generations/download-appointment-docx/`;
                const downloadPayload = {
                    document_generation_id: documentGenerationId
                };

                const downloadResponse = await fetch(downloadEndpoint, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(downloadPayload)
                });

                if (downloadResponse.ok) {
                    // Get filename from Content-Disposition header
                    const contentDisposition = downloadResponse.headers.get('content-disposition');
                    let filename = `${createData.document_number}.docx`;

                    if (contentDisposition) {
                        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                        if (filenameMatch && filenameMatch[1]) {
                            filename = filenameMatch[1].replace(/['"]/g, '');
                        }
                    }

                    // Create blob and download
                    const blob = await downloadResponse.blob();
                    const url = window.URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = filename;
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    window.URL.revokeObjectURL(url);

                    setGenerationSuccess({
                        message: 'New employee created and document generated successfully!',
                        successCount: 1,
                        failedCount: 0,
                        errors: null
                    });

                    showAlert('New employee created and document generated successfully!', 'success');

                    // Refresh employee list
                    fetchEmployees();
                } else {
                    const errorData = await downloadResponse.json().catch(() => ({}));
                    setGenerationError(errorData.error || 'Failed to download document');
                    return;
                }

            }
            // EXISTING EMPLOYEE(S)
            else if (generationType === 'existing') {
                if (selectedEmployeeIds.length === 0) {
                    setGenerationError('Please select at least one employee');
                    return;
                }

                const isSingleEmployee = selectedEmployeeIds.length === 1;

                // Step 1: Create document generation(s)
                const createEndpoint = `${API_BASE_URL}/api/core_hr/document-generations/create_for_existing_employee/`;

                // Prepare payload - single vs bulk
                const createPayload = isSingleEmployee
                    ? {
                        employee_id: selectedEmployeeIds[0],
                        template: parseInt(selectedTemplate.id)
                    }
                    : {
                        employee_ids: selectedEmployeeIds,
                        template: parseInt(selectedTemplate.id)
                    };

                const createResponse = await fetch(createEndpoint, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(createPayload)
                });

                const createData = await createResponse.json();

                if (!createResponse.ok) {
                    setGenerationError(createData.error || 'Failed to create document generation');
                    return;
                }

                // Step 2: Download document(s)
                const downloadEndpoint = `${API_BASE_URL}/api/core_hr/document-generations/download-appointment-docx/`;

                if (isSingleEmployee) {
                    // Single employee - direct download
                    const documentGenerationId = createData.data.id;

                    const downloadPayload = {
                        document_generation_id: documentGenerationId
                    };

                    const downloadResponse = await fetch(downloadEndpoint, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${API_TOKEN}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(downloadPayload)
                    });

                    if (downloadResponse.ok) {
                        const contentDisposition = downloadResponse.headers.get('content-disposition');
                        let filename = `${createData.data.document_number}.docx`;

                        if (contentDisposition) {
                            const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                            if (filenameMatch && filenameMatch[1]) {
                                filename = filenameMatch[1].replace(/['"]/g, '');
                            }
                        }

                        const blob = await downloadResponse.blob();
                        const url = window.URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = filename;
                        document.body.appendChild(link);
                        link.click();
                        link.remove();
                        window.URL.revokeObjectURL(url);

                        setGenerationSuccess({
                            message: createData.message || 'Document generated and downloaded successfully!',
                            successCount: 1,
                            failedCount: 0,
                            errors: null
                        });

                        showAlert('Document generated and downloaded successfully!', 'success');
                    } else {
                        const errorData = await downloadResponse.json().catch(() => ({}));
                        setGenerationError(errorData.error || 'Failed to download document');
                        return;
                    }

                } else {
                    // Multiple employees - bulk download
                    const documentIds = createData.results.map(doc => doc.id);

                    const downloadPayload = {
                        document_generation_ids: documentIds
                    };

                    const downloadResponse = await fetch(downloadEndpoint, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${API_TOKEN}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(downloadPayload)
                    });

                    if (downloadResponse.ok) {
                        // Get the ZIP file as blob
                        const blob = await downloadResponse.blob();
                        
                        // Get summary info from headers
                        const totalRequested = downloadResponse.headers.get('X-Total-Requested');
                        const successful = downloadResponse.headers.get('X-Successful');
                        const newlyGenerated = downloadResponse.headers.get('X-Newly-Generated');
                        const failed = downloadResponse.headers.get('X-Failed');
                        
                        // Create download link for ZIP file
                        const url = window.URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = 'documents.zip';
                        document.body.appendChild(link);
                        link.click();
                        link.remove();
                        window.URL.revokeObjectURL(url);

                        setGenerationSuccess({
                            message: `Successfully generated document(s).${failed > 0 ? ` ${failed} failed.` : ''}`,
                            successCount: parseInt(successful) || 0,
                            failedCount: parseInt(failed) || 0,
                            errors: null
                        });

                        showAlert(
                            `Documents generated: ${successful} successful${failed > 0 ? `, ${failed} failed` : ''}`,
                            failed > 0 ? 'warning' : 'success'
                        );
                    } else {
                        const errorData = await downloadResponse.json().catch(() => ({}));
                        setGenerationError(errorData.error || 'Failed to download documents');
                        return;
                    }
                }
            }

        } catch (error) {
            console.error('Error generating documents:', error);
            setGenerationError('Failed to generate documents. Please try again.');
        } finally {
            setGenerationLoading(false);
        }
    };

    // Handle modal close
    const handleModalClose = () => {
        setShowGenerationModal(false);
        setSelectedTemplate(null);
        setGenerationStep('type');
        setGenerationType('');
        setSelectedEmployeeIds([]);
        setEmployeeSearchTerm('');
        setCompanyFilter('');
        setDepartmentFilter('');
        setLocationFilter('');
        setGenerationError('');
        setGenerationSuccess(null);

        // Reset new employee data
        setNewEmployeeData({
            employee_first_name: '',
            employee_middle_name: '',
            employee_last_name: '',
            employee_personal_phone_no: '',
            employee_email: '',
            employee_present_address: '',
            employee_company: '',
            employee_department: '',
            employee_designation: '',
            employee_working_location: '',
            employee_appointment_location: '',
            employee_joining_date: '',
            employee_hiring_date: '',
            reports_to: '',
            salary_structure: '',
            custom_base_salary: '',
            mobile_bill: '',
            overtime: '',
            notes: ''
        });
    };

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Documents" title="Document Templates" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Checking permissions...</p>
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
                <PageTitle subName="Documents" title="Document Templates" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading templates...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="generate-documents" requiredAction="view">
            <>
                <PageTitle subName="Documents" title="Document Templates" />

                {/* Alert */}
                {alert.show && (
                    <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                        {alert.message}
                    </Alert>
                )}

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <h4 className="mb-0">All Document Templates</h4>
                                </div>

                                {/* Search */}
                                <Row>
                                    <Col md={6}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search templates..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody>
                                {filteredTemplates.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Templates Found</h5>
                                        <p className="text-muted">
                                            {searchTerm ? 'Try adjusting your search criteria' : 'No templates available'}
                                        </p>
                                    </div>
                                ) : (
                                    <Row>
                                        {filteredTemplates.map((template) => (
                                            <Col key={template.id} md={4} className="mb-4">
                                                <Card
                                                    className="h-100 cursor-pointer border-2 hover-card"
                                                    onClick={() => handleTemplateClick(template)}
                                                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                                >
                                                    <CardBody>
                                                        <div className="text-center mb-3">
                                                            <IconifyIcon
                                                                icon="solar:document-text-broken"
                                                                className="fs-48 text-primary"
                                                            />
                                                        </div>
                                                        <h5 className="text-center mb-2">{template.name}</h5>
                                                        {template.description && (
                                                            <p className="text-muted text-center small mb-3">
                                                                {template.description}
                                                            </p>
                                                        )}
                                                        <div className="text-center">
                                                            <Badge bg="primary">
                                                                Click to Generate
                                                            </Badge>
                                                        </div>
                                                    </CardBody>
                                                </Card>
                                            </Col>
                                        ))}
                                    </Row>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Generation Modal */}
                <Modal
                    show={showGenerationModal}
                    onHide={handleModalClose}
                    size="lg"
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-add-broken" className="me-2" />
                            Generate: {selectedTemplate?.name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {!generationSuccess ? (
                            <div>
                                {/* Step 1: Type Selection */}
                                {generationStep === 'type' && (
                                    <div>
                                        <Alert variant="info" className="mb-4">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                Document Generation
                                            </h6>
                                            <p className="mb-0">
                                                Select employee type for document generation
                                            </p>
                                        </Alert>

                                        <Row className="g-3">
                                            <Col md={6}>
                                                <Card
                                                    className="h-100 cursor-pointer border-2 hover-card text-center"
                                                    onClick={() => handleTypeSelection('existing')}
                                                    style={{ cursor: 'pointer' }}
                                                >
                                                    <CardBody className="p-4">
                                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-primary mb-3" />
                                                        <h5 className="mb-2">Existing Employees</h5>
                                                        <p className="text-muted mb-0">
                                                            Generate documents for existing employees
                                                        </p>
                                                    </CardBody>
                                                </Card>
                                            </Col>
                                            <Col md={6}>
                                                <Card
                                                    className="h-100 cursor-pointer border-2 hover-card text-center"
                                                    onClick={() => handleTypeSelection('new')}
                                                    style={{ cursor: 'pointer' }}
                                                >
                                                    <CardBody className="p-4">
                                                        <IconifyIcon icon="solar:user-plus-broken" className="fs-48 text-success mb-3" />
                                                        <h5 className="mb-2">New Employee</h5>
                                                        <p className="text-muted mb-0">
                                                            Create employee with document
                                                        </p>
                                                    </CardBody>
                                                </Card>
                                            </Col>
                                        </Row>
                                    </div>
                                )}

                                {/* Step 2: Employee Selection (Existing) */}
                                {generationStep === 'selection' && generationType === 'existing' && (
                                    <div>
                                        {generationError && (
                                            <Alert variant="danger" className="mb-3">
                                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                {generationError}
                                            </Alert>
                                        )}

                                        <Button
                                            variant="outline-secondary"
                                            size="sm"
                                            onClick={() => {
                                                setGenerationStep('type');
                                                setSelectedEmployeeIds([]); // Add this line
                                            }}
                                            className="mb-3"
                                        >
                                            <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                            Back
                                        </Button>

                                        <div className="mb-3 d-flex justify-content-between align-items-center">
                                            <h6 className="mb-0">
                                                Select Employees
                                                <Badge bg="info" className="ms-2">
                                                    {selectedEmployeeIds.length} selected
                                                </Badge>
                                            </h6>
                                            <div>
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={handleSelectAll}
                                                    className="me-2"
                                                >
                                                    Select All ({filteredEmployees.length})
                                                </Button>
                                                <Button
                                                    variant="outline-secondary"
                                                    size="sm"
                                                    onClick={handleDeselectAll}
                                                >
                                                    Deselect All
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Filters */}
                                        <Row className="mb-3">
                                            <Col md={12}>
                                                <InputGroup size="sm">
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search employees..."
                                                        value={employeeSearchTerm}
                                                        onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                                    />
                                                </InputGroup>
                                            </Col>
                                        </Row>

                                        <Row className="mb-3">
                                            <Col md={4}>
                                                <Form.Select
                                                    size="sm"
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
                                            <Col md={4}>
                                                <Form.Select
                                                    size="sm"
                                                    value={locationFilter}
                                                    onChange={(e) => setLocationFilter(e.target.value)}
                                                    disabled={!companyFilter}
                                                >
                                                    <option value="">All Locations</option>
                                                    {locations
                                                        .filter(loc => loc.company?.toString() === companyFilter)
                                                        .map(loc => (
                                                            <option key={loc.id} value={loc.id}>
                                                                {loc.name}
                                                            </option>
                                                        ))}
                                                </Form.Select>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Select
                                                    size="sm"
                                                    value={departmentFilter}
                                                    onChange={(e) => setDepartmentFilter(e.target.value)}
                                                    disabled={!locationFilter || !companyFilter}
                                                >
                                                    <option value="">All Departments</option>
                                                    {departments
                                                        .filter(dept =>dept.location?.toString() === locationFilter)
                                                        .map(dept => (
                                                            <option key={dept.id} value={dept.id}>
                                                                {dept.name}
                                                            </option>
                                                        ))}
                                                </Form.Select>
                                            </Col>
                                        </Row>

                                        {/* Employee List */}
                                        <div
                                            className="border rounded"
                                            style={{ maxHeight: '400px', overflowY: 'auto' }}
                                        >
                                            {employeesLoading ? (
                                                <div className="text-center py-4">
                                                    <Spinner animation="border" size="sm" />
                                                    <p className="mt-2 mb-0">Loading employees...</p>
                                                </div>
                                            ) : filteredEmployees.length > 0 ? (
                                                filteredEmployees.map((employee) => (
                                                    <div
                                                        key={employee.employee_id}
                                                        className={`p-3 border-bottom cursor-pointer hover-bg-light ${selectedEmployeeIds.includes(employee.employee_id)
                                                            ? 'bg-primary bg-opacity-10'
                                                            : ''
                                                            }`}
                                                        onClick={() => handleEmployeeToggle(employee.employee_id)}
                                                        style={{ cursor: 'pointer' }}
                                                    >
                                                        <div className="d-flex align-items-center">
                                                            <Form.Check
                                                                type="checkbox"
                                                                checked={selectedEmployeeIds.includes(employee.employee_id)}
                                                                onChange={() => { }}
                                                                className="me-3"
                                                            />
                                                            {employee.employee_photo ? (
                                                                <Image
                                                                    src={employee.employee_photo}
                                                                    alt="employee"
                                                                    className="avatar-sm rounded-circle me-3"
                                                                    width={40}
                                                                    height={40}
                                                                />
                                                            ) : (
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                </div>
                                                            )}
                                                            <div className="flex-grow-1">
                                                                <div className="fw-medium">{employee.employee_full_name}</div>
                                                                <small className="text-muted">
                                                                    ID: {employee.employee_id} |
                                                                    {employee.employee_department_name || 'N/A'} |
                                                                    {employee.employee_designation_name || 'N/A'}
                                                                </small>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="p-4 text-center text-muted">
                                                    <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 mb-2" />
                                                    <p className="mb-0">No employees found</p>
                                                </div>
                                            )}
                                        </div>

                                        <small className="text-muted mt-2 d-block">
                                            Showing {filteredEmployees.length} employees
                                        </small>
                                    </div>
                                )}

                                {/* New Employee Form - REPLACE THE EXISTING SECTION */}
                                {generationStep === 'selection' && generationType === 'new' && (
                                    <div>
                                        {generationError && (
                                            <Alert variant="danger" className="mb-3">
                                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                {generationError}
                                            </Alert>
                                        )}

                                        <Button
                                            variant="outline-secondary"
                                            size="sm"
                                            onClick={() => setGenerationStep('type')}
                                            className="mb-3"
                                        >
                                            <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                            Back
                                        </Button>

                                        <h6 className="mb-3">New Employee Details</h6>

                                        {/* Basic Information */}
                                        <h6 className="mb-3 mt-4">Basic Information</h6>
                                        <Row>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>First Name <span className="text-danger">*</span></Form.Label>
                                                    <Form.Control
                                                        type="text"
                                                        value={newEmployeeData.employee_first_name}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_first_name: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                    />
                                                </Form.Group>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Middle Name</Form.Label>
                                                    <Form.Control
                                                        type="text"
                                                        value={newEmployeeData.employee_middle_name}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_middle_name: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                    />
                                                </Form.Group>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Last Name <span className="text-danger">*</span></Form.Label>
                                                    <Form.Control
                                                        type="text"
                                                        value={newEmployeeData.employee_last_name}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_last_name: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                    />
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        {/* Contact Information */}
                                        <h6 className="mb-3">Contact Information</h6>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Personal Phone <span className="text-danger">*</span></Form.Label>
                                                    <Form.Control
                                                        type="text"
                                                        value={newEmployeeData.employee_personal_phone_no}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_personal_phone_no: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                    />
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Email</Form.Label>
                                                    <Form.Control
                                                        type="email"
                                                        value={newEmployeeData.employee_email}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_email: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                    />
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md={12}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Present Address</Form.Label>
                                                    <Form.Control
                                                        as="textarea"
                                                        rows={2}
                                                        value={newEmployeeData.employee_present_address}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_present_address: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                    />
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        {/* Company Information */}
                                        <h6 className="mb-3">Company Information</h6>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                                    <Form.Select
                                                        value={newEmployeeData.employee_company}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_company: e.target.value,
                                                            employee_department: '',
                                                            employee_designation: '',
                                                            employee_working_location: '',
                                                            employee_appointment_location: ''
                                                        }))}
                                                        disabled={generationLoading}
                                                    >
                                                        <option value="">Select Company...</option>
                                                        {companies.map(company => (
                                                            <option key={company.id} value={company.id}>
                                                                {company.name}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Working Location <span className="text-danger">*</span></Form.Label>
                                                    <Form.Select
                                                        value={newEmployeeData.employee_working_location}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_working_location: e.target.value
                                                        }))}
                                                        disabled={!newEmployeeData.employee_company || generationLoading}
                                                    >
                                                        <option value="">Select Location...</option>
                                                        {locations
                                                            .filter(loc => loc.company?.toString() === newEmployeeData.employee_company)
                                                            .map(loc => (
                                                                <option key={loc.id} value={loc.id}>
                                                                    {loc.name} - {loc.location_type}
                                                                </option>
                                                            ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Appointment Location</Form.Label>
                                                    <Form.Select
                                                        value={newEmployeeData.employee_appointment_location}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_appointment_location: e.target.value
                                                        }))}
                                                        disabled={!newEmployeeData.employee_company || generationLoading}
                                                    >
                                                        <option value="">Select Location...</option>
                                                        {locations
                                                            .filter(loc => loc.company?.toString() === newEmployeeData.employee_company)
                                                            .map(loc => (
                                                                <option key={loc.id} value={loc.id}>
                                                                    {loc.name} - {loc.location_type}
                                                                </option>
                                                            ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Department <span className="text-danger">*</span></Form.Label>
                                                    <Form.Select
                                                        value={newEmployeeData.employee_department}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_department: e.target.value
                                                        }))}
                                                        disabled={!newEmployeeData.employee_working_location || generationLoading}
                                                    >
                                                        <option value="">Select Department...</option>
                                                        {departments
                                                            .filter(dept => dept.location?.toString() === newEmployeeData.employee_working_location)
                                                            .map(dept => (
                                                                <option key={dept.id} value={dept.id}>
                                                                    {dept.name}
                                                                </option>
                                                            ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Designation <span className="text-danger">*</span></Form.Label>
                                                    <Form.Select
                                                        value={newEmployeeData.employee_designation}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_designation: e.target.value
                                                        }))}
                                                        disabled={!newEmployeeData.employee_department || generationLoading}
                                                    >
                                                        <option value="">Select Designation...</option>
                                                        {designations
                                                            .filter(desig => desig.department?.toString() === newEmployeeData.employee_department)
                                                            .map(desig => (
                                                                <option key={desig.id} value={desig.id}>
                                                                    {desig.title}
                                                                </option>
                                                            ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    {/* <UniversalSearchableDropdown
                                                        label="Reports To"
                                                        required
                                                        options={employeeData.filter(emp => emp.employee_company?.toString() === newEmployeeData.employee_company)}
                                                        value={newEmployeeData.reports_to}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            reports_to: e.target.value
                                                        }))}
                                                        placeholder={newEmployeeData.employee_company ? "Select Employee" : "Select Company First"}
                                                        isInvalid={false}
                                                        disabled={!newEmployeeData.employee_company}
                                                        labelKey="employee_full_name"
                                                        valueKey="employee_id"
                                                        isMulti
                                                        showIcon={false}
                                                        searchByBothKeys={true}
                                                        showLabelAndValue={true}
                                                    /> */}
                                                    <Form.Label>Reports To <span className='text-danger'>*</span></Form.Label>
                                                    <SearchableEmployeeDropdown
                                                        employees={employeeData.filter(emp => emp.employee_company?.toString() === newEmployeeData.employee_company)}
                                                        value={newEmployeeData.reports_to}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            reports_to: e.target.value
                                                        }))}
                                                        placeholder={newEmployeeData.employee_company ? "Select Employee" : "Select Company First"}
                                                        isInvalid={false}
                                                        disabled={!newEmployeeData.employee_company || generationLoading}
                                                        name="reports_to"
                                                    />
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        <Row>
                                        </Row>

                                        {/* Dates */}
                                        <h6 className="mb-3">Employment Dates</h6>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Joining Date <span className="text-danger">*</span></Form.Label>
                                                    <Form.Control
                                                        type="date"
                                                        value={newEmployeeData.employee_joining_date}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_joining_date: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                    />
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Hiring Date</Form.Label>
                                                    <Form.Control
                                                        type="date"
                                                        value={newEmployeeData.employee_hiring_date}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            employee_hiring_date: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Leave empty to use joining date
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        {/* Salary Information */}
                                        <h6 className="mb-3">Salary Information</h6>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Salary Structure <span className="text-danger">*</span></Form.Label>
                                                    <Form.Select
                                                        value={newEmployeeData.salary_structure}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            salary_structure: e.target.value
                                                        }))}
                                                        disabled={generationLoading || salaryStructuresLoading}
                                                    >
                                                        <option value="">Select Salary Structure...</option>
                                                        {salaryStructures.map(structure => (
                                                            <option key={structure.id} value={structure.id}>
                                                                {structure.structure_name} - {structure.company_name} - {structure.base_salary} (Range: {structure.min_salary} - {structure.max_salary})
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Custom Base Salary</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        value={newEmployeeData.custom_base_salary}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            custom_base_salary: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                        placeholder="Leave empty to use structure default"
                                                    />
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        {/* Salary Structure Details */}
                                        {selectedSalaryStructureDetails && (
                                            <Alert variant="info" className="mb-3">
                                                <h6 className="alert-heading mb-2">
                                                    <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                                                    Salary Structure Details
                                                </h6>
                                                <Row>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <strong>Structure Name:</strong> {selectedSalaryStructureDetails.structure_name}
                                                        </div>
                                                        <div className="mb-2">
                                                            <strong>Min Salary:</strong> ৳{parseFloat(selectedSalaryStructureDetails.min_salary).toLocaleString()}
                                                        </div>
                                                    </Col>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <strong>Base Salary:</strong> ৳{parseFloat(selectedSalaryStructureDetails.base_salary).toLocaleString()}
                                                        </div>
                                                        <div className="mb-2">
                                                            <strong>Max Salary:</strong> ৳{parseFloat(selectedSalaryStructureDetails.max_salary).toLocaleString()}
                                                        </div>
                                                    </Col>
                                                </Row>
                                                {selectedSalaryStructureDetails.description && (
                                                    <div className="mt-2">
                                                        <strong>Description:</strong> {selectedSalaryStructureDetails.description}
                                                    </div>
                                                )}
                                                {selectedSalaryStructureDetails.allowances_count > 0 && (
                                                    <div className="mt-2">
                                                        <Badge bg="success" className="me-2">
                                                            {selectedSalaryStructureDetails.allowances_count} Allowance(s)
                                                        </Badge>
                                                    </div>
                                                )}
                                                {selectedSalaryStructureDetails.deductions_count > 0 && (
                                                    <div className="mt-2">
                                                        <Badge bg="warning">
                                                            {selectedSalaryStructureDetails.deductions_count} Deduction(s)
                                                        </Badge>
                                                    </div>
                                                )}
                                            </Alert>
                                        )}

                                        {/* Additional Benefits */}
                                        <h6 className="mb-3">Additional Benefits</h6>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Mobile Bill</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        value={newEmployeeData.mobile_bill}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            mobile_bill: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                    />
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Overtime</Form.Label>
                                                    <Form.Control
                                                        type="text"
                                                        value={newEmployeeData.overtime}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            overtime: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                        placeholder="e.g., No overtime is considered"
                                                    />
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        {/* Notes */}
                                        <Row>
                                            <Col md={12}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Notes</Form.Label>
                                                    <Form.Control
                                                        as="textarea"
                                                        rows={2}
                                                        value={newEmployeeData.notes}
                                                        onChange={(e) => setNewEmployeeData(prev => ({
                                                            ...prev,
                                                            notes: e.target.value
                                                        }))}
                                                        disabled={generationLoading}
                                                    />
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        {generationError && (
                                            <Alert variant="danger" className="mb-3">
                                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                {generationError}
                                            </Alert>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : (
                            // Success Display
                            <div>
                                <Alert variant="success">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                        Document Generation Complete!
                                    </h6>
                                    <p className="mb-0">{generationSuccess.message}</p>
                                </Alert>

                                {generationSuccess.errors && generationSuccess.errors.length > 0 && (
                                    <Alert variant="warning" className="mt-3">
                                        <h6 className="alert-heading">
                                            <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                            Some Issues Occurred
                                        </h6>
                                        <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                            {generationSuccess.errors.map((error, index) => (
                                                <div key={index} className="small mb-1">• {error}</div>
                                            ))}
                                        </div>
                                    </Alert>
                                )}

                                <div className="text-center mt-3">
                                    <Button variant="primary" onClick={handleModalClose}>
                                        Close
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    {!generationSuccess && generationStep === 'selection' && (
                        <Modal.Footer>
                            <Button variant="secondary" onClick={handleModalClose}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleGenerateDocuments}
                                disabled={
                                    generationLoading ||
                                    (generationType === 'existing' && selectedEmployeeIds.length === 0) ||
                                    (generationType === 'new' && !newEmployeeData.employee_first_name)
                                }
                            >
                                {generationLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Generating...
                                    </>
                                ) : generationType === 'new' ? (
                                    <>
                                        <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                        Create & Generate
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:download-broken" className="me-1" />
                                        Generate & Download ({selectedEmployeeIds.length})
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    )}
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default DocumentTemplatesPage;