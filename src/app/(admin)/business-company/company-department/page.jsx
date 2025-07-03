'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const CompanyDepartmentManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Basic States
    const [departments, setDepartments] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [departmentTypes, setDepartmentTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
    const [bulkDepartments, setBulkDepartments] = useState([
    { name: '', description: '', department_id_prefix: '0' }
]);

    const [commonData,setCommonData]=useState({
        company:'',
        location:'',
        parent_department:'',
        department_type:[]
    })

    const [bulkErrors,setBulkErrors]=useState({});
    const [inputMode, setInputMode]=useState('individual');
    const [textAreaInput,setTextAreaInput]=useState('');
    const [bulkSubmitLoading,setBulkSubmitLoading]=useState(false);

    // Manager-related states
    const [showManagerModal, setShowManagerModal] = useState(false);
    const [showCreateManagerModal, setShowCreateManagerModal] = useState(false);
    const [managerDesignation, setManagerDesignation] = useState(null);
    const [currentManager, setCurrentManager] = useState(null);
    const [managerFormData, setManagerFormData] = useState({
        title: 'Manager',
        description: '',
        designation_weight: 50,
        is_management: true,
        is_executive: false
    });
    const [managerLoading, setManagerLoading] = useState(false);
    const [availableEmployeesForManager, setAvailableEmployeesForManager] = useState([]);
    const [selectedManagerEmployee, setSelectedManagerEmployee] = useState('');
    const [managerSearchTerm, setManagerSearchTerm] = useState('');

    // Form states
    const [selectedDepartment, setSelectedDepartment] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        location: '',
        name: '',
        description: '',
        parent_department: '',
        department_type: [],
        department_id_prefix: '0'
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Employee assignment states
    const [employees, setEmployees] = useState([]);
    const [selectedEmployees, setSelectedEmployees] = useState([]);
    const [selectedDesignation, setSelectedDesignation] = useState('');
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [employeeStatusFilter, setEmployeeStatusFilter] = useState('Active');
    const [assignmentLoading, setAssignmentLoading] = useState(false);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [alreadyAssignedEmployees, setAlreadyAssignedEmployees] = useState([]);
    const [loadingDepartmentEmployees, setLoadingDepartmentEmployees] = useState(false);

    // Enhanced view states
    const [departmentEmployees, setDepartmentEmployees] = useState([]);
    const [departmentHierarchy, setDepartmentHierarchy] = useState(null);
    const [hierarchyLoading, setHierarchyLoading] = useState(false);

    // Bulk assignment states
    const [bulkAssignments, setBulkAssignments] = useState([]);
    const [availableEmployeesForBulk, setAvailableEmployeesForBulk] = useState([]);
    const [availableDepartmentsForBulk, setAvailableDepartmentsForBulk] = useState([]);


    const [bulkSelectedEmployees, setBulkSelectedEmployees] = useState([]);
    const [bulkEmployeeAssignments, setBulkEmployeeAssignments] = useState({});
    const [bulkAssignmentLoading, setBulkAssignmentLoading] = useState(false);
    const [bulkEmployeesData, setBulkEmployeesData] = useState([]);
    const [bulkSearchTerm, setBulkSearchTerm] = useState('');
    const [bulkStatusFilter, setBulkStatusFilter] = useState('Active');
    const [selectedCompanyForBulk, setSelectedCompanyForBulk] = useState('');
    // Filtered data
    const [filteredLocations, setFilteredLocations] = useState([]);
    const [filteredDepartmentTypes, setFilteredDepartmentTypes] = useState([]);

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('company-department', ['view', 'create', 'update', 'delete', 'assign']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAssign: hasPermission('assign'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete', 'assign']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchDepartments();
            fetchCompanies();
            fetchLocations();
            fetchDepartmentTypes();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // Filter locations when company changes
    useEffect(() => {
        if (formData.company) {
            const companyLocations = locations.filter(loc => loc.company == formData.company);
            setFilteredLocations(companyLocations);
        } else {
            setFilteredLocations([]);
        }
    }, [formData.company, locations]);

    // Filter department types when company changes
    useEffect(() => {
        if (formData.company) {
            const companyDepartmentTypes = departmentTypes.filter(type => type.company == formData.company);
            setFilteredDepartmentTypes(companyDepartmentTypes);
        } else {
            setFilteredDepartmentTypes(departmentTypes);
        }
    }, [formData.company, departmentTypes]);

    // ==================== API FUNCTIONS ====================

    const fetchDepartments = async () => {
        try {
            setLoading(true);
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
            } else {
                throw new Error('Failed to fetch departments');
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            showAlert('Failed to fetch departments', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchCompanies = async () => {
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
            console.error('Error fetching companies:', error);
        }
    };

    const fetchLocations = async () => {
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
            console.error('Error fetching locations:', error);
        }
    };

    const fetchDepartmentTypes = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department-type/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDepartmentTypes(data);
            }
        } catch (error) {
            console.error('Error fetching department types:', error);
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
                console.log('Employees loaded for company:', data.length);
            }
        } catch (error) {
            console.error('Error fetching employees for company:', error);
            setEmployees([]);
        } finally {
            setEmployeesLoading(false);
        }
    };

    const fetchDepartmentEmployees = async (departmentId) => {
        try {
            setLoadingDepartmentEmployees(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/${departmentId}/get-department-employees/`, {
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
                setSelectedEmployees(prev => [...new Set([...prev, ...assignedIds])]);
            }
        } catch (error) {
            console.error('Error fetching department employees:', error);
            setAlreadyAssignedEmployees([]);
        } finally {
            setLoadingDepartmentEmployees(false);
        }
    };

    const fetchDetailedDepartmentEmployees = async (departmentId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/${departmentId}/get-department-employees/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDepartmentEmployees(data.employees || []);
            }
        } catch (error) {
            console.error('Error fetching detailed department employees:', error);
            setDepartmentEmployees([]);
        }
    };

    const fetchDepartmentHierarchy = async (companyId) => {
        try {
            setHierarchyLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/hierarchy-structure/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDepartmentHierarchy(data);
            }
        } catch (error) {
            console.error('Error fetching department hierarchy:', error);
        } finally {
            setHierarchyLoading(false);
        }
    };

    // Manager-related API functions
    const checkManagerDesignation = async (departmentId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/by-department/${departmentId}/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const manager = data.designations.find(d => d.title.toLowerCase() === 'manager');
                setManagerDesignation(manager || null);

                if (manager) {
                    await fetchManagerEmployee(manager.id);
                } else {
                    setCurrentManager(null);
                }
            }
        } catch (error) {
            console.error('Error checking manager designation:', error);
            setManagerDesignation(null);
            setCurrentManager(null);
        }
    };

    const fetchManagerEmployee = async (designationId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/${designationId}/get-employees-desgignation/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.employees && data.employees.length > 0) {
                    setCurrentManager(data.employees[0]);
                } else {
                    setCurrentManager(null);
                }
            }
        } catch (error) {
            console.error('Error fetching manager employee:', error);
            setCurrentManager(null);
        }
    };

    const createManagerDesignation = async (departmentId, managerData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                ...managerData,
                company: selectedDepartment.company,
                department: departmentId
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create manager designation');
        }

        return response.json();
    };

    const assignManagerEmployee = async (employeeId, designationId) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/assign-employee-designation/`, {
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
            throw new Error(errorData.error || 'Failed to assign manager');
        }

        return response.json();
    };

    const fetchAvailableEmployeesForManager = async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const activeEmployees = data.filter(emp => emp.employee_status === 'Active');
                setAvailableEmployeesForManager(activeEmployees);
            }
        } catch (error) {
            console.error('Error fetching available employees for manager:', error);
            setAvailableEmployeesForManager([]);
        }
    };

    const createDepartment = async (departmentData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(departmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create department');
        }

        return response.json();
    };

    const updateDepartment = async (id, departmentData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(departmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update department');
        }

        return response.json();
    };

    const deleteDepartment = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete department');
        }
    };

    const assignEmployeesToDepartment = async (employeeIds, departmentId, designationId = null, companyId = null) => {
        const payload = {
            employee_ids: employeeIds,
            department_id: departmentId
        };

        if (designationId) {
            payload.designation_id = designationId;
        }

        if (companyId) {
            payload.company_id = companyId;
        }

        const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/bulk-assign-employees-department/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to assign employees');
        }

        return response.json();
    };

    const resetBulkForm = () => {
        setBulkDepartments([{ name: '', description: '', department_id_prefix: '0' }]);
        setCommonData({
            company: '',
            location: '',
            parent_department: '',
            department_type: []
        });
        setBulkErrors({});
        setInputMode('individual');
        setTextareaInput('');
    };

    const handleBulkAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create departments', 'warning');
            return;
        }
        resetBulkForm();
        setShowBulkAddModal(true);
    };

    const handleCommonDataChange = (e) => {
        const { name, value } = e.target;
        setCommonData(prev => ({
            ...prev,
            [name]: value
        }));

        if (name === 'company') {
            setCommonData(prev => ({
                ...prev,
                location: '',
                parent_department: '',
                department_type: []
            }));
        }
    };

    const handleBulkDepartmentTypeChange = (e) => {
        const typeId = parseInt(e.target.value);
        const isChecked = e.target.checked;

        setCommonData(prev => ({
            ...prev,
            department_type: isChecked
                ? [...prev.department_type, typeId]
                : prev.department_type.filter(id => id !== typeId)
        }));
    };

    const handleDepartmentChange = (index, field, value) => {
        setBulkDepartments(prev => {
            const updated = [...prev];
            updated[index] = { ...updated[index], [field]: value };
            return updated;
        });

        // Clear error for this field
        setBulkErrors(prev => ({
            ...prev,
            [`${index}_${field}`]: ''
        }));
    };

    const addDepartmentRow = () => {
        setBulkDepartments(prev => [...prev, { name: '', description: '', department_id_prefix: '0' }]);
    };

    const removeDepartmentRow = (index) => {
        if (bulkDepartments.length > 1) {
            setBulkDepartments(prev => prev.filter((_, i) => i !== index));
        }
    };

    const handleTextareaInputChange = (e) => {
        setTextareaInput(e.target.value);
    };

    const parseTextareaInput = () => {
        const lines = textareaInput.split('\n').filter(line => line.trim() !== '');
        const departments = lines.map(line => {
            const parts = line.split(',').map(part => part.trim());
            return {
                name: parts[0] || '',
                description: parts[1] || '',
                department_id_prefix: parts[2] || '0'
            };
        });
        setBulkDepartments(departments.length > 0 ? departments : [{ name: '', description: '', department_id_prefix: '0' }]);
    };

    const validateBulkForm = () => {
        const errors = {};

        // Validate common data
        if (!commonData.company) {
            errors.company = 'Company is required';
        }

        // Validate departments
        bulkDepartments.forEach((dept, index) => {
            if (!dept.name.trim()) {
                errors[`${index}_name`] = 'Department name is required';
            }
        });

        setBulkErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const toggleInputMode = () => {
        if (inputMode === 'individual') {
            // Convert individual inputs to textarea
            const textLines = bulkDepartments.map(dept => {
                const parts = [dept.name, dept.description, dept.department_id_prefix].filter(p => p);
                return parts.join(', ');
            }).filter(line => line);
            setTextareaInput(textLines.join('\n'));
            setInputMode('textarea');
        } else {
            // Convert textarea to individual inputs
            parseTextareaInput();
            setInputMode('individual');
        }
    };


    const exportTemplate = () => {
        const template = [
            'Department Name, Description, ID Prefix',
            'Human Resources, Manages employee relations and policies, HR',
            'Information Technology, Handles technical infrastructure, IT',
            'Finance, Manages financial operations, FIN',
            'Marketing, Handles marketing and promotions, MKT'
        ].join('\n');
        
        const blob = new Blob([template], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'department_template.csv';
        a.click();
        window.URL.revokeObjectURL(url);
    };

    const getBulkParentDepartmentOptions = () => {
        return departments.filter(dept => dept.company == commonData.company);
    };

    const getBulkFilteredLocations = () => {
        if (commonData.company) {
            return locations.filter(loc => loc.company == commonData.company);
        }
        return [];
    };

    const getBulkFilteredDepartmentTypes = () => {
        if (commonData.company) {
            return departmentTypes.filter(type => type.company == commonData.company);
        }
        return departmentTypes;
    };

    const handleBulkSubmit = async () => {
        if (!validateBulkForm()) return;

        setBulkSubmitLoading(true);
        try {
            const departmentsToCreate = bulkDepartments.map(dept => ({
                ...dept,
                ...commonData
            }));

            // Create departments one by one (you can modify this to use bulk API if available)
            const results = await Promise.allSettled(
                departmentsToCreate.map(dept => createDepartment(dept))
            );

            const successful = results.filter(r => r.status === 'fulfilled').length;
            const failed = results.filter(r => r.status === 'rejected').length;

            setShowBulkAddModal(false);
            resetBulkForm();
            await fetchDepartments();

            if (failed === 0) {
                showAlert(`Successfully created ${successful} departments!`, 'success');
            } else {
                showAlert(`Created ${successful} departments, ${failed} failed. Please check and try again.`, 'warning');
            }
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setBulkSubmitLoading(false);
        }
    };



    // ==================== HELPER FUNCTIONS ====================

    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetForm = () => {
        setFormData({
            company: '',
            location: '',
            name: '',
            description: '',
            parent_department: '',
            department_type: [],
            department_id_prefix: '0'
        });
        setFormErrors({});
        setSelectedDepartment(null);
        setFilteredLocations([]);
        setFilteredDepartmentTypes([]);
    };

    const resetAssignmentForm = () => {
        setSelectedEmployees([]);
        setSelectedDesignation('');
        setEmployeeSearchTerm('');
        setEmployeeStatusFilter('Active');
        setEmployees([]);
        setEmployeesLoading(false);
        setAlreadyAssignedEmployees([]);
        setLoadingDepartmentEmployees(false);
    };

    const resetManagerForm = () => {
        setSelectedManagerEmployee('');
        setManagerSearchTerm('');
        setAvailableEmployeesForManager([]);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.name.trim()) {
            errors.name = 'Department name is required';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleEmployeeSelection = (employeeId) => {
        if (alreadyAssignedEmployees.includes(employeeId)) {
            return;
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

    // Hierarchy tree rendering
    const renderDendrogramTree = (hierarchyData) => {
        if (!hierarchyData || !hierarchyData.hierarchy) return null;

        // Calculate tree layout
        const nodeWidth = 200;
        const nodeHeight = 60;
        const levelHeight = 80;
        const horizontalSpacing = 20;

        const calculatePositions = (nodes, level = 0, startX = 0) => {
            let positions = [];
            let currentX = startX;

            nodes.forEach((node, index) => {
                const position = {
                    id: node.id,
                    name: node.name,
                    x: currentX,
                    y: level * levelHeight,
                    level: level,
                    employee_count: node.employee_count || 0,
                    location: node.location || 'No location',
                    isCurrent: node.id === selectedDepartment?.id,
                    children: node.children || []
                };

                positions.push(position);

                if (node.children && node.children.length > 0) {
                    const childPositions = calculatePositions(node.children, level + 1, currentX);
                    positions = positions.concat(childPositions);

                    // Update currentX based on child width
                    const childWidth = childPositions.length * (nodeWidth + horizontalSpacing);
                    currentX += Math.max(nodeWidth + horizontalSpacing, childWidth);
                } else {
                    currentX += nodeWidth + horizontalSpacing;
                }
            });

            return positions;
        };

        const positions = calculatePositions(hierarchyData.hierarchy);
        const maxX = Math.max(...positions.map(p => p.x)) + nodeWidth;
        const maxY = Math.max(...positions.map(p => p.y)) + nodeHeight;

        // Generate connections
        const connections = [];
        positions.forEach(pos => {
            if (pos.children.length > 0) {
                pos.children.forEach(childData => {
                    const childPos = positions.find(p => p.id === childData.id);
                    if (childPos) {
                        connections.push({
                            x1: pos.x + nodeWidth / 2,
                            y1: pos.y + nodeHeight,
                            x2: childPos.x + nodeWidth / 2,
                            y2: childPos.y
                        });
                    }
                });
            }
        });

        return (
            <div className="dendrogram-container">
                <div className="hierarchy-legend mb-3">
                    <small className="text-muted">
                        <Badge bg="primary" className="me-2">Current Department</Badge>
                        <Badge bg="success" className="me-2">Other Departments</Badge>
                    </small>
                </div>

                <div className="dendrogram-scroll" style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: '500px' }}>
                    <svg width={Math.max(800, maxX + 40)} height={Math.max(300, maxY + 40)} className="dendrogram-svg">
                        {/* Connections */}
                        <g className="connections">
                            {connections.map((conn, index) => (
                                <g key={index}>
                                    {/* Vertical line from parent */}
                                    <line
                                        x1={conn.x1}
                                        y1={conn.y1}
                                        x2={conn.x1}
                                        y2={conn.y1 + levelHeight / 2}
                                        stroke="#dee2e6"
                                        strokeWidth="2"
                                    />
                                    {/* Horizontal line */}
                                    <line
                                        x1={conn.x1}
                                        y1={conn.y1 + levelHeight / 2}
                                        x2={conn.x2}
                                        y2={conn.y1 + levelHeight / 2}
                                        stroke="#dee2e6"
                                        strokeWidth="2"
                                    />
                                    {/* Vertical line to child */}
                                    <line
                                        x1={conn.x2}
                                        y1={conn.y1 + levelHeight / 2}
                                        x2={conn.x2}
                                        y2={conn.y2}
                                        stroke="#dee2e6"
                                        strokeWidth="2"
                                    />
                                </g>
                            ))}
                        </g>

                        {/* Nodes */}
                        <g className="nodes">
                            {positions.map((pos) => (
                                <g key={pos.id} transform={`translate(${pos.x}, ${pos.y})`}>
                                    {/* Node background */}
                                    <rect
                                        width={nodeWidth}
                                        height={nodeHeight}
                                        rx="8"
                                        fill={pos.isCurrent ? "#e7f3ff" : "#ffffff"}
                                        stroke={pos.isCurrent ? "#0d6efd" : "#28a745"}
                                        strokeWidth="2"
                                        className="node-rect"
                                    />

                                    {/* Department icon */}
                                    <circle
                                        cx="25"
                                        cy="20"
                                        r="10"
                                        fill={pos.isCurrent ? "#0d6efd" : "#28a745"}
                                    />
                                    <text
                                        x="25"
                                        y="25"
                                        textAnchor="middle"
                                        fill="white"
                                        fontSize="10"
                                        fontWeight="bold"
                                    >
                                        🏢
                                    </text>

                                    {/* Department name */}
                                    <text
                                        x="45"
                                        y="18"
                                        fontSize="13"
                                        fontWeight="500"
                                        fill="#333"
                                    >
                                        {pos.name.length > 15 ? pos.name.substring(0, 15) + '...' : pos.name}
                                    </text>

                                    {/* Current indicator */}
                                    {pos.isCurrent && (
                                        <text
                                            x="45"
                                            y="32"
                                            fontSize="10"
                                            fill="#0d6efd"
                                            fontWeight="bold"
                                        >
                                            ★ Current
                                        </text>
                                    )}

                                    {/* Employee count */}
                                    <text
                                        x="45"
                                        y={pos.isCurrent ? "45" : "35"}
                                        fontSize="10"
                                        fill="#666"
                                    >
                                        👥 {pos.employee_count} employees
                                    </text>

                                    {/* Location */}
                                    <text
                                        x="45"
                                        y={pos.isCurrent ? "55" : "48"}
                                        fontSize="9"
                                        fill="#999"
                                    >
                                        📍 {pos.location.length > 12 ? pos.location.substring(0, 12) + '...' : pos.location}
                                    </text>
                                </g>
                            ))}
                        </g>
                    </svg>
                </div>

                <div className="hierarchy-stats mt-3 p-2 bg-light rounded">
                    <Row>
                        <Col md={4}>
                            <small className="text-muted">
                                <strong>Total Departments:</strong> {hierarchyData.statistics?.total_departments || 0}
                            </small>
                        </Col>
                        <Col md={4}>
                            <small className="text-muted">
                                <strong>Root Departments:</strong> {hierarchyData.statistics?.root_departments || 0}
                            </small>
                        </Col>
                        <Col md={4}>
                            <small className="text-muted">
                                <strong>Max Depth:</strong> {hierarchyData.statistics?.max_hierarchy_depth || 0}
                            </small>
                        </Col>
                    </Row>
                </div>
            </div>
        );
    };

    // ==================== MODAL HANDLERS ====================

    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create departments', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (department) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update departments', 'warning');
            return;
        }
        setSelectedDepartment(department);
        setFormData({
            company: department.company || '',
            location: department.location || '',
            name: department.name || '',
            description: department.description || '',
            parent_department: department.parent_department || '',
            department_type: department.department_type || [],
            department_id_prefix: department.department_id_prefix || '0'
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = async (department) => {
        setSelectedDepartment(department);
        setDepartmentEmployees([]);
        setDepartmentHierarchy(null);
        setManagerDesignation(null);
        setCurrentManager(null);

        setShowViewModal(true);

        await Promise.all([
            checkManagerDesignation(department.id),
            fetchDepartmentHierarchy(department.company),
            fetchDetailedDepartmentEmployees(department.id)
        ]);
    };

    const handleDeleteClick = (department) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete departments', 'warning');
            return;
        }
        setSelectedDepartment(department);
        setShowDeleteModal(true);
    };

    const handleAssignClick = async (department) => {
        if (!uiPermissions.canAssign) {
            showAlert('You do not have permission to assign employees to departments', 'warning');
            return;
        }

        resetAssignmentForm();
        setSelectedDepartment(department);
        setShowAssignModal(true);

        const promises = [
            fetchDepartmentEmployees(department.id)
        ];

        if (department.company) {
            promises.push(fetchEmployeesForCompany(department.company));
        }

        await Promise.all(promises);
    };

    const handleBulkAssignClick = () => {
        if (!uiPermissions.canAssign) {
            showAlert('You do not have permission to bulk assign employees', 'warning');
            return;
        }

        setBulkSelectedEmployees([]);
        setBulkEmployeeAssignments({});
        setBulkEmployeesData([]);
        setBulkSearchTerm('');
        setBulkStatusFilter('Active');
        setSelectedCompanyForBulk('');
        setShowBulkAssignModal(true);
    };

    // Manager handlers
    const handleCreateManagerClick = async () => {
        setManagerLoading(true);
        try {
            const managerData = {
                title: 'Manager',
                description: `Manager of ${selectedDepartment.name} Department`,
                designation_weight: 50,
                is_management: true,
                is_executive: false
            };

            await createManagerDesignation(selectedDepartment.id, managerData);
            await checkManagerDesignation(selectedDepartment.id);
            showAlert('Manager designation created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setManagerLoading(false);
        }
    };

    const handleAssignManagerClick = async () => {
        setManagerLoading(true);
        resetManagerForm();
        setShowManagerModal(true);

        try {
            await fetchAvailableEmployeesForManager(selectedDepartment.company);
        } catch (error) {
            showAlert('Error loading employees', 'danger');
        } finally {
            setManagerLoading(false);
        }
    };

    const handleCreateManagerSubmit = async () => {
        setManagerLoading(true);
        try {
            await createManagerDesignation(selectedDepartment.id, managerFormData);
            setShowCreateManagerModal(false);
            await checkManagerDesignation(selectedDepartment.id);
            showAlert('Manager designation created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setManagerLoading(false);
        }
    };

    const handleAssignManagerSubmit = async () => {
        if (!selectedManagerEmployee) {
            showAlert('Please select an employee to assign as manager', 'warning');
            return;
        }

        setManagerLoading(true);
        try {
            await assignManagerEmployee(selectedManagerEmployee, managerDesignation.id);
            setShowManagerModal(false);
            await checkManagerDesignation(selectedDepartment.id);

            const action = currentManager ? 'reassigned' : 'assigned';
            showAlert(`Manager ${action} successfully!`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setManagerLoading(false);
        }
    };

    const handleRemoveManager = async () => {
        if (!currentManager || !managerDesignation) return;

        if (!confirm('Are you sure you want to remove the current manager?')) return;

        setManagerLoading(true);
        try {
            // This would need proper implementation based on your API
            await assignManagerEmployee('', managerDesignation.id);
            await checkManagerDesignation(selectedDepartment.id);
            showAlert('Manager removed successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setManagerLoading(false);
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
            console.error('Error fetching employees for bulk assignment:', error);
            setBulkEmployeesData([]);
        } finally {
            setBulkAssignmentLoading(false);
        }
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

    const handleBulkDepartmentAssignment = (employeeId, departmentId) => {
        setBulkEmployeeAssignments(prev => ({
            ...prev,
            [employeeId]: departmentId
        }));
    };

    const handleBulkAssignSubmit = async () => {
        const assignments = bulkSelectedEmployees
            .filter(empId => bulkEmployeeAssignments[empId])
            .map(empId => ({
                employee_id: empId,
                department_id: bulkEmployeeAssignments[empId]
            }));

        if (assignments.length === 0) {
            showAlert('Please assign departments to selected employees', 'warning');
            return;
        }

        setBulkAssignmentLoading(true);
        try {
            // Process assignments by department
            const assignmentsByDept = assignments.reduce((acc, assignment) => {
                if (!acc[assignment.department_id]) {
                    acc[assignment.department_id] = [];
                }
                acc[assignment.department_id].push(assignment.employee_id);
                return acc;
            }, {});

            const promises = Object.entries(assignmentsByDept).map(([deptId, employeeIds]) =>
                assignEmployeesToDepartment(employeeIds, parseInt(deptId), null, selectedCompanyForBulk)
            );

            await Promise.all(promises);

            setShowBulkAssignModal(false);
            setBulkSelectedEmployees([]);
            setBulkEmployeeAssignments({});
            setBulkEmployeesData([]);
            setSelectedCompanyForBulk('');

            showAlert(`Successfully assigned ${assignments.length} employees to their respective departments!`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setBulkAssignmentLoading(false);
        }
    };

    const filteredBulkEmployees = useMemo(() => {
        if (!bulkEmployeesData.length) return [];

        return bulkEmployeesData.filter(employee => {
            const firstName = (employee.employee_first_name || '').toString().toLowerCase();
            const lastName = (employee.employee_last_name || '').toString().toLowerCase();
            const employeeId = (employee.employee_id || '').toString().toLowerCase();
            const fullName = `${firstName} ${lastName}`.toLowerCase().trim();
            const searchTerm = bulkSearchTerm.toLowerCase().trim();

            const matchesSearch = searchTerm === '' ||
                fullName.includes(searchTerm) ||
                firstName.includes(searchTerm) ||
                lastName.includes(searchTerm) ||
                employeeId.includes(searchTerm);

            const employeeStatus = employee.employee_status || 'Active';
            const matchesStatus = bulkStatusFilter === 'All' || employeeStatus === bulkStatusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [bulkEmployeesData, bulkSearchTerm, bulkStatusFilter]);

    // Form submit handlers
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        if (name === 'company') {
            setFormData(prev => ({
                ...prev,
                location: '',
                department_type: []
            }));
        }

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleDepartmentTypeChange = (e) => {
        const typeId = parseInt(e.target.value);
        const isChecked = e.target.checked;

        setFormData(prev => ({
            ...prev,
            department_type: isChecked
                ? [...prev.department_type, typeId]
                : prev.department_type.filter(id => id !== typeId)
        }));
    };

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createDepartment(formData);
            setShowAddModal(false);
            resetForm();
            await fetchDepartments();
            showAlert('Department created successfully!', 'success');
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
            await updateDepartment(selectedDepartment.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchDepartments();
            showAlert('Department updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteDepartment(selectedDepartment.id);
            setShowDeleteModal(false);
            await fetchDepartments();
            showAlert('Department deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedDepartment(null);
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
            const result = await assignEmployeesToDepartment(
                newEmployeesToAssign,
                selectedDepartment.id,
                selectedDesignation || null,
                selectedDepartment.company || null
            );

            setShowAssignModal(false);
            resetAssignmentForm();

            if (result.summary) {
                const { successfully_assigned, total_requested } = result.summary;
                if (successfully_assigned === total_requested) {
                    showAlert(`Successfully assigned ${successfully_assigned} new employees to ${selectedDepartment.name}`, 'success');
                } else {
                    showAlert(`Partially successful: ${successfully_assigned} of ${total_requested} employees assigned`, 'warning');
                }
            } else {
                showAlert('Employees assigned successfully!', 'success');
            }
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setAssignmentLoading(false);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(departments.map(dept => dept.company_name).filter(Boolean))];
        const locationNames = [...new Set(departments.map(dept => dept.location_name).filter(Boolean))];
        return { companyNames, locationNames };
    }, [departments]);

    const filteredDepartments = useMemo(() => {
        return departments.filter(department => {
            const matchesSearch = searchTerm === '' ||
                department.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.location_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department.parent_department_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || department.company_name === companyFilter;
            const matchesLocation = locationFilter === '' || department.location_name === locationFilter;

            return matchesSearch && matchesCompany && matchesLocation;
        });
    }, [departments, searchTerm, companyFilter, locationFilter]);

    const filteredEmployeesForAssignment = useMemo(() => {
        if (!selectedDepartment || employees.length === 0) {
            return [];
        }

        return employees.filter(employee => {
            const firstName = (employee.employee_first_name || '').toString().toLowerCase();
            const lastName = (employee.employee_last_name || '').toString().toLowerCase();
            const employeeId = (employee.employee_id || '').toString().toLowerCase();
            const fullName = `${firstName} ${lastName}`.toLowerCase().trim();
            const searchTerm = employeeSearchTerm.toLowerCase().trim();

            const matchesSearch = searchTerm === '' ||
                fullName.includes(searchTerm) ||
                firstName.includes(searchTerm) ||
                lastName.includes(searchTerm) ||
                employeeId.includes(searchTerm);

            const employeeStatus = employee.employee_status || 'Active';
            const matchesStatus = employeeStatusFilter === 'All' || employeeStatus === employeeStatusFilter;

            const employeeCompany = employee.employee_company;
            const departmentCompany = selectedDepartment.company;
            const matchesCompany = employeeCompany === departmentCompany;

            return matchesSearch && matchesStatus && matchesCompany;
        });
    }, [employees, employeeSearchTerm, employeeStatusFilter, selectedDepartment]);

    const filteredManagerEmployees = useMemo(() => {
        if (!availableEmployeesForManager.length) return [];

        return availableEmployeesForManager.filter(employee => {
            const firstName = (employee.employee_first_name || '').toString().toLowerCase();
            const lastName = (employee.employee_last_name || '').toString().toLowerCase();
            const employeeId = (employee.employee_id || '').toString().toLowerCase();
            const fullName = `${firstName} ${lastName}`.toLowerCase().trim();
            const searchTerm = managerSearchTerm.toLowerCase().trim();

            return searchTerm === '' ||
                fullName.includes(searchTerm) ||
                firstName.includes(searchTerm) ||
                lastName.includes(searchTerm) ||
                employeeId.includes(searchTerm);
        });
    }, [availableEmployeesForManager, managerSearchTerm]);

    // Pagination
    const totalPages = Math.ceil(filteredDepartments.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentDepartments = filteredDepartments.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, locationFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setLocationFilter('');
        setCurrentPage(1);
    };

    const getParentDepartmentOptions = () => {
        return departments.filter(dept =>
            dept.company == formData.company &&
            dept.id !== (selectedDepartment ? selectedDepartment.id : null)
        );
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Company Management" title="Company Department Management" />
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
                <PageTitle subName="Company Management" title="Company Department Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading departments...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="company-department" requiredAction="view">
            <>
                <PageTitle subName="Company Management" title="Company Department Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Company Department List</CardTitle>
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
                                                        Bulk Add
                                                    </Button>
                                                    <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Department
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search departments..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => setCompanyFilter(e.target.value)}
                                        >
                                            <option value="">All Companies</option>
                                            {filterOptions.companyNames.map(company => (
                                                <option key={company} value={company}>{company}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select
                                            value={locationFilter}
                                            onChange={(e) => setLocationFilter(e.target.value)}
                                        >
                                            <option value="">All Locations</option>
                                            {filterOptions.locationNames.map(location => (
                                                <option key={location} value={location}>{location}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !locationFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || locationFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredDepartments.length} of {departments.length} departments
                                            {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                            {locationFilter && <span className="ms-1">• Location: {locationFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentDepartments.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:buildings-3-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Departments Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredDepartments.length === 0 && departments.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first company department"
                                            }
                                        </p>
                                        {filteredDepartments.length === 0 && departments.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Department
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
                                                    <th>Department Name</th>
                                                    <th>Company</th>
                                                    <th>Location</th>
                                                    <th>Parent Department</th>
                                                    <th>ID Prefix</th>
                                                    <th>Types</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentDepartments.map((department, idx) => (
                                                    <tr key={department.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:buildings-3-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span
                                                                        className={`text-dark fw-medium fs-15 ${uiPermissions.canAssign ? 'cursor-pointer text-decoration-underline' : ''}`}
                                                                        onClick={() => uiPermissions.canAssign ? handleAssignClick(department) : null}
                                                                        style={{ cursor: uiPermissions.canAssign ? 'pointer' : 'default' }}
                                                                        title={uiPermissions.canAssign ? "Click to assign employees" : ""}
                                                                    >
                                                                        {department.name}
                                                                    </span>
                                                                    {department.description && (
                                                                        <p className="text-muted mb-0 fs-12">
                                                                            {department.description.length > 30 ?
                                                                                department.description.substring(0, 30) + '...' :
                                                                                department.description
                                                                            }
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {department.company_name || 'N/A'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {department.location_name || 'Not assigned'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {department.parent_department_name || 'None'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <Badge bg="secondary" className="fs-12">
                                                                {department.department_id_prefix}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            {department.department_type_names && department.department_type_names.length > 0 ? (
                                                                <div className="d-flex flex-wrap gap-1">
                                                                    {department.department_type_names.slice(0, 2).map((type, idx) => (
                                                                        <Badge key={idx} bg="info" className="fs-12">
                                                                            {type}
                                                                        </Badge>
                                                                    ))}
                                                                    {department.department_type_names.length > 2 && (
                                                                        <Badge bg="secondary" className="fs-12">
                                                                            +{department.department_type_names.length - 2}
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <span className="text-muted">No types</span>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Department"
                                                                    onClick={() => handleViewClick(department)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </Button>
                                                                {uiPermissions.canAssign && (
                                                                    <Button
                                                                        variant="soft-success"
                                                                        size="sm"
                                                                        title="Assign Employees"
                                                                        onClick={() => handleAssignClick(department)}
                                                                    >
                                                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Department"
                                                                        onClick={() => handleEditClick(department)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Department"
                                                                        onClick={() => handleDeleteClick(department)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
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

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredDepartments.length)} of {filteredDepartments.length} departments
                                        </div>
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
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* Enhanced View Department Modal with Manager and Hierarchy */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Department Details - {selectedDepartment?.name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                        {selectedDepartment && (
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
                                                    <label className="form-label fw-semibold">Department Name</label>
                                                    <p className="text-muted mb-0">{selectedDepartment.name}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Company</label>
                                                    <p className="text-muted mb-0">{selectedDepartment.company_name || 'Not provided'}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">Location</label>
                                                    <p className="text-muted mb-0">{selectedDepartment.location_name || 'Not assigned'}</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">ID Prefix</label>
                                                    <p className="mb-0">
                                                        <Badge bg="secondary" className="fs-12">
                                                            {selectedDepartment.department_id_prefix}
                                                        </Badge>
                                                    </p>
                                                </div>
                                            </Col>
                                        </Row>
                                        {selectedDepartment.description && (
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Description</label>
                                                <p className="text-muted mb-0">{selectedDepartment.description}</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>

                                {/* Department Manager Section */}
                                <Card className="mb-3">
                                    <CardHeader className="d-flex justify-content-between align-items-center">
                                        <h6 className="mb-0">Department Manager</h6>
                                        <div className="d-flex gap-2">
                                            {!managerDesignation ? (
                                                uiPermissions.canCreate && (
                                                    <Button
                                                        variant="outline-primary"
                                                        size="sm"
                                                        onClick={handleCreateManagerClick}
                                                    >
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Create Manager Position
                                                    </Button>
                                                )
                                            ) : (
                                                <div className="d-flex gap-2">
                                                    {!currentManager ? (
                                                        uiPermissions.canUpdate && (
                                                            <Button
                                                                variant="success"
                                                                size="sm"
                                                                onClick={handleAssignManagerClick}
                                                                disabled={managerLoading}
                                                            >
                                                                <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                                                Assign Manager
                                                            </Button>
                                                        )
                                                    ) : (
                                                        uiPermissions.canUpdate && (
                                                            <>
                                                                <Button
                                                                    variant="warning"
                                                                    size="sm"
                                                                    onClick={handleAssignManagerClick}
                                                                    disabled={managerLoading}
                                                                >
                                                                    <IconifyIcon icon="solar:user-check-broken" className="me-1" />
                                                                    Change Manager
                                                                </Button>
                                                                <Button
                                                                    variant="outline-danger"
                                                                    size="sm"
                                                                    onClick={handleRemoveManager}
                                                                    disabled={managerLoading}
                                                                >
                                                                    <IconifyIcon icon="solar:user-minus-broken" className="me-1" />
                                                                    Remove
                                                                </Button>
                                                            </>
                                                        )
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </CardHeader>
                                    <CardBody>
                                        {managerLoading ? (
                                            <div className="text-center py-3">
                                                <div className="spinner-border text-primary" role="status">
                                                    <span className="visually-hidden">Loading...</span>
                                                </div>
                                                <p className="text-muted mt-2">Processing manager operation...</p>
                                            </div>
                                        ) : !managerDesignation ? (
                                            <div className="text-center py-3">
                                                <IconifyIcon icon="solar:user-plus-broken" className="fs-32 text-muted mb-2" />
                                                <p className="text-muted mb-2">No Manager designation exists for this department</p>
                                                <small className="text-muted">Create a Manager position to assign a department manager</small>
                                            </div>
                                        ) : !currentManager ? (
                                            <div className="text-center py-3">
                                                <IconifyIcon icon="solar:user-cross-broken" className="fs-32 text-warning mb-2" />
                                                <p className="text-muted mb-2">Manager position exists but no employee assigned</p>
                                                <small className="text-muted">Click "Assign Manager" to select an employee for this role</small>
                                            </div>
                                        ) : (
                                            <div className="d-flex align-items-center gap-3">
                                                <div className="avatar-md bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:user-id-broken" className="text-success fs-24" />
                                                </div>
                                                <div className="flex-grow-1">
                                                    <h6 className="mb-1">{currentManager.full_name}</h6>
                                                    <p className="text-muted mb-1">
                                                        Manager • ID: {currentManager.employee_id}
                                                    </p>
                                                    <div className="d-flex gap-2">
                                                        <Badge bg="success" className="fs-11">
                                                            {currentManager.status}
                                                        </Badge>
                                                        {currentManager.joining_date && (
                                                            <small className="text-muted">
                                                                Joined: {new Date(currentManager.joining_date).toLocaleDateString()}
                                                            </small>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>

                                {/* Department Hierarchy */}
                                <Card className="mb-3">
                                    <CardHeader>
                                        <h6 className="mb-0">Department Hierarchy Tree</h6>
                                    </CardHeader>
                                    <CardBody>
                                        {hierarchyLoading ? (
                                            <div className="text-center py-3">
                                                <div className="spinner-border text-primary" role="status">
                                                    <span className="visually-hidden">Loading...</span>
                                                </div>
                                                <p className="text-muted mt-2">Loading hierarchy...</p>
                                            </div>
                                        ) : departmentHierarchy ? (
                                            <div className="hierarchy-tree-container">
                                                {renderDendrogramTree(departmentHierarchy)}
                                            </div>
                                        ) : (
                                            <div className="text-center py-3">
                                                <IconifyIcon icon="solar:chart-2-broken" className="fs-32 text-muted mb-2" />
                                                <p className="text-muted">No hierarchy data available</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>

                                {/* Department Employees */}
                                <Card>
                                    <CardHeader className="d-flex justify-content-between align-items-center">
                                        <h6 className="mb-0">Assigned Employees ({departmentEmployees.length})</h6>
                                        {uiPermissions.canAssign && (
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                onClick={() => {
                                                    setShowViewModal(false);
                                                    handleAssignClick(selectedDepartment);
                                                }}
                                            >
                                                <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                                Assign More Employees
                                            </Button>
                                        )}
                                    </CardHeader>
                                    <CardBody>
                                        {departmentEmployees.length > 0 ? (
                                            <div className="table-responsive">
                                                <table className="table table-sm table-hover">
                                                    <thead className="table-light">
                                                        <tr>
                                                            <th>Employee ID</th>
                                                            <th>Name</th>
                                                            <th>Designation</th>
                                                            <th>Status</th>
                                                            <th>Joining Date</th>
                                                            <th>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {departmentEmployees.map((emp, idx) => (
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
                                                                    {emp.designation ? (
                                                                        <Badge
                                                                            bg={emp.designation.is_management ? 'warning' : emp.designation.is_executive ? 'danger' : 'info'}
                                                                            className="fs-11"
                                                                        >
                                                                            {emp.designation.title}
                                                                        </Badge>
                                                                    ) : (
                                                                        <span className="text-muted fs-12">Not assigned</span>
                                                                    )}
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
                                                                    <Button
                                                                        variant="outline-secondary"
                                                                        size="sm"
                                                                        title="View Employee Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" className="fs-12" />
                                                                    </Button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <div className="text-center py-4">
                                                <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-32 text-muted mb-2" />
                                                <p className="text-muted mb-2">No employees assigned to this department</p>
                                                {uiPermissions.canAssign && (
                                                    <Button
                                                        variant="primary"
                                                        size="sm"
                                                        onClick={() => {
                                                            setShowViewModal(false);
                                                            handleAssignClick(selectedDepartment);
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
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedDepartment);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Department
                            </Button>
                        )}
                        {uiPermissions.canAssign && (
                            <Button
                                variant="success"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleAssignClick(selectedDepartment);
                                }}
                            >
                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                Assign Employees
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Create Manager Designation Modal */}
                {/* <Modal show={showCreateManagerModal} onHide={() => setShowCreateManagerModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Manager Designation
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>Designation Title</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={managerFormData.title}
                                    onChange={(e) => setManagerFormData(prev => ({ ...prev, title: e.target.value }))}
                                    placeholder="Manager"
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={managerFormData.description}
                                    onChange={(e) => setManagerFormData(prev => ({ ...prev, description: e.target.value }))}
                                    placeholder="Describe the manager role..."
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Designation Weight</Form.Label>
                                <Form.Control
                                    type="number"
                                    value={managerFormData.designation_weight}
                                    onChange={(e) => setManagerFormData(prev => ({ ...prev, designation_weight: parseInt(e.target.value) || 0 }))}
                                    min="0"
                                />
                                <Form.Text className="text-muted">
                                    Higher number indicates higher position in hierarchy
                                </Form.Text>
                            </Form.Group>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            label="Management Position"
                                            checked={managerFormData.is_management}
                                            onChange={(e) => setManagerFormData(prev => ({ ...prev, is_management: e.target.checked }))}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            label="Executive Position"
                                            checked={managerFormData.is_executive}
                                            onChange={(e) => setManagerFormData(prev => ({ ...prev, is_executive: e.target.checked }))}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateManagerModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleCreateManagerSubmit}
                            disabled={managerLoading}
                        >
                            {managerLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Manager Position
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal> */}

                {/* Assign Manager Modal */}
                <Modal show={showManagerModal} onHide={() => setShowManagerModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:user-check-broken" className="me-2" />
                            {currentManager ? 'Change Department Manager' : 'Assign Department Manager'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                        {managerLoading ? (
                            <div className="text-center py-5">
                                <div className="spinner-border text-primary" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                <p className="text-muted mt-3">Loading available employees...</p>
                                <small className="text-muted">Please wait while we fetch employee data</small>
                            </div>
                        ) : (
                            <>
                                {currentManager && (
                                    <div className="alert alert-info mb-3">
                                        <h6 className="mb-2">Current Manager</h6>
                                        <div className="d-flex align-items-center gap-2">
                                            <IconifyIcon icon="solar:user-broken" className="text-info" />
                                            <span>{currentManager.full_name} (ID: {currentManager.employee_id})</span>
                                        </div>
                                        <small className="text-muted">Selecting a new employee will replace the current manager</small>
                                    </div>
                                )}

                                {/* Search */}
                                <div className="mb-3">
                                    <InputGroup>
                                        <InputGroup.Text>
                                            <IconifyIcon icon="solar:magnifer-broken" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search employees by name or ID..."
                                            value={managerSearchTerm}
                                            onChange={(e) => setManagerSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </div>

                                {/* Employee Selection */}
                                {filteredManagerEmployees.length === 0 ? (
                                    <div className="text-center py-4">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Employees Found</h5>
                                        <p className="text-muted">
                                            {managerSearchTerm ? "Try adjusting your search criteria" : "No active employees available"}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="manager-employee-list">
                                        {filteredManagerEmployees.map((employee) => {
                                            const firstName = employee.employee_first_name || '';
                                            const lastName = employee.employee_last_name || '';
                                            const employeeId = employee.employee_id || '';
                                            const currentDesignation = employee.employee_designation_name || '';
                                            const departmentName = employee.employee_department_name || '';

                                            return (
                                                <div
                                                    key={employeeId}
                                                    className={`border rounded p-3 mb-2 cursor-pointer transition ${selectedManagerEmployee === employeeId
                                                        ? 'border-primary bg-primary bg-opacity-10'
                                                        : 'border-light hover-shadow'
                                                        }`}
                                                    onClick={() => setSelectedManagerEmployee(employeeId)}
                                                    style={{ cursor: 'pointer' }}
                                                >
                                                    <div className="d-flex align-items-center gap-3">
                                                        <Form.Check
                                                            type="radio"
                                                            name="manager-employee"
                                                            checked={selectedManagerEmployee === employeeId}
                                                            onChange={() => setSelectedManagerEmployee(employeeId)}
                                                            className="mt-1"
                                                        />
                                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                            <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                        </div>
                                                        <div className="flex-grow-1">
                                                            <h6 className="mb-1">{firstName} {lastName}</h6>
                                                            <p className="text-muted mb-1 fs-12">ID: {employeeId}</p>
                                                            <div className="d-flex gap-2 mb-1">
                                                                {currentDesignation && (
                                                                    <Badge bg="info" className="fs-11">{currentDesignation}</Badge>
                                                                )}
                                                                <Badge bg="success" className="fs-11">{employee.employee_status}</Badge>
                                                            </div>
                                                            {departmentName && (
                                                                <p className="text-muted mb-0 fs-12">
                                                                    Current Dept: {departmentName}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowManagerModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAssignManagerSubmit}
                            disabled={managerLoading || !selectedManagerEmployee}
                        >
                            {managerLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Loading...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {currentManager ? 'Change Manager' : 'Assign Manager'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Employee Assignment Modal - TABLE FORMAT */}
                <Modal show={showAssignModal} onHide={() => {
                    setShowAssignModal(false);
                    setSelectedDepartment(null);
                }} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                            Assign Employees to {selectedDepartment?.name}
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

                        {/* Employees Table */}
                        {(employeesLoading || loadingDepartmentEmployees) ? (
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
                                        : `No employees available in ${selectedDepartment?.company_name || 'this company'}`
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
                                            <th>Current Department</th>
                                            <th>Status</th>
                                            <th>Assignment Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredEmployeesForAssignment.map((employee) => {
                                            const firstName = employee.employee_first_name || '';
                                            const lastName = employee.employee_last_name || '';
                                            const employeeId = employee.employee_id || '';
                                            const status = employee.employee_status || 'Active';
                                            const designationName = employee.employee_designation_name || '';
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
                                                            <span>{firstName} {lastName}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        {designationName ? (
                                                            <Badge bg="info" className="fs-11">{designationName}</Badge>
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
                                                                Already in Dept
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

                {/* Add Department Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add New Department
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Form>
                            <Row>
                                <Col md={6}>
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
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location</Form.Label>
                                        <Form.Select
                                            name="location"
                                            value={formData.location}
                                            onChange={handleInputChange}
                                            disabled={!formData.company}
                                        >
                                            <option value="">Select Location (Optional)</option>
                                            {filteredLocations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' : 'Optional - Department can span multiple locations'}
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Department Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter department name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.name}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Department ID Prefix</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="department_id_prefix"
                                            value={formData.department_id_prefix}
                                            onChange={handleInputChange}
                                            placeholder="Enter department ID prefix"
                                        />
                                        <Form.Text className="text-muted">
                                            Used for generating employee IDs
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Parent Department</Form.Label>
                                <Form.Select
                                    name="parent_department"
                                    value={formData.parent_department}
                                    onChange={handleInputChange}
                                    disabled={!formData.company}
                                >
                                    <option value="">Select Parent Department (Optional)</option>
                                    {getParentDepartmentOptions().map(dept => (
                                        <option key={dept.id} value={dept.id}>
                                            {dept.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    {!formData.company ? 'Select a company first' : 'Optional - Creates department hierarchy'}
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter department description (optional)"
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Department Types</Form.Label>
                                {filteredDepartmentTypes.length > 0 ? (
                                    <div className="row">
                                        {filteredDepartmentTypes.map(type => (
                                            <div key={type.id} className="col-md-6 col-lg-4 mb-2">
                                                <Form.Check
                                                    type="checkbox"
                                                    id={`dept-type-${type.id}`}
                                                    value={type.id}
                                                    checked={formData.department_type.includes(type.id)}
                                                    onChange={handleDepartmentTypeChange}
                                                    label={type.department_type}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="alert alert-info">
                                        {!formData.company
                                            ? 'Select a company first to see available department types'
                                            : 'No department types available for this company. Please create department types first.'
                                        }
                                    </div>
                                )}
                                <Form.Text className="text-muted">
                                    Select one or more types that describe this department
                                </Form.Text>
                            </Form.Group>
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
                                    Create Department
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
                
                {/* Edit Department Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Department
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Form>
                            <Row>
                                <Col md={6}>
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
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location</Form.Label>
                                        <Form.Select
                                            name="location"
                                            value={formData.location}
                                            onChange={handleInputChange}
                                            disabled={!formData.company}
                                        >
                                            <option value="">Select Location (Optional)</option>
                                            {filteredLocations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' : 'Optional - Department can span multiple locations'}
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Department Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter department name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.name}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Department ID Prefix</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="department_id_prefix"
                                            value={formData.department_id_prefix}
                                            onChange={handleInputChange}
                                            placeholder="Enter department ID prefix"
                                        />
                                        <Form.Text className="text-muted">
                                            Used for generating employee IDs
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Parent Department</Form.Label>
                                <Form.Select
                                    name="parent_department"
                                    value={formData.parent_department}
                                    onChange={handleInputChange}
                                    disabled={!formData.company}
                                >
                                    <option value="">Select Parent Department (Optional)</option>
                                    {getParentDepartmentOptions().map(dept => (
                                        <option key={dept.id} value={dept.id}>
                                            {dept.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    {!formData.company ? 'Select a company first' : 'Optional - Creates department hierarchy'}
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter department description (optional)"
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Department Types</Form.Label>
                                {filteredDepartmentTypes.length > 0 ? (
                                    <div className="row">
                                        {filteredDepartmentTypes.map(type => (
                                            <div key={type.id} className="col-md-6 col-lg-4 mb-2">
                                                <Form.Check
                                                    type="checkbox"
                                                    id={`dept-type-edit-${type.id}`}
                                                    value={type.id}
                                                    checked={formData.department_type.includes(type.id)}
                                                    onChange={handleDepartmentTypeChange}
                                                    label={type.department_type}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="alert alert-info">
                                        {!formData.company
                                            ? 'Select a company first to see available department types'
                                            : 'No department types available for this company. Please create department types first.'
                                        }
                                    </div>
                                )}
                                <Form.Text className="text-muted">
                                    Select one or more types that describe this department
                                </Form.Text>
                            </Form.Group>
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
                                    Update Department
                                </>
                            )}
                        </Button>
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
                        {selectedDepartment && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this department? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:buildings-3-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedDepartment.name}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedDepartment.company_name} • {selectedDepartment.location_name || 'No location'}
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
                                    Delete Department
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
                            Bulk Employee Assignment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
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
                                    <div className="d-flex justify-content-between align-items-center">
                                        <span>
                                            <strong>Selected:</strong> {bulkSelectedEmployees.length} employees
                                            {bulkSelectedEmployees.length > 0 && (
                                                <span className="ms-2">
                                                    | <strong>Assigned:</strong> {Object.keys(bulkEmployeeAssignments).length} departments
                                                </span>
                                            )}
                                        </span>
                                        {filteredBulkEmployees.length > 0 && (
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                onClick={() => {
                                                    if (bulkSelectedEmployees.length === filteredBulkEmployees.length) {
                                                        setBulkSelectedEmployees([]);
                                                        setBulkEmployeeAssignments({});
                                                    } else {
                                                        setBulkSelectedEmployees(filteredBulkEmployees.map(emp => emp.employee_id));
                                                    }
                                                }}
                                            >
                                                {bulkSelectedEmployees.length === filteredBulkEmployees.length ? 'Deselect All' : 'Select All'}
                                            </Button>
                                        )}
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
                                    <div className="table-responsive">
                                        <table className="table table-hover table-sm align-middle">
                                            <thead className="table-light">
                                                <tr>
                                                    <th style={{ width: '40px' }}>Select</th>
                                                    <th>Employee ID</th>
                                                    <th>Name</th>
                                                    <th>Current Department</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '250px' }}>Assign to Department</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredBulkEmployees.map((employee) => {
                                                    const firstName = employee.employee_first_name || '';
                                                    const lastName = employee.employee_last_name || '';
                                                    const employeeId = employee.employee_id || '';
                                                    const status = employee.employee_status || 'Active';
                                                    const currentDepartment = employee.employee_department_name || '';

                                                    const isSelected = bulkSelectedEmployees.includes(employeeId);
                                                    const assignedDeptId = bulkEmployeeAssignments[employeeId];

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
                                                                    <span>{firstName} {lastName}</span>
                                                                </div>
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
                                                                <Form.Select
                                                                    size="sm"
                                                                    value={assignedDeptId || ''}
                                                                    onChange={(e) => handleBulkDepartmentAssignment(employeeId, e.target.value)}
                                                                    disabled={!isSelected}
                                                                >
                                                                    <option value="">Select Department</option>
                                                                    {departments
                                                                        .filter(dept => dept.company == selectedCompanyForBulk)
                                                                        .map(dept => (
                                                                            <option key={dept.id} value={dept.id}>
                                                                                {dept.name} ({dept.location_name || 'No location'})
                                                                            </option>
                                                                        ))
                                                                    }
                                                                </Form.Select>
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

                <Modal show={bulkDepartments} onHide={() => setBulkDepartments(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-square-broken" className="me-2" />
                            Bulk Add Departments
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                        <Form>
                            {/* Common Settings */}
                            <Card className="mb-4">
                                <CardHeader>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <h6 className="mb-0">Common Settings</h6>
                                        <small className="text-muted">Applied to all departments</small>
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
                                                <Form.Label>Location</Form.Label>
                                                <Form.Select
                                                    name="location"
                                                    value={commonData.location}
                                                    onChange={handleCommonDataChange}
                                                    disabled={!commonData.company}
                                                >
                                                    <option value="">Select Location (Optional)</option>
                                                    {getBulkFilteredLocations().map(location => (
                                                        <option key={location.id} value={location.id}>
                                                            {location.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                <Form.Text className="text-muted">
                                                    {!commonData.company ? 'Select a company first' : 'Applied to all departments'}
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Parent Department</Form.Label>
                                                <Form.Select
                                                    name="parent_department"
                                                    value={commonData.parent_department}
                                                    onChange={handleCommonDataChange}
                                                    disabled={!commonData.company}
                                                >
                                                    <option value="">Select Parent Department (Optional)</option>
                                                    {getBulkParentDepartmentOptions().map(dept => (
                                                        <option key={dept.id} value={dept.id}>
                                                            {dept.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                <Form.Text className="text-muted">
                                                    {!commonData.company ? 'Select a company first' : 'Creates hierarchy for all departments'}
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Department Types</Form.Label>
                                                {getBulkFilteredDepartmentTypes().length > 0 ? (
                                                    <div className="d-flex flex-wrap gap-2">
                                                        {getBulkFilteredDepartmentTypes().map(type => (
                                                            <Form.Check
                                                                key={type.id}
                                                                type="checkbox"
                                                                id={`bulk-dept-type-${type.id}`}
                                                                value={type.id}
                                                                checked={commonData.department_type.includes(type.id)}
                                                                onChange={handleBulkDepartmentTypeChange}
                                                                label={type.department_type}
                                                                className="me-3"
                                                            />
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="text-muted">
                                                        {!commonData.company
                                                            ? 'Select a company first'
                                                            : 'No department types available'
                                                        }
                                                    </div>
                                                )}
                                                <Form.Text className="text-muted">
                                                    Applied to all departments
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </CardBody>
                            </Card>

                            {/* Department Input Section */}
                            <Card>
                                <CardHeader>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <h6 className="mb-0">Department Details</h6>
                                        <div className="d-flex gap-2">
                                            <Button
                                                variant="outline-info"
                                                size="sm"
                                                onClick={exportTemplate}
                                            >
                                                <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                Template
                                            </Button>
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                onClick={toggleInputMode}
                                            >
                                                <IconifyIcon icon={`solar:${inputMode === 'individual' ? 'list-broken' : 'widget-broken'}`} className="me-1" />
                                                {inputMode === 'individual' ? 'Bulk Text' : 'Individual'}
                                            </Button>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardBody>
                                    {inputMode === 'individual' ? (
                                        <div>
                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <span className="text-muted">
                                                    Adding {bulkDepartments.length} department{bulkDepartments.length !== 1 ? 's' : ''}
                                                </span>
                                                <Button
                                                    variant="outline-success"
                                                    size="sm"
                                                    onClick={addDepartmentRow}
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Add Row
                                                </Button>
                                            </div>

                                            {Array.isArray(bulkDepartments) && bulkDepartments.map((dept, index) => (
                                                <div key={index} className="border rounded p-3 mb-3 position-relative">
                                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                                        <Badge bg="primary" className="fs-12">
                                                            Department {index + 1}
                                                        </Badge>
                                                        {bulkDepartments.length > 1 && (
                                                            <Button
                                                                variant="outline-danger"
                                                                size="sm"
                                                                onClick={() => removeDepartmentRow(index)}
                                                            >
                                                                <IconifyIcon icon="solar:close-circle-broken" />
                                                            </Button>
                                                        )}
                                                    </div>

                                                    <Row>
                                                        <Col md={4}>
                                                            <Form.Group className="mb-3">
                                                                <Form.Label>
                                                                    Department Name <span className="text-danger">*</span>
                                                                </Form.Label>
                                                                <Form.Control
                                                                    type="text"
                                                                    value={dept.name}
                                                                    onChange={(e) => handleDepartmentChange(index, 'name', e.target.value)}
                                                                    placeholder="Enter department name"
                                                                    isInvalid={!!bulkErrors[`${index}_name`]}
                                                                />
                                                                <Form.Control.Feedback type="invalid">
                                                                    {bulkErrors[`${index}_name`]}
                                                                </Form.Control.Feedback>
                                                            </Form.Group>
                                                        </Col>
                                                        <Col md={5}>
                                                            <Form.Group className="mb-3">
                                                                <Form.Label>Description</Form.Label>
                                                                <Form.Control
                                                                    type="text"
                                                                    value={dept.description}
                                                                    onChange={(e) => handleDepartmentChange(index, 'description', e.target.value)}
                                                                    placeholder="Enter description (optional)"
                                                                />
                                                            </Form.Group>
                                                        </Col>
                                                        <Col md={3}>
                                                            <Form.Group className="mb-3">
                                                                <Form.Label>ID Prefix</Form.Label>
                                                                <Form.Control
                                                                    type="text"
                                                                    value={dept.department_id_prefix}
                                                                    onChange={(e) => handleDepartmentChange(index, 'department_id_prefix', e.target.value)}
                                                                    placeholder="ID prefix"
                                                                />
                                                            </Form.Group>
                                                        </Col>
                                                    </Row>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div>
                                            <div className="mb-3">
                                                <Alert variant="info" className="mb-3">
                                                    <h6 className="alert-heading">Bulk Text Input Format</h6>
                                                    <p className="mb-0">
                                                        Enter one department per line in the format: 
                                                        <code className="ms-1">Department Name, Description, ID Prefix</code>
                                                    </p>
                                                    <small className="text-muted">
                                                        Description and ID Prefix are optional. If not provided, defaults will be used.
                                                    </small>
                                                </Alert>
                                            </div>

                                            <Form.Group className="mb-3">
                                                <Form.Label>Department Data</Form.Label>
                                                <Form.Control
                                                    as="textarea"
                                                    rows={12}
                                                    value={textareaInput}
                                                    onChange={handleTextareaInputChange}
                                                    placeholder={`Human Resources, Manages employee relations and policies, HR
                Information Technology, Handles technical infrastructure, IT
                Finance, Manages financial operations, FIN
                Marketing, Handles marketing and promotions, MKT`}
                                                />
                                                <Form.Text className="text-muted">
                                                    {textareaInput.split('\n').filter(line => line.trim()).length} department{textareaInput.split('\n').filter(line => line.trim()).length !== 1 ? 's' : ''} detected
                                                </Form.Text>
                                            </Form.Group>

                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                onClick={parseTextareaInput}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Parse & Preview
                                            </Button>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>

                            {/* Summary */}
                            <div className="mt-4 p-3 bg-light rounded">
                                <h6>Summary</h6>
                                <Row>
                                    <Col md={4}>
                                        <small className="text-muted">
                                            <strong>Company:</strong> {commonData.company ? companies.find(c => c.id == commonData.company)?.name : 'Not selected'}
                                        </small>
                                    </Col>
                                    <Col md={4}>
                                        <small className="text-muted">
                                            <strong>Location:</strong> {commonData.location ? getBulkFilteredLocations().find(l => l.id == commonData.location)?.name : 'Not set'}
                                        </small>
                                    </Col>
                                    <Col md={4}>
                                        <small className="text-muted">
                                            <strong>Departments:</strong> {bulkDepartments.length}
                                        </small>
                                    </Col>
                                </Row>
                            </div>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowBulkAddModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleBulkSubmit}
                            disabled={bulkSubmitLoading || !commonData.company || bulkDepartments.length === 0}
                        >
                            {bulkSubmitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating {bulkDepartments.length} departments...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create {bulkDepartments.length} Department{bulkDepartments.length !== 1 ? 's' : ''}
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

                    .manager-employee-list {
                        max-height: 400px;
                        overflow-y: auto;
                    }

                    .transition {
                        transition: all 0.2s ease;
                    }

                    .cursor-pointer {
                        cursor: pointer;
                    }

                    .hierarchy-tree {
                        max-height: 400px;
                        overflow-y: auto;
                    }

                    .hierarchy-item {
                        margin-bottom: 8px;
                    }

                    .hierarchy-children {
                        border-left: 2px solid #e9ecef;
                        margin-left: 10px;
                        padding-left: 10px;
                    }

                    .level-0 .hierarchy-children {
                        border-left-color: #0d6efd;
                    }

                    .level-1 .hierarchy-children {
                        border-left-color: #20c997;
                    }

                    .level-2 .hierarchy-children {
                        border-left-color: #ffc107;
                    }

                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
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
                            .hierarchy-tree-container {
        background: #f8f9fa;
        border-radius: 8px;
        padding: 1rem;
    }
    
    .hierarchy-tree {
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        line-height: 1.5;
    }
    
    .hierarchy-node {
        position: relative;
        margin-bottom: 8px;
    }
    
    .tree-lines {
        position: absolute;
        left: 0;
        top: 0;
        height: 100%;
        pointer-events: none;
    }
    
    .tree-line {
        display: inline-block;
        position: relative;
        width: 20px;
        height: 24px;
    }
    
    .tree-line.vertical::before {
        content: '';
        position: absolute;
        left: 10px;
        top: 0;
        bottom: 0;
        width: 1px;
        background: #dee2e6;
    }
    
    .tree-line.tee::before {
        content: '';
        position: absolute;
        left: 10px;
        top: 0;
        bottom: 0;
        width: 1px;
        background: #dee2e6;
    }
    
    .tree-line.tee::after {
        content: '';
        position: absolute;
        left: 10px;
        top: 12px;
        width: 10px;
        height: 1px;
        background: #dee2e6;
    }
    
    .tree-line.corner::before {
        content: '';
        position: absolute;
        left: 10px;
        top: 0;
        height: 12px;
        width: 1px;
        background: #dee2e6;
    }
    
    .tree-line.corner::after {
        content: '';
        position: absolute;
        left: 10px;
        top: 12px;
        width: 10px;
        height: 1px;
        background: #dee2e6;
    }
    
    .department-node {
        margin-left: calc(var(--tree-level, 0) * 20px + 20px);
        position: relative;
        z-index: 1;
    }
    
    .node-content {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        padding: 8px 12px;
        background: white;
        border: 1px solid #e9ecef;
        border-radius: 6px;
        transition: all 0.2s ease;
    }
    
    .department-node.current .node-content {
        background: #e7f3ff;
        border-color: #0d6efd;
        box-shadow: 0 2px 8px rgba(13, 110, 253, 0.15);
    }
    
    .node-content:hover {
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        transform: translateY(-1px);
    }
    
    .node-icon {
        margin-top: 2px;
        font-size: 16px;
    }
    
    .node-info {
        flex: 1;
        min-width: 0;
    }
    
    .node-title {
        display: flex;
        align-items: center;
        margin-bottom: 4px;
    }
    
    .department-name {
        font-weight: 500;
        font-size: 14px;
        color: #495057;
    }
    
    .node-details {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        font-size: 12px;
        color: #6c757d;
    }
    
    .detail-item {
        display: flex;
        align-items: center;
        white-space: nowrap;
    }
    
    .hierarchy-legend {
        border-bottom: 1px solid #dee2e6;
        padding-bottom: 8px;
    }
    
    .hierarchy-stats {
        border-top: 1px solid #dee2e6;
        margin-top: 12px;
    }
    
    /* Responsive tree */
    @media (max-width: 768px) {
        .tree-line {
            width: 15px;
        }
        
        .department-node {
            margin-left: calc(var(--tree-level, 0) * 15px + 15px);
        }
        
        .node-details {
            flex-direction: column;
            gap: 4px;
        }
    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default CompanyDepartmentManagementPage;