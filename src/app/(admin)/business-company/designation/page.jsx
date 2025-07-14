'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const DesignationManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    const [designations, setDesignations] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [levelFilter, setLevelFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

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

    // Form states
    const [selectedDesignation, setSelectedDesignation] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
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
    }), [permissions, isSuperUser]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading designations...');
            fetchDesignations();
            fetchCompanies();
            fetchDepartments();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // Filter departments when company changes
    useEffect(() => {
        if (formData.company) {
            const companyDepartments = departments.filter(dept => dept.company == formData.company);
            setFilteredDepartments(companyDepartments);
        } else {
            setFilteredDepartments([]);
        }
    }, [formData.company, departments]);

    // API Functions
    const fetchDesignations = async () => {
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
            console.error('Error fetching designations:', error);
            showAlert('Failed to fetch designations', 'danger');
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

    const fetchDepartments = async () => {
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
            console.error('Error fetching departments:', error);
        }
    };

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

    const fetchDesignationAnalysis = async () => {
        setAnalysisLoading(true);
        try {
            const totalDesignations = designations.length;
            
            // Group by level
            const byLevel = designations.reduce((acc, des) => {
                const level = getDesignationLevel(des);
                acc[level] = (acc[level] || 0) + 1;
                return acc;
            }, {});
            
            // Group by company
            const byCompany = designations.reduce((acc, des) => {
                const company = des.company_name || 'Unknown';
                acc[company] = (acc[company] || 0) + 1;
                return acc;
            }, {});
            
            // Group by department
            const byDepartment = designations.reduce((acc, des) => {
                const dept = des.department_name || 'Company-wide';
                acc[dept] = (acc[dept] || 0) + 1;
                return acc;
            }, {});
            
            // Create hierarchy tree structure
            const hierarchyTree = createDesignationHierarchy(designations);
            
            // Create flat hierarchy data sorted by weight for linear view
            const hierarchyData = designations
                .sort((a, b) => (b.designation_weight || 0) - (a.designation_weight || 0))
                .map(des => ({
                    ...des,
                    level: getDesignationLevel(des),
                    employeeCount: 0 // This would come from API in real implementation
                }));
            
            setAnalysisData({
                totalDesignations,
                designationsByLevel: byLevel,
                designationsByCompany: byCompany,
                designationsByDepartment: byDepartment,
                hierarchyData,
                hierarchyTree // New tree structure
            });
        } catch (error) {
            console.error('Error fetching designation analysis:', error);
            showAlert('Failed to load designation analysis', 'danger');
        } finally {
            setAnalysisLoading(false);
        }
    };

    // Helper Functions
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetForm = () => {
        setFormData({
            company: '',
            department: '',
            title: '',
            description: '',
            designation_weight: 0,
            is_management: false,
            is_executive: false
        });
        setFormErrors({});
        setSelectedDesignation(null);
        setFilteredDepartments([]);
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

        // Clear department when company changes
        if (name === 'company') {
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
            console.error('Error fetching employees for company:', error);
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
            console.error('Error fetching employees for bulk assignment:', error);
            setBulkEmployeesData([]);
        } finally {
            setBulkAssignmentLoading(false);
        }
    };

    const fetchDesignationEmployees = async (designationId) => {
        try {
            setLoadingDesignationEmployees(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/${designationId}/get-employees-desgignation/`, {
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
            console.error('Error fetching designation employees:', error);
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
        setShowAssignModal(true);

        const promises = [
            fetchDesignationEmployees(designation.id)
        ];

        if (designation.company) {
            promises.push(fetchEmployeesForCompany(designation.company));
        }

        await Promise.all(promises);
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

    const filteredEmployeesForAssignment = useMemo(() => {
        if (!selectedDesignationForAssign || employees.length === 0) {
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
            const designationCompany = selectedDesignationForAssign.company;
            const matchesCompany = employeeCompany === designationCompany;

            return matchesSearch && matchesStatus && matchesCompany;
        });
    }, [employees, employeeSearchTerm, employeeStatusFilter, selectedDesignationForAssign]);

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
        const departmentNames = [...new Set(designations.map(des => des.department_name).filter(Boolean))];
        const levels = ['Executive', 'Management', 'Staff'];
        return { companyNames, departmentNames, levels };
    }, [designations]);

    // Filter and search
    const filteredDesignations = useMemo(() => {
        return designations.filter(designation => {
            const matchesSearch = searchTerm === '' ||
                designation.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                designation.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                designation.department_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                designation.description?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || designation.company_name === companyFilter;
            const matchesDepartment = departmentFilter === '' || designation.department_name === departmentFilter;

            const level = getDesignationLevel(designation);
            const matchesLevel = levelFilter === '' || level === levelFilter;

            return matchesSearch && matchesCompany && matchesDepartment && matchesLevel;
        });
    }, [designations, searchTerm, companyFilter, departmentFilter, levelFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredDesignations.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentDesignations = filteredDesignations.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, departmentFilter, levelFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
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
                                            <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Designation
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={3}>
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
                                            onChange={(e) => setCompanyFilter(e.target.value)}
                                        >
                                            <option value="">All Companies</option>
                                            {filterOptions.companyNames.map(company => (
                                                <option key={company} value={company}>{company}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={departmentFilter}
                                            onChange={(e) => setDepartmentFilter(e.target.value)}
                                        >
                                            <option value="">All Departments</option>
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
                                    <Col md={3}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !departmentFilter && !levelFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || departmentFilter || levelFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredDesignations.length} of {designations.length} designations
                                            {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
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
                                                    <th>Department</th>
                                                    <th>Level</th>
                                                    <th>Weight</th>
                                                    <th>Description</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentDesignations.map((designation, idx) => (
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
                                                        <td>
                                                            <span className="text-muted">
                                                                {designation.department_name || 'Not assigned'}
                                                            </span>
                                                        </td>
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

                                                                {uiPermissions.canView && (
                                                                    <Button variant="info" size="sm" onClick={handleAnalysisClick} className="me-2">
                                                                        <IconifyIcon icon="solar:chart-2-broken" className="me-1" />
                                                                        Analysis & Hierarchy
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredDesignations.length)} of {filteredDesignations.length} designations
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
                                        <Form.Label>Department</Form.Label>
                                        <Form.Select
                                            name="department"
                                            value={formData.department}
                                            onChange={handleInputChange}
                                            disabled={!formData.company}
                                        >
                                            <option value="">Select Department (Optional)</option>
                                            {filteredDepartments.map(department => (
                                                <option key={department.id} value={department.id}>
                                                    {department.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' : 'Optional - Can be company-wide designation'}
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
                                        <Form.Label>Department</Form.Label>
                                        <Form.Select
                                            name="department"
                                            value={formData.department}
                                            onChange={handleInputChange}
                                            disabled={!formData.company}
                                        >
                                            <option value="">Select Department (Optional)</option>
                                            {filteredDepartments.map(department => (
                                                <option key={department.id} value={department.id}>
                                                    {department.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            {!formData.company ? 'Select a company first' : 'Optional - Can be company-wide designation'}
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
                            <Card className="mb-3">
                                <CardHeader>
                                    <h6 className="mb-0">Current Employees with {selectedDesignationForAssign?.title} ({designationEmployees.length})</h6>
                                </CardHeader>
                                <CardBody>
                                    <div className="table-responsive">
                                        <table className="table table-sm">
                                            <thead className="table-success">
                                                <tr>
                                                    <th>Employee ID</th>
                                                    <th>Name</th>
                                                    <th>Department</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {designationEmployees.map((emp, idx) => (
                                                    <tr key={idx}>
                                                        <td>
                                                            <span className="font-monospace">{emp.employee_id}</span>
                                                        </td>
                                                        <td>{emp.full_name}</td>
                                                        <td>{emp.department || 'Not assigned'}</td>
                                                        <td>
                                                            <Badge bg={emp.status === 'Active' ? 'success' : 'secondary'} className="fs-11">
                                                                {emp.status}
                                                            </Badge>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardBody>
                            </Card>
                        )}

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
                                            const firstName = employee.employee_first_name || '';
                                            const lastName = employee.employee_last_name || '';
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
                                                            <span>{firstName} {lastName}</span>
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
                                                    | <strong>Assigned:</strong> {Object.keys(bulkEmployeeAssignments).length} designations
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
                                                    <th>Current Designation</th>
                                                    <th>Department</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '250px' }}>Assign to Designation</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredBulkEmployees.map((employee) => {
                                                    const firstName = employee.employee_first_name || '';
                                                    const lastName = employee.employee_last_name || '';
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
                                                                    <span>{firstName} {lastName}</span>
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
                                                                <Form.Select
                                                                    size="sm"
                                                                    value={assignedDesignationId || ''}
                                                                    onChange={(e) => handleBulkDesignationAssignment(employeeId, e.target.value)}
                                                                    disabled={!isSelected}
                                                                >
                                                                    <option value="">Select Designation</option>
                                                                    {designations
                                                                        .filter(desig => desig.company == selectedCompanyForBulk)
                                                                        .map(desig => (
                                                                            <option key={desig.id} value={desig.id}>
                                                                                {desig.title} ({desig.department_name || 'Company-wide'})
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
                                    <CardHeader>
                                        <h6 className="mb-0">Employees with this Designation</h6>
                                    </CardHeader>
                                    <CardBody>
                                        {/* This would be populated when view modal opens */}
                                        <div className="text-center py-3">
                                            <Button
                                                variant="outline-primary"
                                                onClick={() => {
                                                    setShowViewModal(false);
                                                    handleAssignClick(selectedDesignation);
                                                }}
                                            >
                                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                                View/Assign Employees
                                            </Button>
                                        </div>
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

                <Modal show={showAnalysisModal} onHide={() => setShowAnalysisModal(false)} size="xl" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                        Designation Analysis & Hierarchy
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                    {analysisLoading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <p className="text-muted mt-2">Loading analysis data...</p>
                        </div>
                    ) : (
                        <div>
                            {/* Summary Cards */}
                            <Row className="mb-4">
                                <Col lg={3} md={6}>
                                    <Card className="bg-primary bg-opacity-10 border-0">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:user-id-broken" className="fs-36 text-primary mb-2" />
                                            <h4 className="mb-1">{analysisData.totalDesignations}</h4>
                                            <p className="text-muted mb-0">Total Designations</p>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col lg={3} md={6}>
                                    <Card className="bg-danger bg-opacity-10 border-0">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:crown-broken" className="fs-36 text-danger mb-2" />
                                            <h4 className="mb-1">{analysisData.designationsByLevel.Executive || 0}</h4>
                                            <p className="text-muted mb-0">Executive Level</p>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col lg={3} md={6}>
                                    <Card className="bg-warning bg-opacity-10 border-0">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-36 text-warning mb-2" />
                                            <h4 className="mb-1">{analysisData.designationsByLevel.Management || 0}</h4>
                                            <p className="text-muted mb-0">Management Level</p>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col lg={3} md={6}>
                                    <Card className="bg-info bg-opacity-10 border-0">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:user-broken" className="fs-36 text-info mb-2" />
                                            <h4 className="mb-1">{analysisData.designationsByLevel.Staff || 0}</h4>
                                            <p className="text-muted mb-0">Staff Level</p>
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>

                            {/* Analysis Charts */}
                            <Row className="mb-4">
                                <Col lg={6}>
                                    <Card>
                                        <CardHeader>
                                            <h6 className="mb-0">Designations by Company</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="table-responsive">
                                                <table className="table table-sm">
                                                    <thead>
                                                        <tr>
                                                            <th>Company</th>
                                                            <th className="text-end">Count</th>
                                                            <th className="text-end">Percentage</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {Object.entries(analysisData.designationsByCompany).map(([company, count]) => (
                                                            <tr key={company}>
                                                                <td>{company}</td>
                                                                <td className="text-end">
                                                                    <Badge bg="primary">{count}</Badge>
                                                                </td>
                                                                <td className="text-end">
                                                                    {((count / analysisData.totalDesignations) * 100).toFixed(1)}%
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col lg={6}>
                                    <Card>
                                        <CardHeader>
                                            <h6 className="mb-0">Designations by Department</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="table-responsive">
                                                <table className="table table-sm">
                                                    <thead>
                                                        <tr>
                                                            <th>Department</th>
                                                            <th className="text-end">Count</th>
                                                            <th className="text-end">Percentage</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {Object.entries(analysisData.designationsByDepartment)
                                                            .sort(([,a], [,b]) => b - a)
                                                            .slice(0, 10)
                                                            .map(([dept, count]) => (
                                                            <tr key={dept}>
                                                                <td>{dept}</td>
                                                                <td className="text-end">
                                                                    <Badge bg="info">{count}</Badge>
                                                                </td>
                                                                <td className="text-end">
                                                                    {((count / analysisData.totalDesignations) * 100).toFixed(1)}%
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>

                            {/* Designation Hierarchy */}
                            <Card>
                                <CardHeader>
                                    <h6 className="mb-0">
                                        <IconifyIcon icon="solar:hierarchy-broken" className="me-2" />
                                        Designation Hierarchy (Sorted by Weight)
                                    </h6>
                                </CardHeader>
                                <CardBody>
                                    <div className="hierarchy-container">
                                        {analysisData.hierarchyData.map((designation, index) => (
                                            <div key={designation.id} className="hierarchy-item mb-3">
                                                <div className="d-flex align-items-center">
                                                    {/* Hierarchy Level Indicator */}
                                                    <div className="hierarchy-level me-3">
                                                        <div className="hierarchy-number">
                                                            {index + 1}
                                                        </div>
                                                        {index < analysisData.hierarchyData.length - 1 && (
                                                            <div className="hierarchy-line"></div>
                                                        )}
                                                    </div>
                                                    
                                                    {/* Designation Card */}
                                                    <Card className="flex-grow-1 mb-0 shadow-sm">
                                                        <CardBody className="py-3">
                                                            <Row className="align-items-center">
                                                                <Col md={4}>
                                                                    <div className="d-flex align-items-center">
                                                                        <div className={`avatar-sm bg-${designation.is_executive ? 'danger' : designation.is_management ? 'warning' : 'info'} bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3`}>
                                                                            <IconifyIcon 
                                                                                icon={designation.is_executive ? "solar:crown-broken" : designation.is_management ? "solar:users-group-rounded-broken" : "solar:user-broken"} 
                                                                                className={`text-${designation.is_executive ? 'danger' : designation.is_management ? 'warning' : 'info'} fs-18`} 
                                                                            />
                                                                        </div>
                                                                        <div>
                                                                            <h6 className="mb-1">{designation.title}</h6>
                                                                            <small className="text-muted">{designation.company_name}</small>
                                                                        </div>
                                                                    </div>
                                                                </Col>
                                                                <Col md={2}>
                                                                    <Badge bg="secondary" className="fs-11">
                                                                        Weight: {designation.designation_weight || 0}
                                                                    </Badge>
                                                                </Col>
                                                                <Col md={2}>
                                                                    <span className={`badge ${getLevelBadgeClass(designation)} fs-11`}>
                                                                        {designation.level}
                                                                    </span>
                                                                </Col>
                                                                <Col md={2}>
                                                                    <small className="text-muted">
                                                                        {designation.department_name || 'Company-wide'}
                                                                    </small>
                                                                </Col>
                                                                <Col md={2} className="text-end">
                                                                    <Button
                                                                        variant="outline-primary"
                                                                        size="sm"
                                                                        onClick={() => {
                                                                            setShowAnalysisModal(false);
                                                                            handleViewClick(designation);
                                                                        }}
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" className="fs-14" />
                                                                    </Button>
                                                                </Col>
                                                            </Row>
                                                        </CardBody>
                                                    </Card>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardBody>
                            </Card>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowAnalysisModal(false)}>
                        Close
                    </Button>
                    <Button 
                        variant="primary" 
                        onClick={() => window.print()}
                        disabled={analysisLoading}
                    >
                        <IconifyIcon icon="solar:printer-broken" className="me-1" />
                        Print Report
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