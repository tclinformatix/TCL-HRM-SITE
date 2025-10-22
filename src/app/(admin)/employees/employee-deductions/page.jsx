'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const EmployeeDeductionPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [deductions, setDeductions] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [deductionTypes, setDeductionTypes] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('active');
    const [companyFilter, setCompanyFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Updated states for bulk upload
    const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
    const [bulkFile, setBulkFile] = useState(null);
    const [bulkResults, setBulkResults] = useState(null);
    const [bulkLoading, setBulkLoading] = useState(false);
    const [downloadingTemplate, setDownloadingTemplate] = useState(false);
    const [selectedCompanyForBulk, setSelectedCompanyForBulk] = useState('');

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showBulkAddModal, setShowBulkAddModal] = useState(false);
    const [bulkFormCompany, setBulkFormCompany] = useState('');


    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
    const [showCreateEmployeeDropdown, setShowCreateEmployeeDropdown] = useState(false);
    const [showEditEmployeeDropdown, setShowEditEmployeeDropdown] = useState(false);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [createEmployeeSearchTerm, setCreateEmployeeSearchTerm] = useState('');
    const [editEmployeeSearchTerm, setEditEmployeeSearchTerm] = useState('');

    const [bulkFormData, setBulkFormData] = useState([{
        employee: '',
        deduction_type: '',
        amount: '',
        effective_from: new Date().toISOString().split('T')[0],
        effective_to: '',
        is_active: true,
        remarks: ''
    }]);

    // Form states
    const [selectedDeduction, setSelectedDeduction] = useState(null);
    const [formData, setFormData] = useState({
        company: '', // Add this line
        employee: '',
        deduction_type: '',
        amount: '',
        effective_from: new Date().toISOString().split('T')[0],
        effective_to: '',
        is_active: true,
        remarks: ''
    });

    const [bulkData, setBulkData] = useState({
        employees: [],
        deduction_type: '',
        amount: '',
        effective_from: new Date().toISOString().split('T')[0],
        effective_to: '',
        is_active: true,
        remarks: ''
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
    } = usePagePermissions('employee-deductions', [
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

    const fetchDeductionTypes = useCallback(async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-deductions/deduction-types/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDeductionTypes(data);
            }
        } catch (error) {
            // console.error('Error fetching deduction types:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchDeductions = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-deductions/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDeductions(data);
            } else {
                throw new Error('Failed to fetch employee deductions');
            }
        } catch (error) {
            // console.error('Error fetching deductions:', error);
            showAlert('Failed to fetch employee deductions', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchRelatedData = useCallback(async () => {
        try {
            // Fetch companies first
            const companiesResponse = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (companiesResponse.ok) {
                const companiesData = await companiesResponse.json();
                setCompanies(companiesData);
            }

            // Fetch employees
            const employeesResponse = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (employeesResponse.ok) {
                const employeesData = await employeesResponse.json();
                setEmployees(employeesData.filter(emp => emp.employee_status === 'Active'));
            }
        } catch (error) {
            // console.error('Error fetching related data:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                await fetchRelatedData(); // Wait for related data to load first
                await fetchDeductions(); // Then load deductions (for deduction page)
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchRelatedData, fetchDeductions]);

    useEffect(() => {
        if (companyFilter) {
            fetchDeductionTypes(companyFilter);
        }
    }, [companyFilter, fetchDeductionTypes]);

    useEffect(() => {
        if (bulkFormCompany) {
            fetchDeductionTypes(bulkFormCompany);
            // Clear all employee and deduction type selections when company changes
            setBulkFormData(prev => prev.map(item => ({
                ...item,
                employee: '',
                deduction_type: ''
            })));
        }
    }, [bulkFormCompany, fetchDeductionTypes]);

    useEffect(() => {
        if (formData.company) {
            fetchDeductionTypes(formData.company);
        }
    }, [formData.company, fetchDeductionTypes]);

    useEffect(() => {
        if (formData.company && showEditModal) {
            fetchDeductionTypes(formData.company);
        }
    }, [formData.company, showEditModal, fetchDeductionTypes]);

    const createDeduction = async (deductionData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-deductions/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(deductionData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create deduction');
        }

        return response.json();
    };

    const updateDeduction = async (id, deductionData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-deductions/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(deductionData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update deduction');
        }

        return response.json();
    };

    const deleteDeduction = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-deductions/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete deduction');
        }
    };

    const bulkCreateDeductions = async (deductionsData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-deductions/bulk-create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ deductions: deductionsData }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to bulk create deductions');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const getSelectedDeductionType = () => {
        return deductionTypes.find(type => type.id.toString() === formData.deduction_type);
    };

    const getBulkSelectedDeductionType = (deductionTypeId) => {
        return deductionTypes.find(type => type.id.toString() === deductionTypeId);
    };

    const handleBulkInputChange = (index, field, value) => {
        setBulkFormData(prev => prev.map((item, i) =>
            i === index ? { ...item, [field]: value } : item
        ));
    };

    const addBulkRow = () => {
        setBulkFormData(prev => [...prev, {
            employee: '',
            deduction_type: '',
            amount: '',
            effective_from: new Date().toISOString().split('T')[0],
            effective_to: '',
            is_active: true,
            remarks: ''
        }]);
    };

    const removeBulkRow = (index) => {
        if (bulkFormData.length > 1) {
            setBulkFormData(prev => prev.filter((_, i) => i !== index));
        }
    };



    const getEmployeeName = (employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId || emp.employee_id.toString() === employeeId.toString());
        return employee ? `${employee.employee_first_name} ${employee.employee_last_name} (${employee.employee_id})` : employeeId || '';
    };

    const handleEmployeeSelect = (employeeId, type) => {
        if (type === 'filter') {
            setEmployeeFilter(employeeId);
            setEmployeeSearchTerm('');
            setShowEmployeeDropdown(false);
        } else if (type === 'create') {
            setFormData(prev => ({ ...prev, employee: employeeId }));
            setCreateEmployeeSearchTerm('');
            setShowCreateEmployeeDropdown(false);
        } else if (type === 'edit') {
            setFormData(prev => ({ ...prev, employee: employeeId }));
            setEditEmployeeSearchTerm('');
            setShowEditEmployeeDropdown(false);
        }
    };

    const getFilteredEmployees = (searchTerm) => {
        if (!searchTerm.trim()) return employees;
        const searchLower = searchTerm.toLowerCase();
        return employees.filter(employee =>
            `${employee.employee_first_name} ${employee.employee_last_name}`.toLowerCase().includes(searchLower) ||
            employee.employee_id.toLowerCase().includes(searchLower)
        );
    };

    // Bulk upload functions
    const handleBulkUploadClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to add deductions', 'warning');
            return;
        }
        setShowBulkUploadModal(true);
        setSelectedCompanyForBulk('');
        setBulkFile(null);
        setBulkResults(null);
    };

    const handleBulkUploadModalClose = () => {
        setShowBulkUploadModal(false);
        setBulkFile(null);
        setBulkResults(null);
        setSelectedCompanyForBulk('');
        if (bulkResults && bulkResults.success) {
            fetchDeductions(); // Refresh the main list
        }
    };

    const handleCompanyChangeForBulk = (e) => {
        setSelectedCompanyForBulk(e.target.value);
        setBulkFile(null);
        setBulkResults(null);
    };

    const handleDownloadTemplate = async () => {
        if (!selectedCompanyForBulk) {
            showAlert('Please select a company first', 'warning');
            return;
        }

        setDownloadingTemplate(true);
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-deductions/download-template/?company_pk=${selectedCompanyForBulk}`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (response.ok) {
                const blob = await response.blob();
                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = 'deduction_template.xlsx';

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="(.+)"/);
                    if (filenameMatch) {
                        filename = filenameMatch[1];
                    }
                }

                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);

                showAlert('Template downloaded successfully!', 'success');
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to download template');
            }
        } catch (error) {
            showAlert(`Error downloading template: ${error.message}`, 'danger');
        } finally {
            setDownloadingTemplate(false);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) {
            setBulkFile(null);
            return;
        }

        if (!selectedCompanyForBulk) {
            showAlert('Please select a company first', 'warning');
            e.target.value = '';
            return;
        }

        setBulkFile(file);
        setBulkResults(null);
    };

    const handleBulkUpload = async () => {
        if (!bulkFile || !selectedCompanyForBulk) {
            showAlert('Please select company and file first', 'warning');
            return;
        }

        setBulkLoading(true);
        try {
            const formData = new FormData();
            formData.append('file', bulkFile);
            formData.append('company_pk', selectedCompanyForBulk);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-deductions/bulk-create-from-excel/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                    body: formData,
                }
            );

            const data = await response.json();

            if (response.ok) {
                setBulkResults({
                    success: true,
                    msg: data.message,
                    created: data.created_count,
                    errors: data.errors || []
                });
            } else {
                setBulkResults({
                    success: false,
                    error: data.error || 'Upload failed',
                    errors: data.errors || []
                });
            }
        } catch (error) {
            setBulkResults({
                success: false,
                error: `Upload failed: ${error.message}`,
                errors: []
            });
        } finally {
            setBulkLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            company: companyFilter || '', // Set default company
            employee: '',
            deduction_type: '',
            amount: '',
            effective_from: new Date().toISOString().split('T')[0],
            effective_to: '',
            is_active: true,
            remarks: ''
        });
        setFormErrors({});
        setSelectedDeduction(null);
        setCreateEmployeeSearchTerm('');
        setEditEmployeeSearchTerm('');
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.employee) {
            errors.employee = 'Employee is required';
        }
        if (!formData.deduction_type) {
            errors.deduction_type = 'Deduction type is required';
        }
        // Make amount optional - only validate if provided
        if (formData.amount && formData.amount <= 0) {
            errors.amount = 'Amount must be greater than zero';
        }
        if (!formData.effective_from) {
            errors.effective_from = 'Effective from date is required';
        }
        if (formData.effective_to && formData.effective_to <= formData.effective_from) {
            errors.effective_to = 'Effective to date must be after effective from date';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to add deductions', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (deduction) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update deductions', 'warning');
            return;
        }

        // Get the employee ID from the deduction (handle both possible field names)
        const employeeId = deduction.employee_id || deduction.employee;
        const deductionTypeId = deduction.deduction_type_id || deduction.deduction_type;

        // Find employee to get company
        const employee = employees.find(emp => emp.employee_id === employeeId);
        const companyId = employee?.employee_company?.toString() || '';

        setSelectedDeduction(deduction);
        setFormData({
            company: companyId,
            employee: employeeId,
            deduction_type: deductionTypeId?.toString() || '',
            amount: deduction.amount || deduction.default_amount || '',
            effective_from: deduction.effective_from,
            effective_to: deduction.effective_to || '',
            is_active: deduction.is_active,
            remarks: deduction.remarks || ''
        });
        setFormErrors({});

        // Fetch deduction types for the company if we have a company
        if (companyId) {
            fetchDeductionTypes(companyId);
        }

        setShowEditModal(true);
    };

    const handleViewClick = (deduction) => {
        setSelectedDeduction(deduction);
        setShowViewModal(true);
    };

    const handleDeleteClick = (deduction) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete deductions', 'warning');
            return;
        }
        setSelectedDeduction(deduction);
        setShowDeleteModal(true);
    };

    const handleBulkAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to add deductions', 'warning');
            return;
        }
        setBulkFormData([{
            employee: '',
            deduction_type: '',
            amount: '',
            effective_from: new Date().toISOString().split('T')[0],
            effective_to: '',
            is_active: true,
            remarks: ''
        }]);
        setShowBulkAddModal(true);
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

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createDeduction(formData);
            setShowAddModal(false);
            resetForm();
            await fetchDeductions();
            showAlert('Employee deduction added successfully!', 'success');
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
            await updateDeduction(selectedDeduction.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchDeductions();
            showAlert('Employee deduction updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteDeduction(selectedDeduction.id);
            setShowDeleteModal(false);
            await fetchDeductions();
            showAlert('Employee deduction deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedDeduction(null);
        }
    };

    const handleBulkSubmit = async () => {
        // Validate bulk data - amount is optional, will use default if empty
        const validData = bulkFormData.filter(item =>
            item.employee && item.deduction_type
        );

        if (validData.length === 0) {
            showAlert('Please fill at least one complete row with employee and deduction type', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            await bulkCreateDeductions(validData);
            setShowBulkAddModal(false);
            await fetchDeductions();
            showAlert(`${validData.length} deductions created successfully!`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredDeductions = useMemo(() => {
        return deductions.filter(deduction => {
            const today = new Date().toISOString().split('T')[0];

            const matchesSearch = searchTerm === '' ||
                deduction.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                deduction.deduction_type_name?.toLowerCase().includes(searchTerm.toLowerCase());

            // Fix field names - use the actual field names from the API response
            const matchesEmployee = employeeFilter === '' ||
                (deduction.employee_id && deduction.employee_id.toString() === employeeFilter) ||
                (deduction.employee && deduction.employee.toString() === employeeFilter);

            const matchesType = typeFilter === '' ||
                (deduction.deduction_type_id && deduction.deduction_type_id.toString() === typeFilter) ||
                (deduction.deduction_type && deduction.deduction_type.toString() === typeFilter);

            const matchesCategory = categoryFilter === '' || deduction.deduction_category === categoryFilter;

            // Fix company filtering - check employee's company
            let matchesCompany = true;
            if (companyFilter) {
                // Try to find employee by both possible field names
                const employeeId = deduction.employee_id || deduction.employee;
                const employee = employees.find(emp => emp.employee_id === employeeId);
                matchesCompany = employee ? employee.employee_company?.toString() === companyFilter : false;
            }

            // const matchesStatus = statusFilter === '' ||
            //     (statusFilter === 'active' && deduction.is_active && (!deduction.effective_to || deduction.effective_to > today)) ||
            //     (statusFilter === 'inactive' && (!deduction.is_active || (deduction.effective_to && deduction.effective_to <= today))) ||
            //     (statusFilter === 'expired' && deduction.effective_to && deduction.effective_to <= today);

            return matchesSearch && matchesEmployee && matchesType && matchesCategory && matchesCompany;
        });
    }, [deductions, searchTerm, employeeFilter, typeFilter, categoryFilter, companyFilter, employees]);


    const getFilteredEmployeesForPage = (searchTerm) => {
        let filteredEmps = employees;

        // Filter by company in main page - use employee_company field
        if (companyFilter) {
            filteredEmps = employees.filter(emp => emp.employee_company?.toString() === companyFilter);
        }

        if (!searchTerm.trim()) return filteredEmps;
        const searchLower = searchTerm.toLowerCase();
        return filteredEmps.filter(employee =>
            `${employee.employee_first_name} ${employee.employee_last_name}`.toLowerCase().includes(searchLower) ||
            employee.employee_id.toLowerCase().includes(searchLower)
        );
    };

    // Pagination
    const totalPages = Math.ceil(filteredDeductions.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentDeductions = filteredDeductions.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, employeeFilter, typeFilter, categoryFilter, companyFilter, statusFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setEmployeeFilter('');
        setTypeFilter('');
        setCategoryFilter('');
        setStatusFilter('active');
        setCurrentPage(1);
    };

    const getStatusBadge = (deduction) => {
        const today = new Date().toISOString().split('T')[0];

        if (!deduction.is_active) {
            return <Badge bg="secondary" className="fs-12">Inactive</Badge>;
        }

        if (deduction.effective_to && deduction.effective_to <= today) {
            return <Badge bg="warning" className="fs-12">Expired</Badge>;
        }

        return <Badge bg="danger" className="fs-12">Active</Badge>;
    };

    const getCategoryBadge = (category) => {
        const categoryColors = {
            'TAX': 'info',
            'INSURANCE': 'primary',
            'LOAN': 'warning',
            'ADVANCE': 'success',
            'OTHER': 'secondary'
        };
        return <Badge bg={categoryColors[category] || 'secondary'} className="fs-11">{category}</Badge>;
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // Calculate statistics
    const stats = useMemo(() => {
        const activeDeductions = deductions.filter(d => d.is_active);
        const totalAmount = activeDeductions.reduce((sum, d) => sum + (parseFloat(d.amount) || parseFloat(d.default_amount) || 0), 0);

        return {
            total: deductions.length,
            active: activeDeductions.length,
            totalAmount: totalAmount,
            uniqueEmployees: new Set(deductions.map(d => d.employee_id)).size
        };
    }, [deductions]);

    // Get unique categories
    const uniqueCategories = useMemo(() => {
        return [...new Set(deductionTypes.map(type => type.category).filter(Boolean))];
    }, [deductionTypes]);

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Employee Deduction Management" />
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
                <PageTitle subName="Payroll Management" title="Employee Deduction Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading deductions...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="employee-deductions" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Employee Deduction Management" />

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
                        <Card className="border-0 bg-danger bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:minus-square-broken" className="text-danger fs-24 mb-2" />
                                <h4 className="mb-1 text-danger">{stats.total}</h4>
                                <p className="text-muted mb-0 fs-12">Total Deductions</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">{stats.active}</h4>
                                <p className="text-muted mb-0 fs-12">Active Deductions</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-warning fs-24 mb-2" />
                                <h5 className="mb-1 text-warning">৳{formatCurrency(stats.totalAmount)}</h5>
                                <p className="text-muted mb-0 fs-12">Total Amount</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:users-group-rounded-broken" className="text-info fs-24 mb-2" />
                                <h4 className="mb-1 text-info">{stats.uniqueEmployees}</h4>
                                <p className="text-muted mb-0 fs-12">Employees with Deductions</p>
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
                                        Employee Deductions
                                        {uiPermissions.isReadOnly && (
                                            <Badge bg="secondary" className="ms-2">
                                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                Read Only
                                            </Badge>
                                        )}
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <>
                                                <Button variant="outline-primary" size="sm" onClick={handleBulkUploadClick}>
                                                    <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                                    Bulk Upload
                                                </Button>
                                                <Button variant="outline-primary" size="sm" onClick={handleBulkAddClick}>
                                                    <IconifyIcon icon="solar:list-arrow-up-broken" className="me-1" />
                                                    Bulk Add
                                                </Button>
                                                <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Add Deduction
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Company</Form.Label>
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
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Employee</Form.Label>
                                            <div className="position-relative">
                                                <InputGroup>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search and select employee..."
                                                        value={employeeFilter ? getEmployeeName(employeeFilter) : employeeSearchTerm}
                                                        onChange={(e) => {
                                                            setEmployeeSearchTerm(e.target.value);
                                                            if (employeeFilter) {
                                                                setEmployeeFilter('');
                                                            }
                                                        }}
                                                        onFocus={() => setShowEmployeeDropdown(true)}
                                                        onBlur={() => setTimeout(() => setShowEmployeeDropdown(false), 200)}
                                                    />
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                </InputGroup>
                                                {showEmployeeDropdown && (
                                                    <div className="position-absolute w-100 bg-white border rounded shadow-sm mt-1" style={{ zIndex: 1050, maxHeight: '200px', overflowY: 'auto' }}>
                                                        <div className="p-2">
                                                            <div
                                                                className="py-2 px-3 cursor-pointer hover-bg-light"
                                                                onClick={() => handleEmployeeSelect('', 'filter')}
                                                            >
                                                                <em>All Employees</em>
                                                            </div>
                                                            {getFilteredEmployeesForPage(employeeSearchTerm).map(employee => (
                                                                <div
                                                                    key={employee.employee_id}
                                                                    className="py-2 px-3 cursor-pointer hover-bg-light"
                                                                    onClick={() => handleEmployeeSelect(employee.employee_id, 'filter')}
                                                                >
                                                                    {employee.employee_first_name} {employee.employee_last_name} ({employee.employee_id})
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Category</Form.Label>
                                            <Form.Select
                                                value={categoryFilter}
                                                onChange={(e) => setCategoryFilter(e.target.value)}
                                            >
                                                <option value="">All Categories</option>
                                                {uniqueCategories.map(category => (
                                                    <option key={category} value={category}>
                                                        {category}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Type</Form.Label>
                                            <Form.Select
                                                value={typeFilter}
                                                onChange={(e) => setTypeFilter(e.target.value)}
                                            >
                                                <option value="">All Types</option>
                                                {deductionTypes.map(type => (
                                                    <option key={type.id} value={type.id}>
                                                        {type.deduction_name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={1}>
                                        <Form.Group>
                                            <Form.Label>&nbsp;</Form.Label>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" />
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || employeeFilter || typeFilter || categoryFilter || statusFilter !== 'active') && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredDeductions.length} of {deductions.length} deductions
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {employeeFilter && <span className="ms-1">• Employee: {employees.find(e => e.employee_id.toString() === employeeFilter)?.employee_first_name} {employees.find(e => e.employee_id.toString() === employeeFilter)?.employee_last_name}</span>}
                                            {categoryFilter && <span className="ms-1">• Category: {categoryFilter}</span>}
                                            {typeFilter && <span className="ms-1">• Type: {deductionTypes.find(t => t.id.toString() === typeFilter)?.deduction_name}</span>}
                                            {statusFilter && statusFilter !== 'active' && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentDeductions.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:minus-square-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Deductions Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredDeductions.length === 0 && deductions.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding deductions for employees"
                                            }
                                        </p>
                                        {filteredDeductions.length === 0 && deductions.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <div className="d-flex gap-2 justify-content-center">
                                                        <Button variant="outline-primary" onClick={handleBulkAddClick}>
                                                            <IconifyIcon icon="solar:list-arrow-up-broken" className="me-1" />
                                                            Bulk Add
                                                        </Button>
                                                        <Button variant="primary" onClick={handleAddClick}>
                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                            Add Deduction
                                                        </Button>
                                                    </div>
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
                                                    <th>Deduction Type</th>
                                                    <th>Category</th>
                                                    <th>Amount</th>
                                                    <th>Effective Period</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentDeductions.map((deduction, idx) => (
                                                    <tr key={deduction.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {deduction.employee_full_name || getEmployeeName(deduction.employee_id || deduction.employee)}
                                                                    </span>
                                                                    <small className="text-muted d-block">
                                                                        ID: {deduction.employee_id || deduction.employee}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <span className="fw-medium text-dark">
                                                                    {deduction.deduction_name}
                                                                </span>
                                                                <br />
                                                                <small className="text-muted">
                                                                    {deduction.calculation_type}
                                                                    {deduction.is_mandatory && <Badge bg="warning" className="ms-1 fs-11">Mandatory</Badge>}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getCategoryBadge(deduction.deduction_category)}
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    ৳{formatCurrency(deduction.amount || deduction.default_amount)}
                                                                </div>
                                                                {deduction.amount && (
                                                                    <small className="text-info">Custom Amount</small>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    From: {new Date(deduction.effective_from).toLocaleDateString()}
                                                                </div>
                                                                <small className="text-muted">
                                                                    To: {deduction.effective_to ? new Date(deduction.effective_to).toLocaleDateString() : 'Ongoing'}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getStatusBadge(deduction)}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1 flex-wrap align-items-center">
                                                                <Button
                                                                    variant="soft-primary"
                                                                    onClick={() => handleViewClick(deduction)}
                                                                    className="d-flex align-items-center"
                                                                    title="View deduction details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </Button>

                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-success"
                                                                        onClick={() => handleEditClick(deduction)}
                                                                        className="d-flex align-items-center"
                                                                        title="Edit deduction"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" />
                                                                    </Button>
                                                                )}

                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        onClick={() => handleDeleteClick(deduction)}
                                                                        className="d-flex align-items-center"
                                                                        title="Delete deduction"
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredDeductions.length)} of {filteredDeductions.length} deductions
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

                {/* Bulk Upload Deductions Modal */}
                <Modal show={showBulkUploadModal} onHide={handleBulkUploadModalClose} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:upload-broken" className="me-2" />
                            Bulk Upload Employee Deductions
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {!bulkResults ? (
                            <div>
                                <Alert variant="info" className="mb-4">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        How to bulk upload deductions:
                                    </h6>
                                    <ol className="mb-0 ps-3">
                                        <li>Select your company</li>
                                        <li>Download the Excel template</li>
                                        <li>Fill in deduction information in the template</li>
                                        <li>Upload the completed file</li>
                                    </ol>
                                </Alert>

                                {/* Company Selection */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Select Company <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedCompanyForBulk}
                                                onChange={handleCompanyChangeForBulk}
                                                disabled={bulkLoading}
                                            >
                                                <option value="">Choose a company...</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Template Download */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <div className="bg-light p-3 rounded">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <h6 className="mb-1">Step 1: Download Template</h6>
                                                    <small className="text-muted">
                                                        Download the Excel template with your company&apos;s employees,
                                                        deduction types, and sample data
                                                    </small>
                                                </div>
                                                <Button
                                                    variant="outline-primary"
                                                    onClick={handleDownloadTemplate}
                                                    disabled={!selectedCompanyForBulk || downloadingTemplate}
                                                >
                                                    {downloadingTemplate ? (
                                                        <>
                                                            <div className="spinner-border spinner-border-sm me-2" />
                                                            Downloading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                            Download Template
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                {/* File Upload */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Step 2: Upload Completed File <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="file"
                                                accept=".xlsx,.xls"
                                                onChange={handleFileChange}
                                                disabled={!selectedCompanyForBulk || bulkLoading}
                                            />
                                            <Form.Text className="text-muted">
                                                {!selectedCompanyForBulk
                                                    ? "Please select company first to enable file upload"
                                                    : "Supported formats: .xlsx, .xls (Max size: 10MB)"
                                                }
                                            </Form.Text>

                                            {bulkFile && (
                                                <div className="mt-2">
                                                    <small className="text-info">
                                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                        Selected: {bulkFile.name} ({(bulkFile.size / 1024 / 1024).toFixed(2)} MB)
                                                    </small>
                                                </div>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </div>
                        ) : (
                            // Results Display
                            <div>
                                {!bulkResults.success ? (
                                    <div>
                                        <Alert variant="danger">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                Upload Failed
                                            </h6>
                                            <p className="mb-0">{bulkResults.error}</p>
                                        </Alert>

                                        {/* Show detailed errors if available */}
                                        {bulkResults.errors && bulkResults.errors.length > 0 && (
                                            <Alert variant="warning" className="mt-3">
                                                <h6 className="alert-heading">
                                                    <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                                    Validation Errors ({bulkResults.errors.length} errors)
                                                </h6>
                                                <div className="mt-2" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                                    {bulkResults.errors.map((error, index) => (
                                                        <div key={index} className="small text-danger mb-1">
                                                            • {error}
                                                        </div>
                                                    ))}
                                                </div>
                                                <div className="mt-3 p-3 bg-warning bg-opacity-10 rounded">
                                                    <h6 className="text-warning mb-2">
                                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                        How to fix these errors:
                                                    </h6>
                                                    <ul className="small mb-0">
                                                        <li>Download a fresh template to ensure correct format</li>
                                                        <li>Check that all required fields are filled</li>
                                                        <li>Verify employee IDs exist in your company</li>
                                                        <li>Ensure dates are in YYYY-MM-DD format</li>
                                                        <li>Check that deduction type codes are valid</li>
                                                        <li>Verify max deduction amounts if specified</li>
                                                    </ul>
                                                </div>
                                            </Alert>
                                        )}
                                    </div>
                                ) : (
                                    <div>
                                        <Alert variant="success">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                Upload Successful!
                                            </h6>
                                            <p className="mb-0">{bulkResults.msg}</p>
                                            {bulkResults.created > 0 && (
                                                <small className="text-success d-block mt-1">
                                                    ✓ Created {bulkResults.created} deductions
                                                </small>
                                            )}
                                        </Alert>

                                        {bulkResults.errors && bulkResults.errors.length > 0 && (
                                            <Alert variant="warning" className="mt-3">
                                                <h6 className="alert-heading">
                                                    <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                                    Some Issues Found
                                                </h6>
                                                <div className="mt-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                    {bulkResults.errors.map((error, index) => (
                                                        <div key={index} className="small text-dark mb-1">
                                                            • {error}
                                                        </div>
                                                    ))}
                                                </div>
                                            </Alert>
                                        )}
                                    </div>
                                )}

                                <div className="text-center mt-3">
                                    <Button
                                        variant="outline-primary"
                                        onClick={() => setBulkResults(null)}
                                        className="me-2"
                                    >
                                        Upload Another File
                                    </Button>
                                    <Button variant="primary" onClick={handleBulkUploadModalClose}>
                                        Close
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    {!bulkResults && (
                        <Modal.Footer>
                            <Button variant="secondary" onClick={handleBulkUploadModalClose}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleBulkUpload}
                                disabled={!selectedCompanyForBulk || !bulkFile || bulkLoading}
                            >
                                {bulkLoading ? (
                                    <>
                                        <div className="spinner-border spinner-border-sm me-2" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                        Upload Deductions
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    )}
                </Modal>

                {/* Add Deduction Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Employee Deduction
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="company"
                                        value={formData.company}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.company}
                                    >
                                        <option value="">Select Company First</option>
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
                        </Row>

                        {formData.company && (
                            <>
                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                            <div className="position-relative">
                                                <InputGroup>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search and select employee..."
                                                        value={formData.employee ? getEmployeeName(formData.employee) : createEmployeeSearchTerm}
                                                        onChange={(e) => {
                                                            setCreateEmployeeSearchTerm(e.target.value);
                                                            if (formData.employee) {
                                                                setFormData(prev => ({ ...prev, employee: '' }));
                                                            }
                                                        }}
                                                        onFocus={() => setShowCreateEmployeeDropdown(true)}
                                                        onBlur={() => setTimeout(() => setShowCreateEmployeeDropdown(false), 200)}
                                                        isInvalid={!!formErrors.employee}
                                                    />
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                </InputGroup>
                                                {showCreateEmployeeDropdown && (
                                                    <div className="position-absolute w-100 bg-white border rounded shadow-sm mt-1" style={{ zIndex: 1050, maxHeight: '200px', overflowY: 'auto' }}>
                                                        <div className="p-2">
                                                            {employees
                                                                .filter(emp => emp.employee_company?.toString() === formData.company)
                                                                .filter(employee =>
                                                                    !createEmployeeSearchTerm.trim() ||
                                                                    `${employee.employee_first_name} ${employee.employee_last_name}`.toLowerCase().includes(createEmployeeSearchTerm.toLowerCase()) ||
                                                                    employee.employee_id.toLowerCase().includes(createEmployeeSearchTerm.toLowerCase())
                                                                )
                                                                .map(employee => (
                                                                    <div
                                                                        key={employee.employee_id}
                                                                        className="py-2 px-3 cursor-pointer hover-bg-light"
                                                                        onClick={() => handleEmployeeSelect(employee.employee_id, 'create')}
                                                                    >
                                                                        {employee.employee_first_name} {employee.employee_last_name} ({employee.employee_id})
                                                                    </div>
                                                                ))}
                                                            {employees
                                                                .filter(emp => emp.employee_company?.toString() === formData.company)
                                                                .filter(employee =>
                                                                    !createEmployeeSearchTerm.trim() ||
                                                                    `${employee.employee_first_name} ${employee.employee_last_name}`.toLowerCase().includes(createEmployeeSearchTerm.toLowerCase()) ||
                                                                    employee.employee_id.toLowerCase().includes(createEmployeeSearchTerm.toLowerCase())
                                                                ).length === 0 && (
                                                                    <div className="py-2 px-3 text-muted">
                                                                        <em>No employees found for this company</em>
                                                                    </div>
                                                                )}
                                                        </div>
                                                    </div>
                                                )}
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.employee}
                                                </Form.Control.Feedback>
                                            </div>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Deduction Type <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                name="deduction_type"
                                                value={formData.deduction_type}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.deduction_type}
                                            >
                                                <option value="">Select Deduction Type</option>
                                                {deductionTypes.map(type => (
                                                    <option key={type.id} value={type.id}>
                                                        {type.deduction_name} - {type.category} (৳{formatCurrency(type.default_amount)})
                                                    </option>
                                                ))}
                                            </Form.Select>
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.deduction_type}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>
                                                Amount
                                                <small className="text-muted ms-1">(Optional - uses default if empty)</small>
                                            </Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="amount"
                                                value={formData.amount}
                                                onChange={handleInputChange}
                                                placeholder={getSelectedDeductionType() ? `Default: ৳${formatCurrency(getSelectedDeductionType().default_amount)}` : "Enter custom amount"}
                                                step="0.01"
                                                min="0"
                                                isInvalid={!!formErrors.amount}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.amount}
                                            </Form.Control.Feedback>
                                            {getSelectedDeductionType() && (
                                                <Form.Text className="text-info">
                                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                                    Default amount: ৳{formatCurrency(getSelectedDeductionType().default_amount)}
                                                    {formData.amount && formData.amount !== getSelectedDeductionType().default_amount.toString() &&
                                                        <span className="text-warning ms-2">
                                                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                                            Using custom amount
                                                        </span>
                                                    }
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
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
                                            <Form.Control
                                                type="date"
                                                name="effective_to"
                                                value={formData.effective_to}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.effective_to}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.effective_to}
                                            </Form.Control.Feedback>
                                            <Form.Text className="text-muted">
                                                Leave blank for ongoing deduction
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Status</Form.Label>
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

                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Remarks</Form.Label>
                                            <Form.Control
                                                as="textarea"
                                                rows={3}
                                                name="remarks"
                                                value={formData.remarks}
                                                onChange={handleInputChange}
                                                placeholder="Optional remarks..."
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </>
                        )}

                        {!formData.company && (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-3" />
                                <h6 className="text-muted">Please select a company first</h6>
                                <p className="text-muted mb-0">Employee and deduction type options will appear after selecting a company.</p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAddModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAddSubmit}
                            disabled={submitLoading || !formData.company}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Adding...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Add Deduction
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Deduction Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Employee Deduction
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={companies.find(c => c.id.toString() === formData.company)?.name || 'N/A'}
                                        disabled
                                    />
                                    <Form.Text className="text-muted">
                                        Company cannot be changed
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedDeduction ? getEmployeeName(selectedDeduction.employee_id || selectedDeduction.employee) : ''}
                                        disabled
                                    />
                                    <Form.Text className="text-muted">
                                        Employee cannot be changed
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Deduction Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="deduction_type"
                                        value={formData.deduction_type}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.deduction_type}
                                    >
                                        <option value="">Select Deduction Type</option>
                                        {deductionTypes.map(type => (
                                            <option key={type.id} value={type.id}>
                                                {type.deduction_name} - {type.category} (৳{formatCurrency(type.default_amount)})
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.deduction_type}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        Amount
                                        <small className="text-muted ms-1">(Optional - uses default if empty)</small>
                                    </Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="amount"
                                        value={formData.amount}
                                        onChange={handleInputChange}
                                        placeholder={getSelectedDeductionType() ? `Default: ৳${formatCurrency(getSelectedDeductionType().default_amount)}` : "Enter custom amount"}
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.amount}
                                    </Form.Control.Feedback>
                                    {getSelectedDeductionType() && (
                                        <Form.Text className="text-info">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                            Default amount: ৳{formatCurrency(getSelectedDeductionType().default_amount)}
                                            {formData.amount && formData.amount !== getSelectedDeductionType().default_amount.toString() &&
                                                <span className="text-warning ms-2">
                                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                                    Using custom amount
                                                </span>
                                            }
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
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
                                    <Form.Control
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
                                    <Form.Label>Status</Form.Label>
                                    <Form.Check
                                        type="switch"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Remarks</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={2}
                                        name="remarks"
                                        value={formData.remarks}
                                        onChange={handleInputChange}
                                        placeholder="Optional remarks..."
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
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
                                    Update Deduction
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Deduction Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Deduction Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedDeduction && (
                            <Row>
                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Employee Information</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2">
                                                <strong>Employee:</strong> {selectedDeduction.employee_full_name || getEmployeeName(selectedDeduction.employee_id || selectedDeduction.employee)}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Employee ID:</strong> {selectedDeduction.employee_id || selectedDeduction.employee}
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Deduction Information</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2">
                                                <strong>Type:</strong> {selectedDeduction.deduction_name}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Category:</strong> {getCategoryBadge(selectedDeduction.deduction_category)}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Amount:</strong> ৳{formatCurrency(selectedDeduction.amount || selectedDeduction.default_amount)}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Status:</strong> {getStatusBadge(selectedDeduction)}
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={12}>
                                    <Card className="border mt-3">
                                        <CardHeader>
                                            <h6 className="mb-0">Effective Period</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2">
                                                <strong>From:</strong> {new Date(selectedDeduction.effective_from).toLocaleDateString()}
                                            </div>
                                            <div className="mb-2">
                                                <strong>To:</strong> {selectedDeduction.effective_to ? new Date(selectedDeduction.effective_to).toLocaleDateString() : 'Ongoing'}
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                                {selectedDeduction.remarks && (
                                    <Col md={12}>
                                        <Card className="border mt-3">
                                            <CardHeader>
                                                <h6 className="mb-0">Remarks</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <p className="mb-0">{selectedDeduction.remarks}</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                )}
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Delete Deduction Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Deduction
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedDeduction && (
                            <div>
                                <div className="text-center mb-3">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-48 mb-2" />
                                    <h5 className="text-danger">Confirm Deletion</h5>
                                </div>
                                <div className="bg-light p-3 rounded mb-3">
                                    <h6>Deduction Details</h6>
                                    <div>Employee: <strong>{selectedDeduction.employee_name || getEmployeeName(selectedDeduction.employee_id || selectedDeduction.employee)}</strong></div>
                                    <div>Type: <strong>{selectedDeduction.deduction_type_name}</strong></div>
                                    <div>Amount: <strong>৳{formatCurrency(selectedDeduction.amount || selectedDeduction.default_amount)}</strong></div>
                                </div>
                                <Alert variant="danger">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    <strong>Warning!</strong> This action cannot be undone.
                                </Alert>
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
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Add Deductions Modal */}
                <Modal show={showBulkAddModal} onHide={() => setShowBulkAddModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:list-arrow-up-broken" className="me-2" />
                            Bulk Add Employee Deductions
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <div className="mb-3">
                            <Row>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={bulkFormCompany}
                                            onChange={(e) => setBulkFormCompany(e.target.value)}
                                        >
                                            <option value="">Select Company First</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={12}>
                                    <Alert variant="info" className="mb-0">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        Select a company first, then fill employee deduction details below.
                                    </Alert>
                                </Col>
                            </Row>
                        </div>

                        {bulkFormCompany ? (
                            <>
                                <div className="table-responsive">
                                    <table className="table table-bordered">
                                        <thead>
                                            <tr>
                                                <th style={{ width: '200px' }}>Employee <span className="text-danger">*</span></th>
                                                <th style={{ width: '180px' }}>Deduction Type <span className="text-danger">*</span></th>
                                                <th style={{ width: '120px' }}>Amount <small className="text-muted">(Optional)</small></th>
                                                <th style={{ width: '120px' }}>Effective From</th>
                                                <th style={{ width: '120px' }}>Effective To</th>
                                                <th style={{ width: '80px' }}>Active</th>
                                                <th style={{ width: '150px' }}>Remarks</th>
                                                <th style={{ width: '50px' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {bulkFormData.map((item, index) => (
                                                <tr key={index}>
                                                    <td>
                                                        <Form.Select
                                                            size="sm"
                                                            value={item.employee}
                                                            onChange={(e) => handleBulkInputChange(index, 'employee', e.target.value)}
                                                        >
                                                            <option value="">Select Employee</option>
                                                            {employees
                                                                .filter(emp => emp.employee_company?.toString() === bulkFormCompany)
                                                                .map(employee => (
                                                                    <option key={employee.employee_id} value={employee.employee_id}>
                                                                        {employee.employee_first_name} {employee.employee_last_name} ({employee.employee_id})
                                                                    </option>
                                                                ))}
                                                        </Form.Select>
                                                    </td>
                                                    <td>
                                                        <Form.Select
                                                            size="sm"
                                                            value={item.deduction_type}
                                                            onChange={(e) => handleBulkInputChange(index, 'deduction_type', e.target.value)}
                                                        >
                                                            <option value="">Select Type</option>
                                                            {deductionTypes.map(type => (
                                                                <option key={type.id} value={type.id}>
                                                                    {type.deduction_name} - {type.category}
                                                                </option>
                                                            ))}
                                                        </Form.Select>
                                                    </td>
                                                    <td>
                                                        <Form.Control
                                                            type="number"
                                                            size="sm"
                                                            value={item.amount}
                                                            onChange={(e) => handleBulkInputChange(index, 'amount', e.target.value)}
                                                            placeholder={getBulkSelectedDeductionType(item.deduction_type) ?
                                                                `Default: ${formatCurrency(getBulkSelectedDeductionType(item.deduction_type).default_amount)}` :
                                                                "Optional"
                                                            }
                                                            step="0.01"
                                                            min="0"
                                                            title={getBulkSelectedDeductionType(item.deduction_type) ?
                                                                `Default amount: ৳${formatCurrency(getBulkSelectedDeductionType(item.deduction_type).default_amount)}` :
                                                                "Enter custom amount or leave empty for default"
                                                            }
                                                        />
                                                    </td>
                                                    <td>
                                                        <Form.Control
                                                            type="date"
                                                            size="sm"
                                                            value={item.effective_from}
                                                            onChange={(e) => handleBulkInputChange(index, 'effective_from', e.target.value)}
                                                        />
                                                    </td>
                                                    <td>
                                                        <Form.Control
                                                            type="date"
                                                            size="sm"
                                                            value={item.effective_to}
                                                            onChange={(e) => handleBulkInputChange(index, 'effective_to', e.target.value)}
                                                        />
                                                    </td>
                                                    <td>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={item.is_active}
                                                            onChange={(e) => handleBulkInputChange(index, 'is_active', e.target.checked)}
                                                        />
                                                    </td>
                                                    <td>
                                                        <Form.Control
                                                            type="text"
                                                            size="sm"
                                                            value={item.remarks}
                                                            onChange={(e) => handleBulkInputChange(index, 'remarks', e.target.value)}
                                                            placeholder="Remarks"
                                                        />
                                                    </td>
                                                    <td>
                                                        <Button
                                                            variant="danger"
                                                            size="sm"
                                                            onClick={() => removeBulkRow(index)}
                                                            disabled={bulkFormData.length === 1}
                                                            title="Remove row"
                                                        >
                                                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="d-flex justify-content-between align-items-center">
                                    <Button variant="outline-primary" onClick={addBulkRow}>
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Add Row
                                    </Button>
                                    <small className="text-muted">
                                        {bulkFormData.filter(item => item.employee && item.deduction_type && item.amount).length} of {bulkFormData.length} rows are complete
                                    </small>
                                </div>
                            </>
                        ) : (
                            <div className="text-center py-5">
                                <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-3" />
                                <h5 className="text-muted">Select a Company First</h5>
                                <p className="text-muted mb-0">Employee and deduction type options will appear after selecting a company.</p>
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
                            disabled={submitLoading || bulkFormData.filter(item => item.employee && item.deduction_type && item.amount).length === 0}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Deductions ({bulkFormData.filter(item => item.employee && item.deduction_type && item.amount).length})
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .cursor-pointer {
                        cursor: pointer;
                    }
                    .hover-bg-light:hover {
                        background-color: #f8f9fa;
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
                    .fs-11 { font-size: 0.6875rem; }
                    .fs-12 { font-size: 0.75rem; }
                    .fs-15 { font-size: 0.9375rem; }
                    .fs-18 { font-size: 1.125rem; }
                    .fs-24 { font-size: 1.5rem; }
                    .fs-48 { font-size: 3rem; }
                `}</style>
            </>
        </PageAccessGuard >
    );
};

export default EmployeeDeductionPage;