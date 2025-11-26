'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import * as XLSX from 'xlsx';
import { secureTokenManager } from '@/utils/secureTokenManager';

const DesignationManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Searchable Dropdown Component (Generic)
    const SearchableDropdown = ({
        options,
        value,
        onChange,
        placeholder = "Select Option",
        isInvalid = false,
        name = "dropdown",
        disabled = false,
        displayField = "name",
        valueField = "id",
        renderOption = null
    }) => {
        const [isOpen, setIsOpen] = useState(false);
        const [searchTerm, setSearchTerm] = useState('');
        const [selectedOption, setSelectedOption] = useState(null);
        const dropdownRef = useRef(null);

        useEffect(() => {
            if (value) {
                const option = options.find(opt => opt[valueField]?.toString() === value.toString());
                setSelectedOption(option);
            } else {
                setSelectedOption(null);
            }
        }, [value, options, valueField]);

        useEffect(() => {
            const handleClickOutside = (event) => {
                if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                    setIsOpen(false);
                }
            };

            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }, []);

        const filteredOptions = useMemo(() => {
            if (!searchTerm) return options;
            return options.filter(option =>
                option[displayField]?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                option[valueField]?.toString().includes(searchTerm)
            );
        }, [options, searchTerm, displayField, valueField]);

        const handleSelect = (option) => {
            setSelectedOption(option);
            onChange({
                target: {
                    name: name,
                    value: option[valueField]
                }
            });
            setIsOpen(false);
            setSearchTerm('');
        };

        const handleClear = (e) => {
            e.stopPropagation();
            setSelectedOption(null);
            onChange({
                target: {
                    name: name,
                    value: ''
                }
            });
            setSearchTerm('');
        };

        const getDisplayText = (option) => {
            if (renderOption) {
                return renderOption(option);
            }
            return option[displayField];
        };

        return (
            <div className="position-relative" ref={dropdownRef}>
                <div
                    className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
                    style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
                    onClick={() => !disabled && setIsOpen(!isOpen)}
                >
                    <span className={selectedOption ? 'text-dark' : 'text-muted'}>
                        {selectedOption ? getDisplayText(selectedOption) : placeholder}
                    </span>
                    <div className="d-flex align-items-center gap-1">
                        {selectedOption && !disabled && (
                            <span
                                onClick={handleClear}
                                style={{ cursor: 'pointer', padding: '2px' }}
                                className="text-muted"
                                title="Clear selection"
                            >
                                <IconifyIcon icon="solar:close-circle-bold" className="fs-16" />
                            </span>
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
                        <div className="p-2 sticky-top bg-white">
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder={`Search ${placeholder.toLowerCase()}...`}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                        {filteredOptions.length === 0 ? (
                            <div className="dropdown-item-text text-muted text-center py-3">
                                No options found
                            </div>
                        ) : (
                            filteredOptions.map(option => (
                                <button
                                    key={option[valueField]}
                                    type="button"
                                    className="dropdown-item"
                                    onClick={() => handleSelect(option)}
                                >
                                    {renderOption ? renderOption(option) : option[displayField]}
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>
        );
    };

    const [designations, setDesignations] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [levelFilter, setLevelFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(5);

    const [locations, setLocations] = useState([]);
    const [locationFilter, setLocationFilter] = useState('');
    const [selectedLocationForForm, setSelectedLocationForForm] = useState('');

    const [showAssignModal, setShowAssignModal] = useState(false);
    const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
    const [selectedDesignationForAssign, setSelectedDesignationForAssign] = useState(null);
    const [employees, setEmployees] = useState([]);
    const [selectedEmployees, setSelectedEmployees] = useState([]);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [employeeStatusFilter, setEmployeeStatusFilter] = useState('Active');
    const [assignmentLoading, setAssignmentLoading] = useState(false);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [alreadyAssignedEmployees, setAlreadyAssignedEmployees] = useState([]);
    const [loadingDesignationEmployees, setLoadingDesignationEmployees] = useState(false);
    const [designationEmployees, setDesignationEmployees] = useState([]);

    // Bulk assignment states
    const [bulkSelectedEmployees, setBulkSelectedEmployees] = useState([]);
    const [bulkEmployeeAssignments, setBulkEmployeeAssignments] = useState({});
    const [bulkAssignmentLoading, setBulkAssignmentLoading] = useState(false);
    const [bulkEmployeesData, setBulkEmployeesData] = useState([]);
    const [bulkSearchTerm, setBulkSearchTerm] = useState('');
    const [bulkStatusFilter, setBulkStatusFilter] = useState('Active');
    const [selectedCompanyForBulk, setSelectedCompanyForBulk] = useState('');

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    const [showRemoveEmployeeModal, setShowRemoveEmployeeModal] = useState(false);
    const [employeeToRemove, setEmployeeToRemove] = useState(null);
    const [previousModal, setPreviousModal] = useState(null);

    // Bulk add states
    const [showBulkAddModal, setShowBulkAddModal] = useState(false);
    const [bulkInputMethod, setBulkInputMethod] = useState('individual');
    const [bulkDesignations, setBulkDesignations] = useState([
        {
            title: '',
            description: '',
            designation_weight: 0,
            is_management: false,
            is_executive: false,
            department: '' // Add this
        }
    ]);

    const [commonData, setCommonData] = useState({
        company: '',
        department: ''
    });

    const [bulkErrors, setBulkErrors] = useState({});
    const [bulkSubmitLoading, setBulkSubmitLoading] = useState(false);

    // Excel upload states
    const [uploadedFile, setUploadedFile] = useState(null);
    const [excelData, setExcelData] = useState([]);
    const [excelPreview, setExcelPreview] = useState([]);
    const [uploadLoading, setUploadLoading] = useState(false);
    const [parseErrors, setParseErrors] = useState([]);

    // Form states
    const [selectedDesignation, setSelectedDesignation] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        location: '',  // Add this line
        department: '',
        title: '',
        description: '',
        designation_weight: 0,
        is_management: false,
        is_executive: false
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filtered departments based on selected company
    const [filteredDepartments, setFilteredDepartments] = useState([]);

    const handleItemsPerPageChange = (newItemsPerPage) => {
        setItemsPerPage(newItemsPerPage);
        setCurrentPage(1);
    };


    const [showAnalysisModal, setShowAnalysisModal] = useState(false);
    const [analysisData, setAnalysisData] = useState({
        totalDesignations: 0,
        designationsByLevel: {},
        designationsByCompany: {},
        designationsByDepartment: {},
        hierarchyData: []
    });
    const [analysisLoading, setAnalysisLoading] = useState(false);

    // ✅ PERMISSIONS: Hook for designation permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('designation', ['view', 'create', 'update', 'delete', 'assign']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAssign: hasPermission('assign'),
        canManage: hasAnyPermission(['create', 'update', 'delete', 'assign']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete', 'assign']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // API Functions
    const fetchDesignations = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDesignations(data);
            } else {
                throw new Error('Failed to fetch designations');
            }
        } catch (error) {
            // console.error('Error fetching designations:', error);
            showAlert('Failed to fetch designations', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data);
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchDepartments = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDepartments(data);
            }
        } catch (error) {
            // console.error('Error fetching departments:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchLocations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLocations(data);
            }
        } catch (error) {
            // console.error('Error fetching locations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchDesignations();
            fetchCompanies();
            fetchDepartments();
            fetchLocations(); // Add this line
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchDesignations, fetchCompanies, fetchDepartments, fetchLocations]);


    // Filter departments when company changes
    useEffect(() => {
        if (formData.company) {
            let companyDepartments = departments.filter(dept => dept.company == formData.company);

            // Add location filtering
            if (formData.location) {
                companyDepartments = companyDepartments.filter(dept => dept.location == formData.location);
            }

            setFilteredDepartments(companyDepartments);
        } else {
            setFilteredDepartments([]);
        }
    }, [formData.company, formData.location, departments]);

    const createDesignation = async (designationData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(designationData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create designation');
        }

        return response.json();
    };

    const updateDesignation = async (id, designationData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(designationData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update designation');
        }

        return response.json();
    };

    const deleteDesignation = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete designation');
        }
    };

    const resetForm = () => {
        setFormData({
            company: '',
            location: '',
            department: '',
            title: '',
            description: '',
            designation_weight: 0,
            is_management: false,
            is_executive: false
        });
        setFormErrors({});
        setSelectedDesignation(null);
    };

    const handleAnalysisClick = () => {
        setShowAnalysisModal(true);
        fetchDesignationAnalysis();
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.location) {
            errors.location = 'Location is required';
        }

        if (!formData.department) {
            errors.department = 'Department is required';
        }

        if (!formData.title.trim()) {
            errors.title = 'Designation title is required';
        }

        if (formData.designation_weight < 0) {
            errors.designation_weight = 'Designation weight cannot be negative';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create designations', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (designation) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update designations', 'warning');
            return;
        }
        setSelectedDesignation(designation);
        setFormData({
            company: designation.company || '',
            location: designation.department ? departments.find(d => d.id === designation.department)?.location || '' : '', // Add this line
            department: designation.department || '',
            title: designation.title || '',
            description: designation.description || '',
            designation_weight: designation.designation_weight || 0,
            is_management: designation.is_management || false,
            is_executive: designation.is_executive || false
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (designation) => {
        setSelectedDesignation(designation);
        setShowViewModal(true);
    };

    const handleDeleteClick = (designation) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete designations', 'warning');
            return;
        }
        setSelectedDesignation(designation);
        setShowDeleteModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : (type === 'number' ? parseInt(value) || 0 : value)
        }));

        // Clear dependent fields when parent fields change
        if (name === 'company') {
            setFormData(prev => ({
                ...prev,
                location: '',
                department: ''
            }));
        } else if (name === 'location') {
            setFormData(prev => ({
                ...prev,
                department: ''
            }));
        }

        // Clear error when user starts typing
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createDesignation(formData);
            setShowAddModal(false);
            resetForm();
            await fetchDesignations();
            showAlert('Designation created successfully!', 'success');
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
            await updateDesignation(selectedDesignation.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchDesignations();
            showAlert('Designation updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteDesignation(selectedDesignation.id);
            setShowDeleteModal(false);
            await fetchDesignations();
            showAlert('Designation deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedDesignation(null);
        }
    };

    const fetchEmployeesForCompany = async (companyId) => {
        try {
            setEmployeesLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEmployees(data);
            }
        } catch (error) {
            // console.error('Error fetching employees for company:', error);
            setEmployees([]);
        } finally {
            setEmployeesLoading(false);
        }
    };

    const fetchEmployeesForBulkAssignment = async (companyId) => {
        try {
            setBulkAssignmentLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setBulkEmployeesData(data);
            }
        } catch (error) {
            // console.error('Error fetching employees for bulk assignment:', error);
            setBulkEmployeesData([]);
        } finally {
            setBulkAssignmentLoading(false);
        }
    };

    const fetchDesignationEmployees = async (designationId) => {
        try {
            setLoadingDesignationEmployees(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/${designationId}/get-employees-designation/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const assignedIds = data.employees.map(emp => emp.employee_id);
                setAlreadyAssignedEmployees(assignedIds);
                setDesignationEmployees(data.employees);
                setSelectedEmployees(prev => [...new Set([...prev, ...assignedIds])]);
            }
        } catch (error) {
            // console.error('Error fetching designation employees:', error);
            setAlreadyAssignedEmployees([]);
            setDesignationEmployees([]);
        } finally {
            setLoadingDesignationEmployees(false);
        }
    };

    const assignEmployeesToDesignation = async (employeeIds, designationId) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/bulk-assign-employees/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                employee_ids: employeeIds,
                designation_id: designationId
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to assign employees');
        }

        return response.json();
    };

    const resetAssignmentForm = () => {
        setSelectedEmployees([]);
        setEmployeeSearchTerm('');
        setEmployeeStatusFilter('Active');
        setEmployees([]);
        setEmployeesLoading(false);
        setAlreadyAssignedEmployees([]);
        setLoadingDesignationEmployees(false);
        setDesignationEmployees([]);
    };

    const resetBulkAssignmentForm = () => {
        setBulkSelectedEmployees([]);
        setBulkEmployeeAssignments({});
        setBulkEmployeesData([]);
        setBulkSearchTerm('');
        setBulkStatusFilter('Active');
        setSelectedCompanyForBulk('');
    };

    const handleEmployeeSelection = (employeeId) => {
        if (alreadyAssignedEmployees.includes(employeeId)) {
            return; // Don't allow deselection of already assigned employees
        }

        setSelectedEmployees(prev => {
            if (prev.includes(employeeId)) {
                return prev.filter(id => id !== employeeId);
            } else {
                return [...prev, employeeId];
            }
        });
    };

    const handleSelectAllEmployees = (filteredEmployeeList) => {
        const allIds = filteredEmployeeList.map(emp => emp.employee_id);
        const selectableIds = allIds.filter(id => !alreadyAssignedEmployees.includes(id));
        const alreadyAssignedInList = allIds.filter(id => alreadyAssignedEmployees.includes(id));

        const allSelectableSelected = selectableIds.every(id => selectedEmployees.includes(id));

        if (allSelectableSelected) {
            setSelectedEmployees(prev => [
                ...prev.filter(id => !selectableIds.includes(id)),
                ...alreadyAssignedInList
            ]);
        } else {
            setSelectedEmployees(prev => [
                ...new Set([...prev, ...selectableIds, ...alreadyAssignedInList])
            ]);
        }
    };

    const handleAssignClick = async (designation) => {
        if (!uiPermissions.canAssign) {
            showAlert('You do not have permission to assign employees to designations', 'warning');
            return;
        }

        resetAssignmentForm();
        setSelectedDesignationForAssign(designation);

        try {
            setLoadingDesignationEmployees(true);

            // First fetch designation employees to get current assignments
            await fetchDesignationEmployees(designation.id);

            // Then fetch all company employees
            if (designation.company) {
                await fetchEmployeesForCompany(designation.company);
            }

        } catch (error) {
            showAlert('Error loading employee data', 'danger');
        } finally {
            setLoadingDesignationEmployees(false);
            setShowAssignModal(true);
        }
    };

    const handleBulkAssignClick = () => {
        if (!uiPermissions.canAssign) {
            showAlert('You do not have permission to bulk assign employees', 'warning');
            return;
        }

        resetBulkAssignmentForm();
        setShowBulkAssignModal(true);
    };

    const handleBulkEmployeeSelection = (employeeId) => {
        setBulkSelectedEmployees(prev => {
            if (prev.includes(employeeId)) {
                // Remove employee and their assignment
                const newAssignments = { ...bulkEmployeeAssignments };
                delete newAssignments[employeeId];
                setBulkEmployeeAssignments(newAssignments);
                return prev.filter(id => id !== employeeId);
            } else {
                return [...prev, employeeId];
            }
        });
    };

    const handleBulkDesignationAssignment = (employeeId, designationId) => {
        setBulkEmployeeAssignments(prev => ({
            ...prev,
            [employeeId]: designationId
        }));
    };

    const handleBulkAssignSubmit = async () => {
        const assignments = bulkSelectedEmployees
            .filter(empId => bulkEmployeeAssignments[empId])
            .map(empId => ({
                employee_id: empId,
                designation_id: bulkEmployeeAssignments[empId]
            }));

        if (assignments.length === 0) {
            showAlert('Please assign designations to selected employees', 'warning');
            return;
        }

        setBulkAssignmentLoading(true);
        try {
            // Process assignments by designation
            const assignmentsByDesignation = assignments.reduce((acc, assignment) => {
                if (!acc[assignment.designation_id]) {
                    acc[assignment.designation_id] = [];
                }
                acc[assignment.designation_id].push(assignment.employee_id);
                return acc;
            }, {});

            const promises = Object.entries(assignmentsByDesignation).map(([designationId, employeeIds]) =>
                assignEmployeesToDesignation(employeeIds, parseInt(designationId))
            );

            await Promise.all(promises);

            setShowBulkAssignModal(false);
            resetBulkAssignmentForm();

            showAlert(`Successfully assigned ${assignments.length} employees to their respective designations!`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setBulkAssignmentLoading(false);
        }
    };

    const handleAssignSubmit = async () => {
        const newEmployeesToAssign = selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id));

        if (newEmployeesToAssign.length === 0) {
            showAlert('Please select at least one new employee to assign', 'warning');
            return;
        }

        setAssignmentLoading(true);
        try {
            const result = await assignEmployeesToDesignation(
                newEmployeesToAssign,
                selectedDesignationForAssign.id
            );

            setShowAssignModal(false);
            resetAssignmentForm();

            if (result.updated_employees) {
                showAlert(`Successfully assigned ${result.updated_employees.length} employees to ${selectedDesignationForAssign.title}`, 'success');
            } else {
                showAlert('Employees assigned successfully!', 'success');
            }
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setAssignmentLoading(false);
        }
    };

    const removeEmployeeFromDesignation = async (employeeId, designationId) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/remove-employee-designation/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                employee_id: employeeId,
                designation_id: designationId
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to remove employee from designation');
        }

        return response.json();
    };

    // Add this handler function
    const handleRemoveEmployeeFromDesignation = async () => {
        if (!employeeToRemove) return;

        setLoadingDesignationEmployees(true);
        try {
            await removeEmployeeFromDesignation(employeeToRemove.employee_id, employeeToRemove.designation_id);

            // Update designationEmployees state immediately
            setDesignationEmployees(prev => prev.filter(emp => emp.employee_id !== employeeToRemove.employee_id));

            // Update alreadyAssignedEmployees state
            setAlreadyAssignedEmployees(prev => prev.filter(id => id !== employeeToRemove.employee_id));

            // Update selectedEmployees state
            setSelectedEmployees(prev => prev.filter(id => id !== employeeToRemove.employee_id));

            // Refresh the designation employees data
            await fetchDesignationEmployees(employeeToRemove.designation_id);

            showAlert('Employee designation removed successfully!', 'success');

            // Close remove modal and return to previous modal
            setShowRemoveEmployeeModal(false);
            setEmployeeToRemove(null);

            // Return to previous modal
            if (previousModal === 'view') {
                setShowViewModal(true);
            } else if (previousModal === 'assign') {
                setShowAssignModal(true);
            }
            setPreviousModal(null);

        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setLoadingDesignationEmployees(false);
        }
    };

    const openRemoveEmployeeModal = (employee, designationId, fromModal = 'view') => {
        setEmployeeToRemove({
            employee_id: employee.employee_id,
            employee_name: employee.full_name,
            designation_id: designationId,
            designation_title: selectedDesignationForAssign?.title || selectedDesignation?.title
        });
        setPreviousModal(fromModal);

        // Close current modal
        if (fromModal === 'view') {
            setShowViewModal(false);
        } else if (fromModal === 'assign') {
            setShowAssignModal(false);
        }

        setShowRemoveEmployeeModal(true);
    };

    // Add this function to cancel removal
    const cancelRemoveEmployee = () => {
        setShowRemoveEmployeeModal(false);
        setEmployeeToRemove(null);

        // Return to previous modal
        if (previousModal === 'view') {
            setShowViewModal(true);
        } else if (previousModal === 'assign') {
            setShowAssignModal(true);
        }
        setPreviousModal(null);
    };

    const filteredEmployeesForAssignment = useMemo(() => {
        if (!selectedDesignationForAssign || employees.length === 0) {
            return [];
        }

        return employees.filter(employee => {
            const fullName = (employee.employee_full_name || '').toString().toLowerCase();
            const employeeId = (employee.employee_id || '').toString().toLowerCase();
            const searchTerm = employeeSearchTerm.toLowerCase().trim();

            const matchesSearch = searchTerm === '' ||
                fullName.includes(searchTerm) ||
                employeeId.includes(searchTerm);

            const employeeStatus = employee.employee_status || 'Active';
            const matchesStatus = employeeStatusFilter === 'All' || employeeStatus === employeeStatusFilter;

            const employeeCompany = employee.employee_company;
            const designationCompany = selectedDesignationForAssign.company;
            const matchesCompany = employeeCompany === designationCompany;

            // IMPORTANT: Exclude employees who already have this designation
            const alreadyHasDesignation = designationEmployees.some(desigEmp =>
                desigEmp.employee_id === employee.employee_id
            );

            return matchesSearch && matchesStatus && matchesCompany && !alreadyHasDesignation;
        });
    }, [employees, employeeSearchTerm, employeeStatusFilter, selectedDesignationForAssign, designationEmployees]);

    const filteredDesignationEmployees = useMemo(() => {
        if (!selectedDesignationForAssign || designationEmployees.length === 0) {
            return [];
        }

        return designationEmployees.filter(employee => {
            const fullName = (employee.employee_full_name || '').toString().toLowerCase();
            const employeeId = (employee.employee_id || '').toString().toLowerCase();
            const searchTerm = employeeSearchTerm.toLowerCase().trim();

            const matchesSearch = searchTerm === '' ||
                fullName.includes(searchTerm) ||
                employeeId.includes(searchTerm);

            const employeeStatus = employee.employee_status || 'Active';
            const matchesStatus = employeeStatusFilter === 'All' || employeeStatus === employeeStatusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [designationEmployees, employeeSearchTerm, employeeStatusFilter, selectedDesignationForAssign]);

    const filteredBulkEmployees = useMemo(() => {
        if (!bulkEmployeesData.length) return [];

        return bulkEmployeesData.filter(employee => {
            const fullName = (employee.employee_full_name || '').toString().toLowerCase();
            const employeeId = (employee.employee_id || '').toString().toLowerCase();
            const searchTerm = bulkSearchTerm.toLowerCase().trim();

            const matchesSearch = searchTerm === '' ||
                fullName.includes(searchTerm) ||
                employeeId.includes(searchTerm);

            const employeeStatus = employee.employee_status || 'Active';
            const matchesStatus = bulkStatusFilter === 'All' || employeeStatus === bulkStatusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [bulkEmployeesData, bulkSearchTerm, bulkStatusFilter]);

    // Get designation level based on flags
    const getDesignationLevel = (designation) => {
        if (designation.is_executive) return 'Executive';
        if (designation.is_management) return 'Management';
        return 'Staff';
    };

    // Get level badge class
    const getLevelBadgeClass = (designation) => {
        if (designation.is_executive) return 'bg-danger text-white';
        if (designation.is_management) return 'bg-warning text-dark';
        return 'bg-info text-white';
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(designations.map(des => des.company_name).filter(Boolean))];

        // Filter locations based on selected company
        let availableLocations = [];
        if (companyFilter) {
            // Get locations for selected company only
            const selectedCompany = companies.find(c => c.name === companyFilter);
            if (selectedCompany) {
                availableLocations = locations.filter(loc => loc.company === selectedCompany.id);
            }
        } else {
            // Show all locations if no company selected - but only locations that have departments with designations
            const locationsWithDesignations = new Set();
            designations.forEach(des => {
                if (des.department) {
                    const dept = departments.find(d => d.id === des.department);
                    if (dept && dept.location) {
                        locationsWithDesignations.add(dept.location);
                    }
                }
            });
            availableLocations = locations.filter(loc => locationsWithDesignations.has(loc.id));
        }
        const locationNames = [...new Set(availableLocations.map(loc => loc.name).filter(Boolean))];

        // Filter departments based on selected company and location
        let availableDepartments = [];
        if (companyFilter) {
            const selectedCompany = companies.find(c => c.name === companyFilter);
            if (selectedCompany) {
                let filteredDepts = departments.filter(dept => dept.company === selectedCompany.id);

                // Further filter by location if location is selected
                if (locationFilter) {
                    const selectedLocation = locations.find(loc => loc.name === locationFilter);
                    if (selectedLocation) {
                        filteredDepts = filteredDepts.filter(dept => dept.location === selectedLocation.id);
                    }
                }

                // Only show departments that actually have designations
                const departmentsWithDesignations = new Set(
                    designations
                        .filter(des => des.department && des.company === selectedCompany.id)
                        .map(des => des.department)
                );
                availableDepartments = filteredDepts.filter(dept => departmentsWithDesignations.has(dept.id));
            }
        } else {
            // Show all departments if no company selected - but only departments that have designations
            const departmentsWithDesignations = new Set(
                designations.filter(des => des.department).map(des => des.department)
            );
            availableDepartments = departments.filter(dept => departmentsWithDesignations.has(dept.id));
        }
        const departmentNames = [...new Set(availableDepartments.map(dept => dept.name).filter(Boolean))];

        const levels = ['Executive', 'Management', 'Staff'];
        return { companyNames, locationNames, departmentNames, levels };
    }, [designations, departments, locations, companies, companyFilter, locationFilter]);

    // Filter and search
    const filteredDesignations = useMemo(() => {
        return designations.filter(designation => {
            const matchesSearch = searchTerm === '' ||
                designation.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                designation.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                designation.department_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                designation.description?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || designation.company_name === companyFilter;

            // Fix location filtering - use ID-based comparison instead of name comparison
            let matchesLocation = locationFilter === '';
            if (locationFilter !== '' && designation.department) {
                const dept = departments.find(d => d.id === designation.department);
                if (dept) {
                    const location = locations.find(loc => loc.id === dept.location);
                    matchesLocation = location && location.name === locationFilter;
                }
            } else if (locationFilter !== '' && !designation.department) {
                // If no department is assigned, check if it's a company-wide position
                // and if the location filter allows company-wide positions
                matchesLocation = false;
            }

            // Fix department filtering - use ID-based comparison
            let matchesDepartment = departmentFilter === '';
            if (departmentFilter !== '' && designation.department) {
                const dept = departments.find(d => d.id === designation.department);
                matchesDepartment = dept && dept.name === departmentFilter;
            } else if (departmentFilter !== '' && !designation.department) {
                // If no department assigned and department filter is active, exclude this designation
                matchesDepartment = false;
            }

            const level = getDesignationLevel(designation);
            const matchesLevel = levelFilter === '' || level === levelFilter;

            return matchesSearch && matchesCompany && matchesLocation && matchesDepartment && matchesLevel;
        });
    }, [designations, searchTerm, companyFilter, locationFilter, departmentFilter, levelFilter, departments, locations]);

    // Pagination
    const totalPages = Math.ceil(filteredDesignations.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentDesignations = filteredDesignations.slice(startIndex, endIndex);

    const handleCompanyFilterChange = (companyName) => {
        setCompanyFilter(companyName);
        // Clear dependent filters when company changes
        setLocationFilter('');
        setDepartmentFilter('');
        setCurrentPage(1);
    };

    const handleLocationFilterChange = (locationName) => {
        setLocationFilter(locationName);
        // Clear dependent filters when location changes
        setDepartmentFilter('');
        setCurrentPage(1);
    };

    const handleDepartmentFilterChange = (departmentName) => {
        setDepartmentFilter(departmentName);
        setCurrentPage(1);
    };

    const getFilteredLocationsForCompany = (companyId) => {
        if (!companyId) return [];
        return locations.filter(location => location.company === parseInt(companyId));
    };

    const getFilteredDepartmentsForCompanyAndLocation = (companyId, locationId) => {
        if (!companyId) return [];
        let filtered = departments.filter(dept => dept.company === parseInt(companyId));
        if (locationId) {
            filtered = filtered.filter(dept => dept.location === parseInt(locationId));
        }
        return filtered;
    };


    const handleBulkAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create designations', 'warning');
            return;
        }
        resetBulkForm();
        setShowBulkAddModal(true);
    };

    const resetBulkForm = () => {
        setBulkDesignations([{
            title: '',
            description: '',
            designation_weight: 0,
            is_management: false,
            is_executive: false,
            department: '' // Add this
        }]);
        setCommonData({
            company: '',
            // Remove department from here
        });
        setSelectedLocationForForm('');
        setBulkErrors({});
        setBulkInputMethod('individual');

        // Reset Excel data
        setExcelData([]);
        setExcelPreview([]);
        setParseErrors([]);
        setUploadLoading(false);

        // Reset file input
        const fileInput = document.getElementById('excel-file-input');
        if (fileInput) fileInput.value = '';
    };

    const handleCommonDataChange = (e) => {
        const { name, value } = e.target;
        setCommonData(prev => ({
            ...prev,
            [name]: value
        }));

        // Clear errors for this field
        if (bulkErrors[name]) {
            setBulkErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }

        // Reset individual designation forms when company changes
        if (name === 'company') {
            setCommonData(prev => ({
                ...prev,
                department: ''
            }));

            if (bulkInputMethod === 'individual') {
                setBulkDesignations([{
                    title: '',
                    description: '',
                    designation_weight: 0,
                    is_management: false,
                    is_executive: false
                }]);
                setBulkErrors({});
            }

            // Clear Excel data if company changes
            if (bulkInputMethod === 'excel') {
                setExcelData([]);
                setExcelPreview([]);
                setParseErrors([]);
            }
        }
    };

    const handleDesignationChange = (index, field, value) => {
        setBulkDesignations(prev => {
            const updated = [...prev];
            if (field === 'designation_weight') {
                updated[index] = { ...updated[index], [field]: parseInt(value) || 0 };
            } else if (field === 'is_management' || field === 'is_executive') {
                updated[index] = { ...updated[index], [field]: value };
            } else {
                updated[index] = { ...updated[index], [field]: value };
            }
            return updated;
        });

        // Clear error for this field
        setBulkErrors(prev => ({
            ...prev,
            [`${index}_${field}`]: ''
        }));
    };

    const addDesignationRow = () => {
        setBulkDesignations(prev => [...prev, {
            title: '',
            description: '',
            designation_weight: 0,
            is_management: false,
            is_executive: false,
            department: '' // Add this
        }]);
    };

    const removeDesignationRow = (index) => {
        if (bulkDesignations.length > 1) {
            setBulkDesignations(prev => prev.filter((_, i) => i !== index));
        }
    };

    const validateBulkForm = () => {
        const errors = {};

        // Validate common data
        if (!commonData.company) {
            errors.company = 'Company is required';
        }

        if (!selectedLocationForForm) {
            errors.location = 'Location is required';
        }

        // Validate designations
        bulkDesignations.forEach((designation, index) => {
            if (!designation.title.trim()) {
                errors[`${index}_title`] = 'Designation title is required';
            }

            if (!designation.department) {
                errors[`${index}_department`] = 'Department is required';
            }

            // Check for duplicate names in the same batch
            const duplicateIndex = bulkDesignations.findIndex((d, i) =>
                i !== index && d.title.trim().toLowerCase() === designation.title.trim().toLowerCase()
            );
            if (duplicateIndex !== -1) {
                errors[`${index}_title`] = `Duplicate designation title with row ${duplicateIndex + 1}`;
            }

            if (designation.designation_weight < 0) {
                errors[`${index}_designation_weight`] = 'Weight cannot be negative';
            }
        });

        setBulkErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleExcelUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        // Check if company is selected
        if (!commonData.company) {
            showAlert('Please select a company first before uploading Excel file', 'warning');
            event.target.value = '';
            return;
        }

        setUploadLoading(true);
        setParseErrors([]);
        setExcelData([]);
        setExcelPreview([]);

        try {
            // Read the file as array buffer
            const arrayBuffer = await file.arrayBuffer();

            // Parse Excel file
            const workbook = XLSX.read(arrayBuffer, {
                cellStyles: true,
                cellFormulas: true,
                cellDates: true,
                cellNF: true,
                sheetStubs: true
            });

            // Get first sheet
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];

            // Convert to JSON
            const jsonData = XLSX.utils.sheet_to_json(worksheet, {
                header: 1,
                defval: '',
                blankrows: false
            });

            if (jsonData.length < 2) {
                setParseErrors(['Excel file must contain at least a header row and one data row']);
                return;
            }

            // Get headers and validate
            const headers = jsonData[0];
            const requiredHeaders = ['Designation Title'];
            const optionalHeaders = ['Department', 'Description', 'Designation Weight', 'Is Management', 'Is Executive'];

            const missingRequired = requiredHeaders.filter(header =>
                !headers.some(h => h && h.toString().trim().toLowerCase() === header.toLowerCase())
            );

            if (missingRequired.length > 0) {
                setParseErrors([`Missing required headers: ${missingRequired.join(', ')}`]);
                return;
            }

            // Convert to object format
            const dataRows = jsonData.slice(1).map((row, index) => {
                const obj = {};
                headers.forEach((header, i) => {
                    if (header) {
                        obj[header.toString().trim()] = row[i] ? row[i].toString().trim() : '';
                    }
                });
                obj._rowNumber = index + 2;
                return obj;
            }).filter(row => row['Designation Title']);

            // Validate and process data
            const validatedData = await validateExcelDesignationData(dataRows);

            setExcelData(validatedData.valid);
            setParseErrors(validatedData.errors);
            setExcelPreview(validatedData.valid.slice(0, 10));

        } catch (error) {
            setParseErrors([`File processing error: ${error.message}`]);
        } finally {
            setUploadLoading(false);
        }
    };

    const validateExcelDesignationData = async (data) => {
        const validatedData = {
            valid: [],
            errors: []
        };

        if (!data || data.length === 0) {
            validatedData.errors.push('Excel file is empty or contains no data rows');
            return validatedData;
        }

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const rowNumber = row._rowNumber || i + 2;

            try {
                const designationTitle = row['Designation Title']?.toString().trim();
                const departmentCode = row['Department']?.toString().trim();
                const description = row['Description']?.toString().trim() || '';
                const designationWeight = parseInt(row['Designation Weight']) || 0;
                const isManagement = row['Is Management']?.toString().toLowerCase() === 'true';
                const isExecutive = row['Is Executive']?.toString().toLowerCase() === 'true';

                if (!designationTitle) {
                    validatedData.errors.push(`Row ${rowNumber}: Designation title is required`);
                    continue;
                }

                if (!departmentCode) {
                    validatedData.errors.push(`Row ${rowNumber}: Department is required`);
                    continue;
                }

                // Find department by department_code in the selected location
                const department = departments.find(d =>
                    d.department_code === departmentCode &&
                    d.company == commonData.company &&
                    d.location == selectedLocationForForm
                );

                if (!department) {
                    validatedData.errors.push(`Row ${rowNumber}: Department with code '${departmentCode}' not found in selected company and location`);
                    continue;
                }

                const validatedRow = {
                    company: parseInt(commonData.company),
                    department: department.id,
                    title: designationTitle,
                    description: description,
                    designation_weight: designationWeight,
                    is_management: isManagement,
                    is_executive: isExecutive
                };

                validatedData.valid.push(validatedRow);

            } catch (error) {
                validatedData.errors.push(`Row ${rowNumber}: ${error.message}`);
            }
        }

        return validatedData;
    };

    const bulkCreateDesignation = async (designationData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/bulk-create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                designations: designationData
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create designations');
        }

        return response.json();
    };

    const handleBulkSubmit = async () => {
        let designationsToCreate = [];

        if (!commonData.company || !selectedLocationForForm) {
            showAlert('Please select Company and Location before creating designations.', 'warning');
            return;
        }

        if (bulkInputMethod === 'excel') {
            if (excelData.length === 0) {
                showAlert('No valid Excel data to upload', 'warning');
                return;
            }
            if (parseErrors.length > 0) {
                const proceed = confirm(`There are ${parseErrors.length} errors in the Excel data. Do you want to proceed with only the valid rows?`);
                if (!proceed) return;
            }
            designationsToCreate = excelData;
        } else if (bulkInputMethod === 'individual') {
            if (!validateBulkForm()) return;

            designationsToCreate = bulkDesignations.map(designation => ({
                company: parseInt(commonData.company),
                department: parseInt(designation.department),
                title: designation.title.trim(),
                description: designation.description.trim(),
                designation_weight: designation.designation_weight,
                is_management: designation.is_management,
                is_executive: designation.is_executive
            }));
        }

        setBulkSubmitLoading(true);
        try {
            const result = await bulkCreateDesignation(designationsToCreate);

            setShowBulkAddModal(false);
            resetBulkForm();
            await fetchDesignations();

            if (result.validation_errors && result.validation_errors.length > 0) {
                showAlert(`Partially successful: ${result.summary?.successfully_created || 0} designations created. ${result.validation_errors.length} had errors.`, 'warning');
            } else {
                showAlert(`Successfully created ${designationsToCreate.length} designations!`, 'success');
            }
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setBulkSubmitLoading(false);
        }
    };

    const exportExcelTemplate = () => {
        const templateData = [
            ['Designation Title', 'Department', 'Description', 'Designation Weight', 'Is Management', 'Is Executive'],
            ['Senior Manager', 'IT001', 'Leads team operations', '50', 'true', 'false'],
            ['Team Lead', 'HR002', 'Manages team activities', '40', 'true', 'false'],
            ['Senior Developer', 'IT001', 'Senior level developer', '30', 'false', 'false'],
            ['Developer', 'IT001', 'Junior/Mid level developer', '20', 'false', 'false'],
            ['Executive Director', 'EXEC001', 'Executive level position', '80', 'true', 'true']
        ];

        const ws = XLSX.utils.aoa_to_sheet(templateData);

        // Set column widths
        ws['!cols'] = [
            { wch: 25 }, // Designation Title
            { wch: 15 }, // Department
            { wch: 40 }, // Description
            { wch: 18 }, // Designation Weight
            { wch: 15 }, // Is Management
            { wch: 15 }  // Is Executive
        ];

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Designation Template');

        XLSX.writeFile(wb, 'designation_bulk_upload_template.xlsx');
    };

    const isSubmitDisabled = () => {
        if (bulkSubmitLoading) return true;
        if (!commonData.company || !selectedLocationForForm) return true;

        switch (bulkInputMethod) {
            case 'excel':
                return excelData.length === 0;
            case 'individual':
                return bulkDesignations.length === 0 ||
                    bulkDesignations.some(designation => !designation.title.trim() || !designation.department);
            default:
                return true;
        }
    };

    const getSubmissionSummary = () => {
        switch (bulkInputMethod) {
            case 'excel':
                return {
                    count: excelData.length,
                    method: 'Excel upload',
                    hasErrors: parseErrors.length > 0
                };
            case 'individual':
                return {
                    count: bulkDesignations.filter(designation => designation.title.trim()).length,
                    method: 'Individual forms',
                    hasErrors: Object.keys(bulkErrors).length > 0
                };
            default:
                return { count: 0, method: 'Unknown', hasErrors: true };
        }
    };

    const ErrorDisplay = ({ errors, title }) => {
        if (!errors || errors.length === 0) return null;

        return (
            <Alert variant="danger" className="mb-3">
                <Alert.Heading className="h6">
                    <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                    {title} ({errors.length})
                </Alert.Heading>
                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                    {errors.map((error, index) => (
                        <div key={index} className="d-flex align-items-start gap-2 mb-1">
                            <IconifyIcon icon="solar:close-circle-broken" className="text-danger mt-1 flex-shrink-0" />
                            <small>{error}</small>
                        </div>
                    ))}
                </div>
            </Alert>
        );
    };

    const SuccessPreview = ({ data, title }) => {
        if (!data || data.length === 0) return null;

        return (
            <Alert variant="success" className="mb-3">
                <Alert.Heading className="h6">
                    <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                    {title} ({data.length} valid designations)
                </Alert.Heading>
                <div className="mt-2">
                    <small className="text-muted">
                        Ready to create: {data.slice(0, 3).map(d => d.title).join(', ')}
                        {data.length > 3 && ` and ${data.length - 3} more...`}
                    </small>
                </div>
            </Alert>
        );
    };

    // Add a helper function to get company-location text for display
    const getCompanyLocationText = (designation) => {
        const company = designation.company_name || 'Unknown Company';
        let location = 'Company-wide';

        if (designation.department) {
            const dept = departments.find(d => d.id === designation.department);
            if (dept && dept.location) {
                const loc = locations.find(l => l.id === dept.location);
                location = loc ? loc.name : 'Unknown Location';
            }
        }

        return `${company} - ${location}`;
    };

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, locationFilter, departmentFilter, levelFilter, itemsPerPage]); // Add locationFilter


    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setLocationFilter('');
        setDepartmentFilter('');
        setLevelFilter('');
        setCurrentPage(1);
    };

    // PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Designation Management" />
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
                <PageTitle subName="Company Management" title="Designation Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading designations...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="designation" requiredAction="view">
            <>
                <PageTitle subName="Company Management" title="Designation Management" />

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

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">Designation List</CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canAssign && (
                                            <Button variant="success" size="sm" onClick={handleBulkAssignClick}>
                                                <IconifyIcon icon="solar:users-group-rounded-broken" className="me-1" />
                                                Bulk Assign
                                            </Button>
                                        )}
                                        {uiPermissions.canCreate && (
                                            <>
                                                <Button variant="info" size="sm" onClick={handleBulkAddClick}>
                                                    <IconifyIcon icon="solar:add-square-broken" className="me-1" />
                                                    Bulk Add Designation
                                                </Button>
                                                <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Add Designation
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={2}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search designations..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => handleCompanyFilterChange(e.target.value)}
                                        >
                                            <option value="">All Companies</option>
                                            {filterOptions.companyNames.map(company => (
                                                <option key={company} value={company}>{company}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={locationFilter}
                                            onChange={(e) => handleLocationFilterChange(e.target.value)}
                                            disabled={!companyFilter}
                                        >
                                            <option value="">
                                                {companyFilter ? 'All Locations' : 'Select Company First'}
                                            </option>
                                            {filterOptions.locationNames.map(location => (
                                                <option key={location} value={location}>{location}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={departmentFilter}
                                            onChange={(e) => handleDepartmentFilterChange(e.target.value)}
                                            disabled={!companyFilter}
                                        >
                                            <option value="">
                                                {companyFilter ? 'All Departments' : 'Select Company First'}
                                            </option>
                                            {filterOptions.departmentNames.map(department => (
                                                <option key={department} value={department}>{department}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={levelFilter}
                                            onChange={(e) => setLevelFilter(e.target.value)}
                                        >
                                            <option value="">All Levels</option>
                                            {filterOptions.levels.map(level => (
                                                <option key={level} value={level}>{level}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !locationFilter && !departmentFilter && !levelFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Sort and Pagination Controls */}
                                <div className="d-flex justify-content-end align-items-center mt-3">
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="text-muted small">Show:</span>
                                        <Form.Select
                                            size="sm"
                                            style={{ width: 'auto' }}
                                            value={itemsPerPage}
                                            onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
                                        >
                                            <option value={5}>5</option>
                                            <option value={10}>10</option>
                                            <option value={20}>20</option>
                                            <option value={50}>50</option>
                                            <option value={100}>100</option>
                                        </Form.Select>
                                        <span className="text-muted small">per page</span>
                                    </div>
                                </div>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || locationFilter || departmentFilter || levelFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredDesignations.length} of {designations.length} designations
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                            {locationFilter && <span className="ms-1">• Location: {locationFilter}</span>}
                                            {departmentFilter && <span className="ms-1">• Department: {departmentFilter}</span>}
                                            {levelFilter && <span className="ms-1">• Level: {levelFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentDesignations.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:user-id-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Designations Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredDesignations.length === 0 && designations.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first designation"
                                            }
                                        </p>
                                        {filteredDesignations.length === 0 && designations.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Designation
                                                    </Button>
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
                                                    <th>Designation Title</th>
                                                    <th>Company</th>
                                                    <th>Location</th>  {/* Add this column */}
                                                    <th>Department</th>
                                                    <th>Level</th>
                                                    <th>Weight</th>
                                                    <th>Description</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentDesignations.map((designation, idx) => {
                                                    const dept = departments.find(d => d.id === designation.department);
                                                    const locationName = dept?.location_name || 'Company-wide';

                                                    return (
                                                        <tr key={designation.id}>
                                                            <td>{startIndex + idx + 1}</td>
                                                            <td>
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                        <IconifyIcon icon="solar:user-id-broken" className="text-primary fs-18" />
                                                                    </div>
                                                                    <div>
                                                                        <span
                                                                            className={`text-dark fw-medium fs-15 ${uiPermissions.canAssign ? 'cursor-pointer text-decoration-underline' : ''}`}
                                                                            onClick={() => uiPermissions.canAssign ? handleAssignClick(designation) : null}
                                                                            style={{ cursor: uiPermissions.canAssign ? 'pointer' : 'default' }}
                                                                            title={uiPermissions.canAssign ? "Click to assign employees" : ""}
                                                                        >
                                                                            {designation.title}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <span className="text-muted">
                                                                    {designation.company_name || 'N/A'}
                                                                </span>
                                                            </td>
                                                            <td>  {/* Add this location cell */}
                                                                <span className="text-muted">
                                                                    {locationName}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <span className="text-muted">
                                                                    {designation.department_name || 'Not assigned'}
                                                                </span>
                                                            </td>
                                                            {/* Rest of the cells remain the same */}
                                                            <td>
                                                                <span className={`badge ${getLevelBadgeClass(designation)} fs-12 px-2 py-1`}>
                                                                    {getDesignationLevel(designation)}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <Badge bg="secondary" className="fs-12">
                                                                    {designation.designation_weight}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <span className="text-muted">
                                                                    {designation.description ?
                                                                        (designation.description.length > 40 ?
                                                                            designation.description.substring(0, 40) + '...' :
                                                                            designation.description
                                                                        ) :
                                                                        'No description'
                                                                    }
                                                                </span>
                                                            </td>
                                                            <td>
                                                                {/* Actions remain the same */}
                                                                <div className="d-flex gap-1">
                                                                    <Button
                                                                        variant="light"
                                                                        size="sm"
                                                                        title="View Designation"
                                                                        onClick={() => handleViewClick(designation)}
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                    {uiPermissions.canAssign && (
                                                                        <Button
                                                                            variant="soft-success"
                                                                            size="sm"
                                                                            title="Assign Employees"
                                                                            onClick={() => handleAssignClick(designation)}
                                                                        >
                                                                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="align-middle fs-16" />
                                                                        </Button>
                                                                    )}
                                                                    {uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="soft-primary"
                                                                            size="sm"
                                                                            title="Edit Designation"
                                                                            onClick={() => handleEditClick(designation)}
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                        </Button>
                                                                    )}
                                                                    {uiPermissions.canDelete && (
                                                                        <Button
                                                                            variant="soft-danger"
                                                                            size="sm"
                                                                            title="Delete Designation"
                                                                            onClick={() => handleDeleteClick(designation)}
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="text-muted">
                                                Showing {startIndex + 1} to {Math.min(endIndex, filteredDesignations.length)} of {filteredDesignations.length} designation{filteredDesignations.length !== 1 && 's'}
                                                {filteredDesignations.length !== designations.length && (
                                                    <span className="text-info ms-1">
                                                        (filtered from {designations.length} total)
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="d-flex align-items-center gap-3">
                                            {/* Items per page selector */}
                                            <div className="d-flex align-items-center gap-2">
                                                <span className="text-muted small">Rows per page:</span>
                                                <Form.Select
                                                    size="sm"
                                                    style={{ width: '70px' }}
                                                    value={itemsPerPage}
                                                    onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
                                                >
                                                    <option value={5}>5</option>
                                                    <option value={10}>10</option>
                                                    <option value={20}>20</option>
                                                    <option value={50}>50</option>
                                                    <option value={100}>100</option>
                                                </Form.Select>
                                            </div>

                                            {/* Pagination navigation */}
                                            {totalPages > 1 && (
                                                <nav aria-label="Page navigation">
                                                    <ul className="pagination justify-content-end mb-0">
                                                        <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                            <Button
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(currentPage - 1)}
                                                                disabled={currentPage === 1}
                                                            >
                                                                Previous
                                                            </Button>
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
                                                                    <Button
                                                                        className="page-link"
                                                                        variant="link"
                                                                        onClick={() => setCurrentPage(pageNum)}
                                                                    >
                                                                        {pageNum}
                                                                    </Button>
                                                                </li>
                                                            );
                                                        })}

                                                        <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                            <Button
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(currentPage + 1)}
                                                                disabled={currentPage === totalPages}
                                                            >
                                                                Next
                                                            </Button>
                                                        </li>
                                                    </ul>
                                                </nav>
                                            )}
                                        </div>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* Add Designation Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add New Designation
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Form>
                            <Row>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.company}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="location"
                                            value={formData.location}
                                            onChange={handleInputChange}
                                            disabled={!formData.company}
                                            isInvalid={!!formErrors.location}
                                        >
                                            <option value="">
                                                {formData.company ? 'Select Location' : 'Select Company First'}
                                            </option>
                                            {getFilteredLocationsForCompany(formData.company).map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.location}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' : 'Required - Select location to filter departments'}
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Department <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="department"
                                            value={formData.department}
                                            onChange={handleInputChange}
                                            disabled={!formData.company || !formData.location}
                                            isInvalid={!!formErrors.department}
                                        >
                                            <option value="">
                                                {!formData.company ? 'Select Company First' :
                                                    !formData.location ? 'Select Location First' : 'Select Department'}
                                            </option>
                                            {getFilteredDepartmentsForCompanyAndLocation(formData.company, formData.location).map(department => (
                                                <option key={department.id} value={department.id}>
                                                    {department.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.department}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' :
                                                !formData.location ? 'Select a location first' : 'Required - Select department for this designation'}
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={8}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Designation Title <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="title"
                                            value={formData.title}
                                            onChange={handleInputChange}
                                            placeholder="Enter designation title"
                                            isInvalid={!!formErrors.title}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.title}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Designation Weight</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="designation_weight"
                                            value={formData.designation_weight}
                                            onChange={handleInputChange}
                                            placeholder="0"
                                            min="0"
                                            isInvalid={!!formErrors.designation_weight}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.designation_weight}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Higher number = Higher position
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter designation description (optional)"
                                />
                            </Form.Group>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_management"
                                            checked={formData.is_management}
                                            onChange={handleInputChange}
                                            label="Management Position"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block">
                                            Check if this is a management-level position
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_executive"
                                            checked={formData.is_executive}
                                            onChange={handleInputChange}
                                            label="Executive Position"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block">
                                            Check if this is an executive-level position
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAddModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAddSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Designation
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Designation Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Designation
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Same form as Add modal */}
                        <Form>
                            <Row>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.company}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="location"
                                            value={formData.location}
                                            onChange={handleInputChange}
                                            disabled={!formData.company}
                                            isInvalid={!!formErrors.location}
                                        >
                                            <option value="">
                                                {formData.company ? 'Select Location' : 'Select Company First'}
                                            </option>
                                            {getFilteredLocationsForCompany(formData.company).map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.location}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' : 'Required - Select location to filter departments'}
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Department <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="department"
                                            value={formData.department}
                                            onChange={handleInputChange}
                                            disabled={!formData.company || !formData.location}
                                            isInvalid={!!formErrors.department}
                                        >
                                            <option value="">
                                                {!formData.company ? 'Select Company First' :
                                                    !formData.location ? 'Select Location First' : 'Select Department'}
                                            </option>
                                            {getFilteredDepartmentsForCompanyAndLocation(formData.company, formData.location).map(department => (
                                                <option key={department.id} value={department.id}>
                                                    {department.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.department}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' :
                                                !formData.location ? 'Select a location first' : 'Required - Select department for this designation'}
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={8}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Designation Title <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="title"
                                            value={formData.title}
                                            onChange={handleInputChange}
                                            placeholder="Enter designation title"
                                            isInvalid={!!formErrors.title}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.title}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Designation Weight</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="designation_weight"
                                            value={formData.designation_weight}
                                            onChange={handleInputChange}
                                            placeholder="0"
                                            min="0"
                                            isInvalid={!!formErrors.designation_weight}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.designation_weight}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Higher number = Higher position
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter designation description (optional)"
                                />
                            </Form.Group>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_management"
                                            checked={formData.is_management}
                                            onChange={handleInputChange}
                                            label="Management Position"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block">
                                            Check if this is a management-level position
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_executive"
                                            checked={formData.is_executive}
                                            onChange={handleInputChange}
                                            label="Executive Position"
                                            className="mb-2"
                                        />
                                        <Form.Text className="text-muted d-block">
                                            Check if this is an executive-level position
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Designation
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Employee Assignment Modal */}
                <Modal show={showAssignModal} onHide={() => {
                    setShowAssignModal(false);
                    setSelectedDesignationForAssign(null);
                }} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                            Assign Employees to {selectedDesignationForAssign?.title}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Search and Filters */}
                        <Row className="mb-3">
                            <Col md={8}>
                                <InputGroup>
                                    <InputGroup.Text>
                                        <IconifyIcon icon="solar:magnifer-broken" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        type="text"
                                        placeholder="Search by employee name or ID..."
                                        value={employeeSearchTerm}
                                        onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                    />
                                </InputGroup>
                            </Col>
                            <Col md={4}>
                                <Form.Select
                                    value={employeeStatusFilter}
                                    onChange={(e) => setEmployeeStatusFilter(e.target.value)}
                                >
                                    <option value="Active">Active Employees</option>
                                    <option value="Inactive">Inactive Employees</option>
                                    <option value="All">All Employees</option>
                                </Form.Select>
                            </Col>
                        </Row>

                        {/* Assignment Summary */}
                        <div className="alert alert-info mb-3">
                            <div className="d-flex justify-content-between align-items-center">
                                <span>
                                    <strong>Selected:</strong> {selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id)).length} new employees
                                    {alreadyAssignedEmployees.length > 0 && (
                                        <span className="ms-2">
                                            | <strong>Already assigned:</strong> {alreadyAssignedEmployees.length} employees
                                        </span>
                                    )}
                                </span>
                                {filteredEmployeesForAssignment.length > 0 && (
                                    <Button
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={() => handleSelectAllEmployees(filteredEmployeesForAssignment)}
                                    >
                                        {filteredEmployeesForAssignment
                                            .filter(emp => !alreadyAssignedEmployees.includes(emp.employee_id))
                                            .every(emp => selectedEmployees.includes(emp.employee_id))
                                            ? 'Deselect All' : 'Select All Available'
                                        }
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Current Designation Employees */}
                        {designationEmployees.length > 0 && (
                            <>
                                <Alert variant="success" className="mb-3">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div>
                                            <h6 className="mb-1">
                                                <IconifyIcon icon="solar:users-group-check-broken" className="me-2" />
                                                Currently Assigned Employees ({designationEmployees.length})
                                            </h6>
                                            <small>These employees currently have the {selectedDesignationForAssign?.title} designation</small>
                                        </div>
                                        <Badge bg="success" className="fs-12">
                                            {designationEmployees.length} Assigned
                                        </Badge>
                                    </div>
                                </Alert>

                                <Card className="mb-4 border-success">
                                    <CardHeader className="bg-success bg-opacity-10">
                                        <h6 className="mb-0 text-success">
                                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                            Employees with {selectedDesignationForAssign?.title} Designation
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        {loadingDesignationEmployees ? (
                                            <div className="text-center py-3">
                                                <div className="spinner-border text-success" role="status">
                                                    <span className="visually-hidden">Loading...</span>
                                                </div>
                                                <p className="text-muted mt-2">Loading assigned employees...</p>
                                            </div>
                                        ) : (
                                            <div className="table-responsive">
                                                <table className="table table-sm mb-0">
                                                    <thead className="table-success">
                                                        <tr>
                                                            <th>Employee ID</th>
                                                            <th>Name</th>
                                                            <th>Department</th>
                                                            <th>Status</th>
                                                            <th>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {designationEmployees.map((emp, idx) => (
                                                            <tr key={idx}>
                                                                <td>
                                                                    <span className="font-monospace">{emp.employee_id}</span>
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex align-items-center gap-2">
                                                                        <div className="avatar-xs bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                            <IconifyIcon icon="solar:user-check-broken" className="text-success fs-12" />
                                                                        </div>
                                                                        {emp.full_name}
                                                                    </div>
                                                                </td>
                                                                <td>{emp.department || 'Not assigned'}</td>
                                                                <td>
                                                                    <Badge bg={emp.status === 'Active' ? 'success' : 'secondary'} className="fs-11">
                                                                        {emp.status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex gap-1">
                                                                        {uiPermissions.canAssign && (
                                                                            <Button
                                                                                variant="outline-danger"
                                                                                size="sm"
                                                                                title="Remove Designation"
                                                                                onClick={() => openRemoveEmployeeModal(emp, selectedDesignationForAssign.id, 'assign')}
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="fs-12" />
                                                                            </Button>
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
                                </Card>

                                <div className="border-bottom mb-4"></div>
                            </>
                        )}

                        {/* Available Employees Section Header */}
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="mb-0">
                                <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                                Available Employees for Assignment
                            </h6>
                            <small className="text-muted">
                                Select employees to assign the {selectedDesignationForAssign?.title} designation
                            </small>
                        </div>

                        {/* Available Employees Table */}
                        <h6 className="mb-3">Available Employees</h6>
                        {(employeesLoading || loadingDesignationEmployees) ? (
                            <div className="text-center py-4">
                                <div className="spinner-border text-primary" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                <p className="text-muted mt-2">Loading employees...</p>
                            </div>
                        ) : filteredEmployeesForAssignment.length === 0 ? (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-3" />
                                <h5 className="text-muted">No Employees Found</h5>
                                <p className="text-muted">
                                    {employeeSearchTerm || employeeStatusFilter !== 'Active'
                                        ? "Try adjusting your search or filter criteria"
                                        : `No employees available for this designation`
                                    }
                                </p>
                            </div>
                        ) : (
                            <div className="table-responsive">
                                <table className="table table-hover table-sm align-middle">
                                    <thead className="table-light">
                                        <tr>
                                            <th style={{ width: '40px' }}>
                                                <Form.Check
                                                    type="checkbox"
                                                    checked={
                                                        filteredEmployeesForAssignment
                                                            .filter(emp => !alreadyAssignedEmployees.includes(emp.employee_id))
                                                            .every(emp => selectedEmployees.includes(emp.employee_id)) &&
                                                        filteredEmployeesForAssignment
                                                            .filter(emp => !alreadyAssignedEmployees.includes(emp.employee_id)).length > 0
                                                    }
                                                    onChange={() => handleSelectAllEmployees(filteredEmployeesForAssignment)}
                                                />
                                            </th>
                                            <th>Employee ID</th>
                                            <th>Name</th>
                                            <th>Current Designation</th>
                                            <th>Department</th>
                                            <th>Status</th>
                                            <th>Assignment Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredEmployeesForAssignment.map((employee) => {
                                            const fullName = employee.employee_full_name || '';
                                            const employeeId = employee.employee_id || '';
                                            const status = employee.employee_status || 'Active';
                                            const currentDesignation = employee.employee_designation_name || '';
                                            const departmentName = employee.employee_department_name || '';

                                            const isAlreadyAssigned = alreadyAssignedEmployees.includes(employeeId);
                                            const isSelected = selectedEmployees.includes(employeeId);

                                            return (
                                                <tr
                                                    key={employeeId}
                                                    className={`${isSelected ? 'table-primary' : ''} ${isAlreadyAssigned ? 'table-success' : ''}`}
                                                    style={{ cursor: isAlreadyAssigned ? 'not-allowed' : 'pointer' }}
                                                    onClick={() => !isAlreadyAssigned && handleEmployeeSelection(employeeId)}
                                                >
                                                    <td>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => !isAlreadyAssigned && handleEmployeeSelection(employeeId)}
                                                            disabled={isAlreadyAssigned}
                                                        />
                                                    </td>
                                                    <td>
                                                        <span className="font-monospace">{employeeId}</span>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:user-broken" className="text-primary fs-14" />
                                                            </div>
                                                            <span>{fullName}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        {currentDesignation ? (
                                                            <Badge bg="info" className="fs-11">{currentDesignation}</Badge>
                                                        ) : (
                                                            <span className="text-muted">Not assigned</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        {departmentName ? (
                                                            <span className="text-muted">{departmentName}</span>
                                                        ) : (
                                                            <span className="text-muted">Not assigned</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <Badge
                                                            bg={status === 'Active' ? 'success' : 'secondary'}
                                                            className="fs-11"
                                                        >
                                                            {status}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        {isAlreadyAssigned ? (
                                                            <Badge bg="success" className="fs-11">
                                                                Has Designation
                                                            </Badge>
                                                        ) : isSelected ? (
                                                            <Badge bg="primary" className="fs-11">
                                                                Selected
                                                            </Badge>
                                                        ) : (
                                                            <span className="text-muted">Available</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAssignModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAssignSubmit}
                            disabled={assignmentLoading || selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id)).length === 0}
                        >
                            {assignmentLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Assigning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Assign {selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id)).length} Employee{selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id)).length !== 1 ? 's' : ''}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Assignment Modal */}
                <Modal show={showBulkAssignModal} onHide={() => setShowBulkAssignModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                            Bulk Employee Designation Assignment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ height: '70vh', maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Company Selection */}
                        <Row className="mb-3">
                            <Col md={12}>
                                <Form.Group>
                                    <Form.Label>Select Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={selectedCompanyForBulk}
                                        onChange={(e) => {
                                            setSelectedCompanyForBulk(e.target.value);
                                            if (e.target.value) {
                                                fetchEmployeesForBulkAssignment(e.target.value);
                                            } else {
                                                setBulkEmployeesData([]);
                                            }
                                            setBulkSelectedEmployees([]);
                                            setBulkEmployeeAssignments({});
                                        }}
                                    >
                                        <option value="">Choose a company to load employees...</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        {selectedCompanyForBulk && (
                            <>
                                {/* Search and Filters */}
                                <Row className="mb-3">
                                    <Col md={8}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search by employee name or ID..."
                                                value={bulkSearchTerm}
                                                onChange={(e) => setBulkSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Select
                                            value={bulkStatusFilter}
                                            onChange={(e) => setBulkStatusFilter(e.target.value)}
                                        >
                                            <option value="Active">Active Employees</option>
                                            <option value="Inactive">Inactive Employees</option>
                                            <option value="All">All Employees</option>
                                        </Form.Select>
                                    </Col>
                                </Row>

                                {/* Assignment Summary */}
                                <div className="alert alert-info mb-3">
                                    <div className="row align-items-center">
                                        <div className="col-md-8">
                                            <div className="d-flex align-items-center gap-3">
                                                <div>
                                                    <strong>Selected for Assignment:</strong>
                                                    <span className="text-primary ms-1">
                                                        {selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id)).length} new employees
                                                    </span>
                                                </div>
                                                {alreadyAssignedEmployees.length > 0 && (
                                                    <div>
                                                        <strong>Currently Assigned:</strong>
                                                        <span className="text-success ms-1">
                                                            {alreadyAssignedEmployees.length} employees
                                                        </span>
                                                    </div>
                                                )}
                                                <div>
                                                    <strong>Total with Designation:</strong>
                                                    <span className="text-info ms-1">
                                                        {alreadyAssignedEmployees.length + selectedEmployees.filter(id => !alreadyAssignedEmployees.includes(id)).length} employees
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="col-md-4 text-end">
                                            {filteredEmployeesForAssignment.length > 0 && (
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={() => handleSelectAllEmployees(filteredEmployeesForAssignment)}
                                                >
                                                    {filteredEmployeesForAssignment
                                                        .filter(emp => !alreadyAssignedEmployees.includes(emp.employee_id))
                                                        .every(emp => selectedEmployees.includes(emp.employee_id))
                                                        ? 'Deselect All Available' : 'Select All Available'
                                                    }
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Employees List */}
                                {bulkAssignmentLoading ? (
                                    <div className="text-center py-4">
                                        <div className="spinner-border text-primary" role="status">
                                            <span className="visually-hidden">Loading...</span>
                                        </div>
                                        <p className="text-muted mt-2">Loading employees...</p>
                                    </div>
                                ) : filteredBulkEmployees.length === 0 ? (
                                    <div className="text-center py-4">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Employees Found</h5>
                                        <p className="text-muted">
                                            {bulkSearchTerm || bulkStatusFilter !== 'Active'
                                                ? "Try adjusting your search or filter criteria"
                                                : "No employees available in this company"
                                            }
                                        </p>
                                    </div>
                                ) : (
                                    <div className="table-responsive" style={{ height: '50vh', maxHeight: '50vh', overflowY: 'auto' }}>
                                        <table className="table table-hover table-sm align-middle">
                                            <thead className="table-light" style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#f8f9fa' }}>
                                                <tr>
                                                    <th style={{ width: '40px' }}>Select</th>
                                                    <th>Employee ID</th>
                                                    <th>Name</th>
                                                    <th>Current Designation</th>
                                                    <th>Department</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '250px' }}>Assign to Designation</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredBulkEmployees.map((employee) => {
                                                    const fullName = employee.employee_full_name || '';
                                                    const employeeId = employee.employee_id || '';
                                                    const status = employee.employee_status || 'Active';
                                                    const currentDesignation = employee.employee_designation_name || '';
                                                    const currentDepartment = employee.employee_department_name || '';

                                                    const isSelected = bulkSelectedEmployees.includes(employeeId);
                                                    const assignedDesignationId = bulkEmployeeAssignments[employeeId];

                                                    return (
                                                        <tr
                                                            key={employeeId}
                                                            className={isSelected ? 'table-primary' : ''}
                                                        >
                                                            <td>
                                                                <Form.Check
                                                                    type="checkbox"
                                                                    checked={isSelected}
                                                                    onChange={() => handleBulkEmployeeSelection(employeeId)}
                                                                />
                                                            </td>
                                                            <td>
                                                                <span className="font-monospace">{employeeId}</span>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-14" />
                                                                    </div>
                                                                    <span>{fullName}</span>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                {currentDesignation ? (
                                                                    <Badge bg="info" className="fs-11">{currentDesignation}</Badge>
                                                                ) : (
                                                                    <span className="text-muted">Not assigned</span>
                                                                )}
                                                            </td>
                                                            <td>
                                                                <span className="text-muted">
                                                                    {currentDepartment || 'Not assigned'}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <Badge
                                                                    bg={status === 'Active' ? 'success' : 'secondary'}
                                                                    className="fs-11"
                                                                >
                                                                    {status}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <SearchableDropdown
                                                                    options={designations.filter(desig => desig.company == selectedCompanyForBulk)}
                                                                    value={assignedDesignationId || ''}
                                                                    onChange={(e) => handleBulkDesignationAssignment(employeeId, e.target.value)}
                                                                    placeholder="Select Designation"
                                                                    disabled={!isSelected}
                                                                    name={`designation-${employeeId}`}
                                                                    displayField="title"
                                                                    valueField="id"
                                                                    renderOption={(desig) => `${desig.title} (${desig.department_name || 'Company-wide'})`}
                                                                />
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowBulkAssignModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleBulkAssignSubmit}
                            disabled={bulkAssignmentLoading || bulkSelectedEmployees.length === 0 || Object.keys(bulkEmployeeAssignments).length === 0}
                        >
                            {bulkAssignmentLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Assigning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Assign {Object.keys(bulkEmployeeAssignments).length} Employees
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Designation Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Designation Details - {selectedDesignation?.title}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {selectedDesignation && (
                            <div>
                                {/* Basic Information */}
                                <Card className="mb-3">
                                    <CardHeader>
                                        <h6 className="mb-0">Basic Information</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Designation Title</label>
                                                    <p className="text-muted mb-0">{selectedDesignation.title}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Company</label>
                                                    <p className="text-muted mb-0">{selectedDesignation.company_name || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Location</label>
                                                    <p className="text-muted mb-0">
                                                        {(() => {
                                                            const dept = departments.find(d => d.id === selectedDesignation.department);
                                                            return dept?.location_name || 'Company-wide';
                                                        })()}
                                                    </p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Department</label>
                                                    <p className="text-muted mb-0">{selectedDesignation.department_name || 'Company-wide'}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Designation Weight</label>
                                                    <p className="mb-0">
                                                        <Badge bg="secondary" className="fs-12">
                                                            {selectedDesignation.designation_weight}
                                                        </Badge>
                                                    </p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Level</label>
                                                    <p className="mb-0">
                                                        <span className={`badge ${getLevelBadgeClass(selectedDesignation)} fs-12 px-2 py-1`}>
                                                            {getDesignationLevel(selectedDesignation)}
                                                        </span>
                                                    </p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Position Type</label>
                                                    <div className="d-flex gap-2">
                                                        {selectedDesignation.is_management && (
                                                            <Badge bg="warning" className="fs-12">Management</Badge>
                                                        )}
                                                        {selectedDesignation.is_executive && (
                                                            <Badge bg="danger" className="fs-12">Executive</Badge>
                                                        )}
                                                        {!selectedDesignation.is_management && !selectedDesignation.is_executive && (
                                                            <Badge bg="info" className="fs-12">Staff</Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            </Col>
                                        </Row>
                                        {selectedDesignation.description && (
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Description</label>
                                                <p className="text-muted mb-0">{selectedDesignation.description}</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>

                                {/* Employees with this Designation */}
                                <Card>
                                    <CardHeader className="d-flex justify-content-between align-items-center">
                                        <h6 className="mb-0">Employees with this Designation ({designationEmployees.length})</h6>
                                        {uiPermissions.canAssign && (
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                onClick={() => {
                                                    setShowViewModal(false);
                                                    handleAssignClick(selectedDesignation);
                                                }}
                                            >
                                                <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                                Assign More Employees
                                            </Button>
                                        )}
                                    </CardHeader>
                                    <CardBody>
                                        {loadingDesignationEmployees ? (
                                            <div className="text-center py-4">
                                                <div className="spinner-border text-primary" role="status">
                                                    <span className="visually-hidden">Loading...</span>
                                                </div>
                                                <p className="text-muted mt-2">Loading employees...</p>
                                            </div>
                                        ) : designationEmployees.length > 0 ? (
                                            <div className="table-responsive">
                                                <table className="table table-sm table-hover">
                                                    <thead className="table-light">
                                                        <tr>
                                                            <th>Employee ID</th>
                                                            <th>Name</th>
                                                            <th>Department</th>
                                                            <th>Status</th>
                                                            <th>Joining Date</th>
                                                            <th style={{ width: '120px' }}>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {designationEmployees.map((emp, idx) => (
                                                            <tr key={idx}>
                                                                <td>
                                                                    <span className="font-monospace">{emp.employee_id}</span>
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex align-items-center gap-2">
                                                                        <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                            <IconifyIcon icon="solar:user-broken" className="text-primary fs-12" />
                                                                        </div>
                                                                        {emp.full_name}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <span className="text-muted">
                                                                        {emp.department || 'Not assigned'}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <Badge
                                                                        bg={emp.status === 'Active' ? 'success' : 'secondary'}
                                                                        className="fs-11"
                                                                    >
                                                                        {emp.status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <span className="text-muted fs-12">
                                                                        {emp.joining_date ? new Date(emp.joining_date).toLocaleDateString() : 'N/A'}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex gap-1">
                                                                        {uiPermissions.canAssign && (
                                                                            <Button
                                                                                variant="outline-danger"
                                                                                size="sm"
                                                                                title="Remove Designation"
                                                                                onClick={() => openRemoveEmployeeModal(emp, selectedDesignation.id, 'view')}
                                                                            >
                                                                                <IconifyIcon icon="solar:minus-circle-broken" className="fs-12" />
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <div className="text-center py-4">
                                                <IconifyIcon icon="solar:user-id-broken" className="fs-32 text-muted mb-2" />
                                                <p className="text-muted mb-2">No employees assigned to this designation</p>
                                                {uiPermissions.canAssign && (
                                                    <Button
                                                        variant="primary"
                                                        size="sm"
                                                        onClick={() => {
                                                            setShowViewModal(false);
                                                            handleAssignClick(selectedDesignation);
                                                        }}
                                                    >
                                                        <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                                        Assign Employees
                                                    </Button>
                                                )}
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                        {uiPermissions.canUpdate && (
                            <>
                                <Button
                                    variant="success"
                                    onClick={() => {
                                        setShowViewModal(false);
                                        handleAssignClick(selectedDesignation);
                                    }}
                                    className="me-2"
                                >
                                    <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                    Assign Employees
                                </Button>
                                <Button
                                    variant="primary"
                                    onClick={() => {
                                        setShowViewModal(false);
                                        handleEditClick(selectedDesignation);
                                    }}
                                >
                                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                    Edit Designation
                                </Button>
                            </>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Confirm Delete
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedDesignation && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this designation? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:user-id-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedDesignation.title}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedDesignation.company_name} • {getDesignationLevel(selectedDesignation)}
                                                {selectedDesignation.department_name && <> • {selectedDesignation.department_name}</>}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete Designation
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                <Modal show={showRemoveEmployeeModal} onHide={cancelRemoveEmployee} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Remove Employee Designation
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {employeeToRemove && (
                            <div>
                                <p className="mb-3">
                                    Are you sure you want to remove this designation from the employee?
                                    This action will unassign the designation but will not delete the employee.
                                </p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:user-id-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{employeeToRemove.employee_name}</h6>
                                            <p className="text-muted mb-0">
                                                Will lose designation: <strong>{employeeToRemove.designation_title}</strong>
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="mt-3">
                                    <small className="text-muted">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        The employee will still exist in the system and can be assigned other designations.
                                    </small>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={cancelRemoveEmployee}>
                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleRemoveEmployeeFromDesignation}
                            disabled={loadingDesignationEmployees}
                        >
                            {loadingDesignationEmployees ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Removing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Remove Designation
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Add Designation Modal */}
                <Modal show={showBulkAddModal} onHide={() => setShowBulkAddModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:file-upload-broken" className="me-2" />
                            Bulk Add Designations
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                        <Form>
                            {/* Input Method Selection */}
                            <Card className="mb-4">
                                <CardHeader>
                                    <h6 className="mb-0">Choose Input Method</h6>
                                </CardHeader>
                                <CardBody>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Check
                                                type="radio"
                                                name="bulkInputMethod"
                                                id="method-excel-designation"
                                                value="excel"
                                                checked={bulkInputMethod === 'excel'}
                                                onChange={(e) => setBulkInputMethod(e.target.value)}
                                                label={
                                                    <div className="d-flex align-items-center gap-2">
                                                        <IconifyIcon icon="solar:file-excel-broken" className="text-success" />
                                                        <span>Excel Upload</span>
                                                    </div>
                                                }
                                                className="mb-2"
                                            />
                                            <small className="text-muted d-block">Upload Excel file with designation data</small>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Check
                                                type="radio"
                                                name="bulkInputMethod"
                                                id="method-individual-designation"
                                                value="individual"
                                                checked={bulkInputMethod === 'individual'}
                                                onChange={(e) => setBulkInputMethod(e.target.value)}
                                                label={
                                                    <div className="d-flex align-items-center gap-2">
                                                        <IconifyIcon icon="solar:document-add-broken" className="text-primary" />
                                                        <span>Individual Forms</span>
                                                    </div>
                                                }
                                                className="mb-2"
                                            />
                                            <small className="text-muted d-block">Add designations one by one using forms</small>
                                        </Col>
                                    </Row>
                                </CardBody>
                            </Card>

                            {/* Required Hierarchy Selection */}
                            {(bulkInputMethod === 'excel' || bulkInputMethod === 'individual') && (
                                <Card className="mb-4">
                                    <CardHeader>
                                        <div className="d-flex justify-content-between align-items-center">
                                            <h6 className="mb-0">Required Selection</h6>
                                            <small className="text-danger">* All fields required</small>
                                        </div>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                                    <Form.Select
                                                        name="company"
                                                        value={commonData.company}
                                                        onChange={handleCommonDataChange}
                                                        isInvalid={!!bulkErrors.company}
                                                    >
                                                        <option value="">Select Company</option>
                                                        {companies.map(company => (
                                                            <option key={company.id} value={company.id}>
                                                                {company.name}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                    <Form.Control.Feedback type="invalid">
                                                        {bulkErrors.company}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Location <span className="text-danger">*</span></Form.Label>
                                                    <Form.Select
                                                        name="location"
                                                        value={selectedLocationForForm}
                                                        onChange={(e) => {
                                                            setSelectedLocationForForm(e.target.value);
                                                            // Clear errors
                                                            if (bulkErrors.location) {
                                                                setBulkErrors(prev => ({
                                                                    ...prev,
                                                                    location: ''
                                                                }));
                                                            }
                                                        }}
                                                        disabled={!commonData.company}
                                                        isInvalid={!!bulkErrors.location}
                                                    >
                                                        <option value="">
                                                            {commonData.company ? 'Select Location' : 'Select Company First'}
                                                        </option>
                                                        {getFilteredLocationsForCompany(commonData.company).map(location => (
                                                            <option key={location.id} value={location.id}>
                                                                {location.name}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                    <Form.Control.Feedback type="invalid">
                                                        {bulkErrors.location}
                                                    </Form.Control.Feedback>
                                                    <Form.Text className="text-muted">
                                                        {!commonData.company ? 'Select a company first' : 'Required - Select location for designations'}
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            )}

                            {/* Excel Upload Section */}
                            {bulkInputMethod === 'excel' && (
                                <>
                                    <Card className="mb-4">
                                        <CardHeader>
                                            <div className="d-flex justify-content-between align-items-center">
                                                <h6 className="mb-0">Upload Excel File</h6>
                                                <Button
                                                    variant="outline-info"
                                                    size="sm"
                                                    onClick={exportExcelTemplate}
                                                >
                                                    <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                    Download Template
                                                </Button>
                                            </div>
                                        </CardHeader>
                                        <CardBody>
                                            <Alert variant="info" className="mb-3">
                                                <h6 className="alert-heading">
                                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                    Excel File Requirements:
                                                </h6>
                                                <ul className="mb-0">
                                                    <li><strong>Required:</strong> Designation Title, Department</li>
                                                    <li><strong>Optional:</strong> Description, Designation Weight, Is Management, Is Executive</li>
                                                    <li><strong>Department</strong> should be the department code (e.g., IT001, HR002)</li>
                                                    <li><strong>Designation Weight</strong> should be a number (default: 0)</li>
                                                    <li><strong>Is Management/Is Executive</strong> should be &apos;true&apos; or &apos;false&apos; (default: false)</li>
                                                    <li><strong>Company and Location</strong> will be applied from settings above</li>
                                                </ul>
                                            </Alert>

                                            <Form.Group className="mb-3">
                                                <Form.Label className="fw-semibold">
                                                    <IconifyIcon icon="solar:folder-open-broken" className="me-2" />
                                                    Select Excel File
                                                </Form.Label>
                                                <Form.Control
                                                    id="excel-file-input"
                                                    type="file"
                                                    accept=".xlsx,.xls"
                                                    onChange={handleExcelUpload}
                                                    disabled={uploadLoading || !commonData.company || !selectedLocationForForm}
                                                    className="form-control-lg"
                                                />
                                                <Form.Text className="text-muted">
                                                    {!commonData.company || !selectedLocationForForm
                                                        ? 'Please select Company, and Location first'
                                                        : 'Upload an Excel file (.xlsx or .xls) containing designation data. Maximum file size: 10MB'
                                                    }
                                                </Form.Text>
                                            </Form.Group>

                                            {uploadLoading && (
                                                <div className="text-center py-4">
                                                    <div className="spinner-border text-primary mb-3" role="status">
                                                        <span className="visually-hidden">Loading...</span>
                                                    </div>
                                                    <h6 className="text-primary">Processing Excel file...</h6>
                                                    <p className="text-muted">Please wait while we validate your data</p>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>

                                    <ErrorDisplay errors={parseErrors} title="Validation Errors" />
                                    <SuccessPreview data={excelData} title="Data Preview" />

                                    {/* Enhanced Data Preview Table */}
                                    {excelPreview.length > 0 && (
                                        <Card className="mb-4">
                                            <CardHeader className="bg-success bg-opacity-10">
                                                <h6 className="mb-0 text-success">
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                    Preview First 10 Rows
                                                </h6>
                                            </CardHeader>
                                            <CardBody>
                                                <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                                    <table className="table table-sm table-hover">
                                                        <thead className="table-light sticky-top">
                                                            <tr>
                                                                <th>#</th>
                                                                <th>Designation Title</th>
                                                                <th>Department</th>
                                                                <th>Description</th>
                                                                <th>Weight</th>
                                                                <th>Management</th>
                                                                <th>Executive</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {excelPreview.map((designation, index) => (
                                                                <tr key={index}>
                                                                    <td>{index + 1}</td>
                                                                    <td>
                                                                        <strong>{designation.title}</strong>
                                                                    </td>
                                                                    <td>
                                                                        <Badge bg="info" className="fs-11">
                                                                            {departments.find(d => d.id === designation.department)?.name || 'Unknown Department'}
                                                                        </Badge>
                                                                    </td>
                                                                    <td>
                                                                        <small className="text-muted">
                                                                            {designation.description.length > 30
                                                                                ? designation.description.substring(0, 30) + '...'
                                                                                : designation.description || 'No description'
                                                                            }
                                                                        </small>
                                                                    </td>
                                                                    <td>
                                                                        <Badge bg="secondary" className="fs-11">
                                                                            {designation.designation_weight}
                                                                        </Badge>
                                                                    </td>
                                                                    <td>
                                                                        <Badge bg={designation.is_management ? 'warning' : 'light'} className="fs-11">
                                                                            {designation.is_management ? 'Yes' : 'No'}
                                                                        </Badge>
                                                                    </td>
                                                                    <td>
                                                                        <Badge bg={designation.is_executive ? 'danger' : 'light'} className="fs-11">
                                                                            {designation.is_executive ? 'Yes' : 'No'}
                                                                        </Badge>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                                {excelData.length > 10 && (
                                                    <div className="text-center mt-2">
                                                        <small className="text-muted">
                                                            Showing first 10 of {excelData.length} designations. All valid data will be processed.
                                                        </small>
                                                    </div>
                                                )}
                                            </CardBody>
                                        </Card>
                                    )}
                                </>
                            )}

                            {/* Individual Forms Section */}
                            {bulkInputMethod === 'individual' && (
                                <Card>
                                    <CardBody>
                                        {!commonData.company || !selectedLocationForForm ? (
                                            <Alert variant="warning">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                Please select Company and Location first to enable designation forms.
                                            </Alert>
                                        ) : (
                                            <>
                                                <div className="mb-3">
                                                    <span className="text-muted">
                                                        Adding {bulkDesignations.length} designation{bulkDesignations.length !== 1 ? 's' : ''}
                                                        to <strong>{companies.find(c => c.id == commonData.company)?.name}</strong>
                                                        {' → '}<strong>{locations.find(l => l.id == selectedLocationForForm)?.name}</strong>
                                                    </span>
                                                </div>

                                                {/* Individual Designation Forms */}
                                                <div className="designation-forms-container">
                                                    {bulkDesignations.map((designation, index) => (
                                                        <Card key={index} className="mb-3 border-start border-3 border-primary">
                                                            <CardHeader className="bg-light">
                                                                <div className="d-flex justify-content-between align-items-center">
                                                                    <h6 className="mb-0">
                                                                        <IconifyIcon icon="solar:user-id-broken" className="me-2 text-primary" />
                                                                        Designation #{index + 1}
                                                                    </h6>
                                                                    {bulkDesignations.length > 1 && (
                                                                        <Button
                                                                            variant="outline-danger"
                                                                            size="sm"
                                                                            onClick={() => removeDesignationRow(index)}
                                                                            title="Remove this designation"
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </CardHeader>
                                                            <CardBody>
                                                                <Row>
                                                                    <Col md={6}>
                                                                        <Form.Group className="mb-3">
                                                                            <Form.Label>
                                                                                Designation Title <span className="text-danger">*</span>
                                                                            </Form.Label>
                                                                            <Form.Control
                                                                                type="text"
                                                                                value={designation.title}
                                                                                onChange={(e) => handleDesignationChange(index, 'title', e.target.value)}
                                                                                placeholder="Enter designation title"
                                                                                isInvalid={!!bulkErrors[`${index}_title`]}
                                                                            />
                                                                            <Form.Control.Feedback type="invalid">
                                                                                {bulkErrors[`${index}_title`]}
                                                                            </Form.Control.Feedback>
                                                                        </Form.Group>
                                                                    </Col>
                                                                    <Col md={6}>
                                                                        <Form.Group className="mb-3">
                                                                            <Form.Label>Department <span className="text-danger">*</span></Form.Label>
                                                                            <Form.Select
                                                                                value={designation.department || ''}
                                                                                onChange={(e) => handleDesignationChange(index, 'department', e.target.value)}
                                                                                disabled={!commonData.company || !selectedLocationForForm}
                                                                                isInvalid={!!bulkErrors[`${index}_department`]}
                                                                            >
                                                                                <option value="">
                                                                                    {!commonData.company || !selectedLocationForForm ? 'Select Company and Location First' : 'Select Department'}
                                                                                </option>
                                                                                {getFilteredDepartmentsForCompanyAndLocation(commonData.company, selectedLocationForForm).map(department => (
                                                                                    <option key={department.id} value={department.id}>
                                                                                        {department.name}
                                                                                    </option>
                                                                                ))}
                                                                            </Form.Select>
                                                                            <Form.Control.Feedback type="invalid">
                                                                                {bulkErrors[`${index}_department`]}
                                                                            </Form.Control.Feedback>
                                                                        </Form.Group>
                                                                    </Col>
                                                                </Row>

                                                                <Row>
                                                                    <Col md={8}>
                                                                        <Form.Group className="mb-3">
                                                                            <Form.Label>Description</Form.Label>
                                                                            <Form.Control
                                                                                as="textarea"
                                                                                rows={2}
                                                                                value={designation.description}
                                                                                onChange={(e) => handleDesignationChange(index, 'description', e.target.value)}
                                                                                placeholder="Enter designation description (optional)"
                                                                            />
                                                                        </Form.Group>
                                                                    </Col>
                                                                    <Col md={4}>
                                                                        <Form.Group className="mb-3">
                                                                            <Form.Label>Designation Weight</Form.Label>
                                                                            <Form.Control
                                                                                type="number"
                                                                                value={designation.designation_weight}
                                                                                onChange={(e) => handleDesignationChange(index, 'designation_weight', e.target.value)}
                                                                                placeholder="0"
                                                                                min="0"
                                                                                isInvalid={!!bulkErrors[`${index}_designation_weight`]}
                                                                            />
                                                                            <Form.Control.Feedback type="invalid">
                                                                                {bulkErrors[`${index}_designation_weight`]}
                                                                            </Form.Control.Feedback>
                                                                            <Form.Text className="text-muted">
                                                                                Higher number = Higher position
                                                                            </Form.Text>
                                                                        </Form.Group>
                                                                    </Col>
                                                                </Row>

                                                                <Row>
                                                                    <Col md={6}>
                                                                        <Form.Group className="mb-3">
                                                                            <Form.Check
                                                                                type="checkbox"
                                                                                checked={designation.is_management}
                                                                                onChange={(e) => handleDesignationChange(index, 'is_management', e.target.checked)}
                                                                                label="Management Position"
                                                                                className="mb-2"
                                                                            />
                                                                            <Form.Text className="text-muted d-block">
                                                                                Check if this is a management-level position
                                                                            </Form.Text>
                                                                        </Form.Group>
                                                                    </Col>
                                                                    <Col md={6}>
                                                                        <Form.Group className="mb-3">
                                                                            <Form.Check
                                                                                type="checkbox"
                                                                                checked={designation.is_executive}
                                                                                onChange={(e) => handleDesignationChange(index, 'is_executive', e.target.checked)}
                                                                                label="Executive Position"
                                                                                className="mb-2"
                                                                            />
                                                                            <Form.Text className="text-muted d-block">
                                                                                Check if this is an executive-level position
                                                                            </Form.Text>
                                                                        </Form.Group>
                                                                    </Col>
                                                                </Row>
                                                            </CardBody>
                                                        </Card>
                                                    ))}
                                                </div>

                                                {/* Quick Actions - same as before */}
                                                <div className="d-flex justify-content-between align-items-center mt-3 p-3 bg-light rounded">
                                                    <div>
                                                        <small className="text-muted">
                                                            <strong>{bulkDesignations.filter(d => d.title.trim()).length}</strong> of <strong>{bulkDesignations.length}</strong> designations have titles
                                                        </small>
                                                    </div>
                                                    <div className="d-flex gap-2">
                                                        <Button
                                                            variant="outline-primary"
                                                            size="sm"
                                                            onClick={addDesignationRow}
                                                        >
                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                            Add Another
                                                        </Button>
                                                        {bulkDesignations.length > 1 && (
                                                            <Button
                                                                variant="outline-secondary"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setBulkDesignations([{
                                                                        title: '',
                                                                        description: '',
                                                                        designation_weight: 0,
                                                                        is_management: false,
                                                                        is_executive: false,
                                                                        department: ''
                                                                    }]);
                                                                    setBulkErrors({});
                                                                }}
                                                            >
                                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                                Reset All
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </CardBody>
                                </Card>
                            )}

                            {/* Enhanced Summary Section */}
                            {(excelData.length > 0 || (bulkInputMethod === 'individual' && commonData.company && selectedLocationForForm)) && (
                                <div className="mt-4 p-3 bg-light rounded">
                                    <h6>Submission Summary</h6>
                                    <Row>
                                        <Col md={4}>
                                            <small className="text-muted">
                                                <strong>Method:</strong> {getSubmissionSummary().method}
                                            </small>
                                        </Col>
                                        <Col md={4}>
                                            <small className="text-muted">
                                                <strong>Company:</strong> {companies.find(c => c.id == commonData.company)?.name || 'Not selected'}
                                            </small>
                                        </Col>
                                        <Col md={4}>
                                            <small className="text-muted">
                                                <strong>Location:</strong> {locations.find(l => l.id == selectedLocationForForm)?.name || 'Not selected'}
                                            </small>
                                        </Col>
                                    </Row>
                                    <Row className="mt-2">
                                        <Col md={6}>
                                            <small className="text-muted">
                                                <strong>Designations:</strong>
                                                <span className={getSubmissionSummary().count > 0 ? 'text-success' : 'text-muted'}>
                                                    {getSubmissionSummary().count}
                                                </span>
                                            </small>
                                        </Col>
                                        <Col md={6}>
                                            {getSubmissionSummary().hasErrors && (
                                                <small className="text-warning">
                                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                                    Please fix validation errors before proceeding
                                                </small>
                                            )}
                                        </Col>
                                    </Row>
                                </div>
                            )}
                        </Form>

                        {/* Error Display at Bottom */}
                        {alert.show && alert.type === 'danger' && (
                            <div className="px-3 pb-3">
                                <Alert variant="danger" dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                    <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                    {alert.message}
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowBulkAddModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleBulkSubmit}
                            disabled={isSubmitDisabled()}
                        >
                            {bulkSubmitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating designations...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create {getSubmissionSummary().count} Designation{getSubmissionSummary().count !== 1 ? 's' : ''}
                                </>
                            )}
                        </Button>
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

                    .font-monospace {
                        font-family: 'Courier New', Courier, monospace;
                        font-size: 0.875rem;
                    }

                    .avatar-xs {
                        width: 24px;
                        height: 24px;
                        font-size: 0.75rem;
                    }

                    .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                    }

                    .avatar-md {
                        width: 48px;
                        height: 48px;
                        font-size: 1.25rem;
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

                    .fs-24 {
                        font-size: 1.5rem;
                    }

                    .fs-32 {
                        font-size: 2rem;
                    }

                    .fs-48 {
                        font-size: 3rem;
                    }

                    .employee-card-selectable {
                        transition: all 0.2s ease;
                        cursor: pointer;
                    }

                    .employee-card-selectable:hover {
                        transform: translateY(-2px);
                        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                    }

                    .employee-card-disabled {
                        cursor: not-allowed;
                        opacity: 0.7;
                    }

                    .bg-light-subtle {
                        background-color: #f8f9fa !important;
                    }

                    .text-decoration-underline {
                        text-decoration: underline !important;
                    }

                    .btn-soft-primary {
                        color: #0d6efd;
                        background-color: rgba(13, 110, 253, 0.1);
                        border-color: transparent;
                    }

                    .btn-soft-primary:hover {
                        color: #fff;
                        background-color: #0d6efd;
                        border-color: #0d6efd;
                    }

                    .btn-soft-success {
                        color: #198754;
                        background-color: rgba(25, 135, 84, 0.1);
                        border-color: transparent;
                    }

                    .btn-soft-success:hover {
                        color: #fff;
                        background-color: #198754;
                        border-color: #198754;
                    }

                    .btn-soft-danger {
                        color: #dc3545;
                        background-color: rgba(220, 53, 69, 0.1);
                        border-color: transparent;
                    }

                    .btn-soft-danger:hover {
                        color: #fff;
                        background-color: #dc3545;
                        border-color: #dc3545;
                    }

                    .table-centered th,
                    .table-centered td {
                        vertical-align: middle;
                    }

                    .text-nowrap {
                        white-space: nowrap;
                    }

                    .bg-opacity-10 {
                        background-color: rgba(var(--bs-primary-rgb), 0.1) !important;
                    }

                    .rounded-circle {
                        border-radius: 50% !important;
                    }

                    .align-middle {
                        vertical-align: middle !important;
                    }

                    /* Responsive adjustments */
                    @media (max-width: 768px) {
                        .table-responsive {
                            font-size: 0.875rem;
                        }

                        .btn-sm {
                            padding: 0.25rem 0.5rem;
                            font-size: 0.75rem;
                        }

                        .d-flex.gap-1 {
                            flex-direction: column;
                            gap: 0.25rem !important;
                        }

                        .avatar-sm {
                            width: 28px;
                            height: 28px;
                            font-size: 0.75rem;
                        }
                    }

                    /* Loading states */
                    .spinner-border-sm {
                        width: 1rem;
                        height: 1rem;
                    }

                    /* Badge customizations */
                    .badge.fs-11 {
                        font-weight: 500;
                        padding: 0.25em 0.5em;
                    }

                    .badge.fs-12 {
                        font-weight: 500;
                        padding: 0.35em 0.65em;
                    }

                    /* Modal customizations */
                    .modal-header .btn-close {
                        margin: -0.5rem -0.5rem -0.5rem auto;
                    }

                    .modal-body::-webkit-scrollbar {
                        width: 6px;
                    }

                    .modal-body::-webkit-scrollbar-track {
                        background: #f1f1f1;
                        border-radius: 3px;
                    }

                    .modal-body::-webkit-scrollbar-thumb {
                        background: #c1c1c1;
                        border-radius: 3px;
                    }

                    .modal-body::-webkit-scrollbar-thumb:hover {
                        background: #a8a8a8;
                    }

                    /* Table row hover effects */
                    .table-hover tbody tr {
                        transition: background-color 0.15s ease-in-out;
                    }

                    .table-primary {
                        background-color: rgba(13, 110, 253, 0.1) !important;
                    }

                    .table-success {
                        background-color: rgba(25, 135, 84, 0.1) !important;
                    }

                    /* Form enhancements */
                    .form-select:focus,
                    .form-control:focus {
                        border-color: #86b7fe;
                        box-shadow: 0 0 0 0.25rem rgba(13, 110, 253, 0.25);
                    }

                    .form-check-input:checked {
                        background-color: #0d6efd;
                        border-color: #0d6efd;
                    }

                    /* Alert enhancements */
                    .alert {
                        border: none;
                        border-radius: 0.5rem;
                    }

                    .alert-info {
                        background-color: #cff4fc;
                        color: #055160;
                    }

                    .alert-success {
                        background-color: #d1e7dd;
                        color: #0a3622;
                    }

                    .alert-danger {
                        background-color: #f8d7da;
                        color: #58151c;
                    }

                    .alert-warning {
                        background-color: #fff3cd;
                        color: #664d03;
                    }

                    /* Card enhancements */
                    .card {
                        border: 1px solid #dee2e6;
                        border-radius: 0.5rem;
                        box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
                    }

                    .card-header {
                        background-color: #f8f9fa;
                        border-bottom: 1px solid #dee2e6;
                        border-radius: 0.5rem 0.5rem 0 0;
                    }

                    /* Pagination enhancements */
                    .page-link {
                        color: #0d6efd;
                        border: 1px solid #dee2e6;
                        padding: 0.375rem 0.75rem;
                    }

                    .page-link:hover {
                        color: #0a58ca;
                        background-color: #e9ecef;
                        border-color: #dee2e6;
                    }

                    .page-item.active .page-link {
                        background-color: #0d6efd;
                        border-color: #0d6efd;
                        color: #fff;
                    }

                    .page-item.disabled .page-link {
                        color: #6c757d;
                        background-color: #fff;
                        border-color: #dee2e6;
                    }

                    /* Input group enhancements */
                    .input-group-text {
                        background-color: #f8f9fa;
                        border: 1px solid #ced4da;
                        color: #495057;
                    }

                    /* Button group enhancements */
                    .btn-group .btn:not(:last-child) {
                        border-right: none;
                    }

                    .btn-group .btn:not(:first-child) {
                        border-left: none;
                    }

                    /* Utility classes */
                    .w-auto {
                        width: auto !important;
                    }

                    .h-auto {
                        height: auto !important;
                    }

                    .mw-100 {
                        max-width: 100% !important;
                    }

                    .mh-100 {
                        max-height: 100% !important;
                    }

                    .min-vw-100 {
                        min-width: 100vw !important;
                    }

                    .min-vh-100 {
                        min-height: 100vh !important;
                    }

                    /* Text utilities */
                    .text-break {
                        word-wrap: break-word !important;
                        word-break: break-word !important;
                    }

                    .text-decoration-none {
                        text-decoration: none !important;
                    }

                    .text-decoration-underline {
                        text-decoration: underline !important;
                    }

                    .text-decoration-line-through {
                        text-decoration: line-through !important;
                    }

                    /* Flex utilities */
                    .flex-fill {
                        flex: 1 1 auto !important;
                    }

                    .flex-grow-0 {
                        flex-grow: 0 !important;
                    }

                    .flex-grow-1 {
                        flex-grow: 1 !important;
                    }

                    .flex-shrink-0 {
                        flex-shrink: 0 !important;
                    }

                    .flex-shrink-1 {
                        flex-shrink: 1 !important;
                    }

                    /* Print styles */
                    @media print {
                        .btn,
                        .pagination,
                        .modal,
                        .alert {
                            display: none !important;
                        }

                        .table {
                            font-size: 12px;
                        }

                        .card {
                            border: 1px solid #000;
                            box-shadow: none;
                        }
                    }
                        
                `}
                </style>
            </>
        </PageAccessGuard>
    );
};

export default DesignationManagementPage;