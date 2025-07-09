'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const EmployeeDeductionPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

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

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showBulkAddModal, setShowBulkAddModal] = useState(false);

    // Form states
    const [selectedDeduction, setSelectedDeduction] = useState(null);
    const [formData, setFormData] = useState({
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
    }), [permissions, isSuperUser]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchDeductions();
            fetchRelatedData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // ==================== API FUNCTIONS ====================

    const fetchDeductions = async () => {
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
            console.error('Error fetching deductions:', error);
            showAlert('Failed to fetch employee deductions', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchRelatedData = async () => {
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

                // Set default company if available
                if (companiesData.length > 0) {
                    setCompanyFilter(companiesData[0].id.toString());
                    await fetchDeductionTypes(companiesData[0].id);
                }
            }

            // Fetch employees
            const employeesResponse = await fetch(`${API_BASE_URL}/api/business_employee/employee-basic-information/fetch-all/`, {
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
            console.error('Error fetching related data:', error);
        }
    };

    const fetchDeductionTypes = async (companyId) => {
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
            console.error('Error fetching deduction types:', error);
        }
    };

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

    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetForm = () => {
        setFormData({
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
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.employee) {
            errors.employee = 'Employee is required';
        }
        if (!formData.deduction_type) {
            errors.deduction_type = 'Deduction type is required';
        }
        if (!formData.amount || formData.amount <= 0) {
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

        setSelectedDeduction(deduction);
        setFormData({
            employee: deduction.employee_id,
            deduction_type: deduction.deduction_type_id,
            amount: deduction.amount || deduction.default_amount,
            effective_from: deduction.effective_from,
            effective_to: deduction.effective_to || '',
            is_active: deduction.is_active,
            remarks: deduction.remarks || ''
        });
        setFormErrors({});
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
        setBulkData({
            employees: [],
            deduction_type: '',
            amount: '',
            effective_from: new Date().toISOString().split('T')[0],
            effective_to: '',
            is_active: true,
            remarks: ''
        });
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
        if (bulkData.employees.length === 0 || !bulkData.deduction_type) {
            showAlert('Please select employees and deduction type', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            const deductionsData = bulkData.employees.map(employeeId => ({
                employee: employeeId,
                deduction_type: bulkData.deduction_type,
                amount: bulkData.amount,
                effective_from: bulkData.effective_from,
                effective_to: bulkData.effective_to,
                is_active: bulkData.is_active,
                remarks: bulkData.remarks
            }));

            await bulkCreateDeductions(deductionsData);
            setShowBulkAddModal(false);
            await fetchDeductions();
            showAlert(`Successfully added deductions for ${bulkData.employees.length} employees`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // Handle company filter change
    useEffect(() => {
        if (companyFilter) {
            fetchDeductionTypes(companyFilter);
        }
    }, [companyFilter]);

    // ==================== COMPUTED VALUES ====================

    const filteredDeductions = useMemo(() => {
        return deductions.filter(deduction => {
            const today = new Date().toISOString().split('T')[0];

            const matchesSearch = searchTerm === '' ||
                deduction.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                deduction.deduction_type_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesEmployee = employeeFilter === '' || deduction.employee_id.toString() === employeeFilter;
            const matchesType = typeFilter === '' || deduction.deduction_type_id.toString() === typeFilter;
            const matchesCategory = categoryFilter === '' || deduction.category === categoryFilter;
            const matchesCompany = companyFilter === '' || deduction.company_id?.toString() === companyFilter;

            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && deduction.is_active && (!deduction.effective_to || deduction.effective_to > today)) ||
                (statusFilter === 'inactive' && (!deduction.is_active || (deduction.effective_to && deduction.effective_to <= today))) ||
                (statusFilter === 'expired' && deduction.effective_to && deduction.effective_to <= today);

            return matchesSearch && matchesEmployee && matchesType && matchesCategory && matchesCompany && matchesStatus;
        });
    }, [deductions, searchTerm, employeeFilter, typeFilter, categoryFilter, companyFilter, statusFilter]);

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
                                            <Button variant="outline-primary" size="sm" onClick={handleBulkAddClick}>
                                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                                Bulk Add
                                            </Button>
                                        )}
                                        {uiPermissions.canCreate && (
                                            <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Deduction
                                            </Button>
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
                                                placeholder="Search..."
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
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={employeeFilter}
                                            onChange={(e) => setEmployeeFilter(e.target.value)}
                                        >
                                            <option value="">All Employees</option>
                                            {employees
                                                .filter(emp => !companyFilter || emp.employee_company_id?.toString() === companyFilter)
                                                .map(employee => (
                                                    <option key={employee.employee_id} value={employee.employee_id}>
                                                        {employee.full_name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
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
                                    </Col>
                                    <Col md={2}>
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
                                    </Col>
                                    <Col md={1}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">All</option>
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                            <option value="expired">Expired</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" />
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || employeeFilter || typeFilter || categoryFilter || companyFilter || statusFilter !== 'active') && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredDeductions.length} of {deductions.length} deductions
                                            {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === companyFilter)?.name}</span>}
                                            {employeeFilter && <span className="ms-1">• Employee: {employees.find(e => e.employee_id.toString() === employeeFilter)?.full_name}</span>}
                                            {categoryFilter && <span className="ms-1">• Category: {categoryFilter}</span>}
                                            {typeFilter && <span className="ms-1">• Type: {deductionTypes.find(t => t.id.toString() === typeFilter)?.deduction_name}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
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
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Deduction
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
                                                                        {deduction.employee_name}
                                                                    </span>
                                                                    <small className="text-muted d-block">
                                                                        ID: {deduction.employee_id}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <span className="fw-medium text-dark">
                                                                    {deduction.deduction_type_name}
                                                                </span>
                                                                <br />
                                                                <small className="text-muted">
                                                                    {deduction.calculation_type}
                                                                    {deduction.is_mandatory && <Badge bg="warning" className="ms-1 fs-11">Mandatory</Badge>}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getCategoryBadge(deduction.category)}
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
                                                                    variant="outline-primary"
                                                                    size="sm"
                                                                    onClick={() => handleViewClick(deduction)}
                                                                    className="d-flex align-items-center"
                                                                    title="View deduction details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                                    <span className="d-none d-xl-inline">View</span>
                                                                </Button>

                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="outline-success"
                                                                        size="sm"
                                                                        onClick={() => handleEditClick(deduction)}
                                                                        className="d-flex align-items-center"
                                                                        title="Edit deduction"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                                                        <span className="d-none d-xl-inline">Edit</span>
                                                                    </Button>
                                                                )}

                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="outline-danger"
                                                                        size="sm"
                                                                        onClick={() => handleDeleteClick(deduction)}
                                                                        className="d-flex align-items-center"
                                                                        title="Delete deduction"
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                                                        <span className="d-none d-xl-inline">Delete</span>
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
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="employee"
                                        value={formData.employee}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.employee}
                                    >
                                        <option value="">Select Employee</option>
                                        {employees
                                            .filter(emp => !companyFilter || emp.employee_company_id?.toString() === companyFilter)
                                            .map(employee => (
                                                <option key={employee.employee_id} value={employee.employee_id}>
                                                    {employee.full_name} (ID: {employee.employee_id})
                                                </option>
                                            ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.employee}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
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
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="amount"
                                        value={formData.amount}
                                        onChange={handleInputChange}
                                        placeholder="Enter custom amount or leave blank for default"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.amount}
                                    </Form.Control.Feedback>
                                    <Form.Text className="text-muted">
                                        Leave blank to use default amount from deduction type
                                    </Form.Text>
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
                        </Row>

                        <Row>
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
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAddModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAddSubmit}
                            disabled={submitLoading}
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

                {/* Other modals would follow similar pattern... */}

                <style jsx>{`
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

                    .fs-11 {
                        font-size: 0.6875rem;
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
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeDeductionPage;