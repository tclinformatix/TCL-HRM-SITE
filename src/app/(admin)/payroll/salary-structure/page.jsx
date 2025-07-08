'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, ProgressBar } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const SalaryStructureManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Basic States
    const [salaryStructures, setSalaryStructures] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [salaryGrades, setSalaryGrades] = useState([]);
    const [allowanceTypes, setAllowanceTypes] = useState([]);
    const [deductionTypes, setDeductionTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showCopyModal, setShowCopyModal] = useState(false);
    const [showValidationModal, setShowValidationModal] = useState(false);
    const [showBreakdownModal, setShowBreakdownModal] = useState(false);
    const [showCompareModal, setShowCompareModal] = useState(false);

    // Form states
    const [selectedStructure, setSelectedStructure] = useState(null);
    const [selectedStructures, setSelectedStructures] = useState([]);
    const [validationResult, setValidationResult] = useState(null);
    const [salaryBreakdown, setSalaryBreakdown] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        structure_name: '',
        salary_grade: '',
        base_salary: '',
        hourly_rate: '',
        description: '',
        is_active: true,
        allowances: [],
        deductions: []
    });
    const [copyData, setCopyData] = useState({
        new_name: '',
        company_id: '',
        copy_allowances: true,
        copy_deductions: true
    });
    const [compareData, setCompareData] = useState({
        structure_ids: [],
        base_salary: ''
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
    } = usePagePermissions('salary-structures', ['view', 'create', 'update', 'delete']);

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
            fetchSalaryStructures();
            fetchRelatedData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // ==================== API FUNCTIONS ====================

    const fetchSalaryStructures = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSalaryStructures(data);
            } else {
                throw new Error('Failed to fetch salary structures');
            }
        } catch (error) {
            console.error('Error fetching salary structures:', error);
            showAlert('Failed to fetch salary structures', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchRelatedData = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/get-related-data/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data.companies || []);
                setSalaryGrades(data.salary_grades || []);
            }
        } catch (error) {
            console.error('Error fetching related data:', error);
        }
    };

    const fetchStructureDetails = async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/${id}/fetch-salary-structure/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.error('Error fetching structure details:', error);
        }
        return null;
    };

    const validateStructure = async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/${id}/validate/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setValidationResult(data.validation);
                setShowValidationModal(true);
            }
        } catch (error) {
            console.error('Error validating structure:', error);
            showAlert('Failed to validate structure', 'danger');
        }
    };

    const calculateBreakdown = async (id, customBaseSalary = null) => {
        try {
            let url = `${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/${id}/calculate-breakdown/`;
            if (customBaseSalary) {
                url += `?base_salary=${customBaseSalary}`;
            }

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSalaryBreakdown(data);
                setShowBreakdownModal(true);
            }
        } catch (error) {
            console.error('Error calculating breakdown:', error);
            showAlert('Failed to calculate salary breakdown', 'danger');
        }
    };

    const createSalaryStructure = async (structureData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(structureData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create salary structure');
        }

        return response.json();
    };

    const updateSalaryStructure = async (id, structureData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(structureData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update salary structure');
        }

        return response.json();
    };

    const deleteSalaryStructure = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete salary structure');
        }
    };

    const copyStructure = async (id, copyData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/${id}/copy/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(copyData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to copy salary structure');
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
            company: '',
            structure_name: '',
            salary_grade: '',
            base_salary: '',
            hourly_rate: '',
            description: '',
            is_active: true,
            allowances: [],
            deductions: []
        });
        setFormErrors({});
        setSelectedStructure(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.structure_name) {
            errors.structure_name = 'Structure name is required';
        }
        if (!formData.base_salary && !formData.hourly_rate) {
            errors.salary = 'Either base salary or hourly rate is required';
        }
        if (formData.base_salary && formData.hourly_rate) {
            errors.salary = 'Cannot provide both base salary and hourly rate';
        }
        if (formData.base_salary && formData.base_salary <= 0) {
            errors.base_salary = 'Base salary must be greater than zero';
        }
        if (formData.hourly_rate && formData.hourly_rate <= 0) {
            errors.hourly_rate = 'Hourly rate must be greater than zero';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create salary structures', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = async (structure) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update salary structures', 'warning');
            return;
        }

        const details = await fetchStructureDetails(structure.id);
        if (details) {
            setSelectedStructure(details);
            setFormData({
                company: details.company || '',
                structure_name: details.structure_name || '',
                salary_grade: details.salary_grade || '',
                base_salary: details.base_salary || '',
                hourly_rate: details.hourly_rate || '',
                description: details.description || '',
                is_active: details.is_active ?? true,
                allowances: details.allowances || [],
                deductions: details.deductions || []
            });
            setFormErrors({});
            setShowEditModal(true);
        }
    };

    const handleViewClick = async (structure) => {
        const details = await fetchStructureDetails(structure.id);
        if (details) {
            setSelectedStructure(details);
            setShowViewModal(true);
        }
    };

    const handleDeleteClick = (structure) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete salary structures', 'warning');
            return;
        }
        setSelectedStructure(structure);
        setShowDeleteModal(true);
    };

    const handleCopyClick = (structure) => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to copy salary structures', 'warning');
            return;
        }
        setSelectedStructure(structure);
        setCopyData({
            new_name: structure.structure_name + ' (Copy)',
            company_id: '',
            copy_allowances: true,
            copy_deductions: true
        });
        setShowCopyModal(true);
    };

    const handleValidateClick = (structure) => {
        validateStructure(structure.id);
    };

    const handleBreakdownClick = (structure) => {
        calculateBreakdown(structure.id);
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
            await createSalaryStructure(formData);
            setShowAddModal(false);
            resetForm();
            await fetchSalaryStructures();
            showAlert('Salary structure created successfully!', 'success');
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
            await updateSalaryStructure(selectedStructure.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchSalaryStructures();
            showAlert('Salary structure updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteSalaryStructure(selectedStructure.id);
            setShowDeleteModal(false);
            await fetchSalaryStructures();
            showAlert('Salary structure deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedStructure(null);
        }
    };

    const handleCopySubmit = async () => {
        if (!copyData.new_name) {
            showAlert('Please provide a name for the new structure', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            await copyStructure(selectedStructure.id, copyData);
            setShowCopyModal(false);
            await fetchSalaryStructures();
            showAlert('Salary structure copied successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredStructures = useMemo(() => {
        return salaryStructures.filter(structure => {
            const matchesSearch = searchTerm === '' ||
                structure.structure_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                structure.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || structure.company_name === companyFilter;
            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && structure.is_active) ||
                (statusFilter === 'inactive' && !structure.is_active);

            return matchesSearch && matchesCompany && matchesStatus;
        });
    }, [salaryStructures, searchTerm, companyFilter, statusFilter]);

    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(salaryStructures.map(structure => structure.company_name).filter(Boolean))];
        return { companyNames };
    }, [salaryStructures]);

    // Pagination
    const totalPages = Math.ceil(filteredStructures.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentStructures = filteredStructures.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, statusFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setStatusFilter('');
        setCurrentPage(1);
    };

    const getStatusBadge = (isActive) => {
        return isActive ?
            <Badge bg="success" className="fs-12">Active</Badge> :
            <Badge bg="secondary" className="fs-12">Inactive</Badge>;
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const getSalaryDisplay = (structure) => {
        if (structure.base_salary) {
            return `৳${formatCurrency(structure.base_salary)} (Base)`;
        } else if (structure.hourly_rate) {
            return `৳${formatCurrency(structure.hourly_rate)}/hr`;
        }
        return 'Not set';
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Salary Structure Management" />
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
                <PageTitle subName="Payroll Management" title="Salary Structure Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading salary structures...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="salary-structures" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Salary Structure Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Salary Structures</CardTitle>
                                    <div className="d-flex gap-2">
                                        {selectedStructures.length > 0 && (
                                            <Button variant="outline-info" size="sm" onClick={() => setShowCompareModal(true)}>
                                                <IconifyIcon icon="solar:chart-2-broken" className="me-1" />
                                                Compare ({selectedStructures.length})
                                            </Button>
                                        )}
                                        {uiPermissions.canCreate && (
                                            <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Structure
                                            </Button>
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
                                                placeholder="Search structures..."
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
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !statusFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || statusFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredStructures.length} of {salaryStructures.length} salary structures
                                            {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentStructures.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:hierarchy-square-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Salary Structures Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredStructures.length === 0 && salaryStructures.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating salary structures for your companies"
                                            }
                                        </p>
                                        {filteredStructures.length === 0 && salaryStructures.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Structure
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
                                                    <th style={{ width: '30px' }}>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={selectedStructures.length === currentStructures.length && currentStructures.length > 0}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setSelectedStructures(currentStructures.map(s => s.id));
                                                                } else {
                                                                    setSelectedStructures([]);
                                                                }
                                                            }}
                                                        />
                                                    </th>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Structure</th>
                                                    <th>Company</th>
                                                    <th>Salary</th>
                                                    <th>Components</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentStructures.map((structure, idx) => (
                                                    <tr key={structure.id}>
                                                        <td>
                                                            <Form.Check
                                                                type="checkbox"
                                                                checked={selectedStructures.includes(structure.id)}
                                                                onChange={(e) => {
                                                                    if (e.target.checked) {
                                                                        setSelectedStructures([...selectedStructures, structure.id]);
                                                                    } else {
                                                                        setSelectedStructures(selectedStructures.filter(id => id !== structure.id));
                                                                    }
                                                                }}
                                                            />
                                                        </td>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:hierarchy-square-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {structure.structure_name}
                                                                    </span>
                                                                    {structure.salary_grade_name && (
                                                                        <small className="text-muted d-block">
                                                                            Grade: {structure.salary_grade_name}
                                                                        </small>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {structure.company_name}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    {getSalaryDisplay(structure)}
                                                                </div>
                                                                <small className="text-muted">
                                                                    Type: {structure.salary_type === 'BASE_SALARY' ? 'Monthly' : 'Hourly'}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Badge bg="info" className="fs-11">
                                                                    {structure.allowances_count || 0} Allowances
                                                                </Badge>
                                                                <Badge bg="warning" className="fs-11">
                                                                    {structure.deductions_count || 0} Deductions
                                                                </Badge>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getStatusBadge(structure.is_active)}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Structure"
                                                                    onClick={() => handleViewClick(structure)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </Button>
                                                                <Button
                                                                    variant="soft-info"
                                                                    size="sm"
                                                                    title="Calculate Breakdown"
                                                                    onClick={() => handleBreakdownClick(structure)}
                                                                >
                                                                    <IconifyIcon icon="solar:calculator-broken" className="align-middle fs-16" />
                                                                </Button>
                                                                <Button
                                                                    variant="soft-success"
                                                                    size="sm"
                                                                    title="Validate Structure"
                                                                    onClick={() => handleValidateClick(structure)}
                                                                >
                                                                    <IconifyIcon icon="solar:shield-check-broken" className="align-middle fs-16" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Structure"
                                                                        onClick={() => handleEditClick(structure)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canCreate && (
                                                                    <Button
                                                                        variant="soft-warning"
                                                                        size="sm"
                                                                        title="Copy Structure"
                                                                        onClick={() => handleCopyClick(structure)}
                                                                    >
                                                                        <IconifyIcon icon="solar:copy-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Structure"
                                                                        onClick={() => handleDeleteClick(structure)}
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredStructures.length)} of {filteredStructures.length} structures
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

                {/* View Structure Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Salary Structure Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedStructure && (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Structure Name</label>
                                        <p className="text-muted mb-0">{selectedStructure.structure_name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Company</label>
                                        <p className="text-muted mb-0">{selectedStructure.company_name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Salary Grade</label>
                                        <p className="text-muted mb-0">{selectedStructure.salary_grade_name || 'Not assigned'}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Status</label>
                                        <div>{getStatusBadge(selectedStructure.is_active)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Base Salary</label>
                                        <p className="text-muted mb-0">
                                            {selectedStructure.base_salary ? `৳${formatCurrency(selectedStructure.base_salary)}` : 'Not set'}
                                        </p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Hourly Rate</label>
                                        <p className="text-muted mb-0">
                                            {selectedStructure.hourly_rate ? `৳${formatCurrency(selectedStructure.hourly_rate)}/hr` : 'Not set'}
                                        </p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Allowances</label>
                                        <p className="text-muted mb-0">{selectedStructure.allowances_count || 0} configured</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Deductions</label>
                                        <p className="text-muted mb-0">{selectedStructure.deductions_count || 0} configured</p>
                                    </div>
                                </Col>
                                {selectedStructure.description && (
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Description</label>
                                            <p className="text-muted mb-0">{selectedStructure.description}</p>
                                        </div>
                                    </Col>
                                )}
                            </Row>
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
                                    handleEditClick(selectedStructure);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Structure
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Add Structure Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Salary Structure
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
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
                                    <Form.Label>Structure Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="structure_name"
                                        value={formData.structure_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Executive Structure"
                                        isInvalid={!!formErrors.structure_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.structure_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Salary Grade</Form.Label>
                                    <Form.Select
                                        name="salary_grade"
                                        value={formData.salary_grade}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Select Salary Grade (Optional)</option>
                                        {salaryGrades
                                            .filter(grade => grade.company == formData.company)
                                            .map(grade => (
                                                <option key={grade.id} value={grade.id}>
                                                    {grade.grade_name} ({grade.grade_code})
                                                </option>
                                            ))}
                                    </Form.Select>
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
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Base Salary</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="base_salary"
                                        value={formData.base_salary}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.base_salary}
                                        disabled={!!formData.hourly_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.base_salary}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Hourly Rate</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="hourly_rate"
                                        value={formData.hourly_rate}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.hourly_rate}
                                        disabled={!!formData.base_salary}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.hourly_rate}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        {formErrors.salary && (
                            <Row>
                                <Col md={12}>
                                    <Alert variant="danger" className="py-2">
                                        {formErrors.salary}
                                    </Alert>
                                </Col>
                            </Row>
                        )}

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="description"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        placeholder="Optional description..."
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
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
                                    Create Structure
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Structure Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Salary Structure
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedStructure?.company_name || ''}
                                        disabled
                                        className="bg-light"
                                    />
                                    <Form.Text className="text-muted">
                                        Company cannot be changed after creation
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Structure Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="structure_name"
                                        value={formData.structure_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Executive Structure"
                                        isInvalid={!!formErrors.structure_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.structure_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Salary Grade</Form.Label>
                                    <Form.Select
                                        name="salary_grade"
                                        value={formData.salary_grade}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Select Salary Grade (Optional)</option>
                                        {salaryGrades
                                            .filter(grade => grade.company == formData.company)
                                            .map(grade => (
                                                <option key={grade.id} value={grade.id}>
                                                    {grade.grade_name} ({grade.grade_code})
                                                </option>
                                            ))}
                                    </Form.Select>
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
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Base Salary</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="base_salary"
                                        value={formData.base_salary}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.base_salary}
                                        disabled={!!formData.hourly_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.base_salary}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Hourly Rate</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="hourly_rate"
                                        value={formData.hourly_rate}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.hourly_rate}
                                        disabled={!!formData.base_salary}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.hourly_rate}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        {formErrors.salary && (
                            <Row>
                                <Col md={12}>
                                    <Alert variant="danger" className="py-2">
                                        {formErrors.salary}
                                    </Alert>
                                </Col>
                            </Row>
                        )}

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="description"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        placeholder="Optional description..."
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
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
                                    Update Structure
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
                        {selectedStructure && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this salary structure? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:hierarchy-square-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedStructure.structure_name}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedStructure.company_name}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="alert alert-warning mt-3 mb-0">
                                    <small>
                                        <strong>Warning:</strong> Deleting this salary structure may affect related employee assignments.
                                    </small>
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
                                    Delete Structure
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Copy Structure Modal */}
                <Modal show={showCopyModal} onHide={() => setShowCopyModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:copy-broken" className="me-2" />
                            Copy Salary Structure
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedStructure && (
                            <div>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Source Structure</label>
                                    <div className="bg-light p-3 rounded">
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:hierarchy-square-broken" className="text-primary fs-18" />
                                            </div>
                                            <div>
                                                <h6 className="mb-1">{selectedStructure.structure_name}</h6>
                                                <p className="text-muted mb-0">
                                                    {selectedStructure.company_name}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>New Structure Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={copyData.new_name}
                                        onChange={(e) => setCopyData({ ...copyData, new_name: e.target.value })}
                                        placeholder="Enter new structure name"
                                    />
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>Target Company</Form.Label>
                                    <Form.Select
                                        value={copyData.company_id}
                                        onChange={(e) => setCopyData({ ...copyData, company_id: e.target.value })}
                                    >
                                        <option value="">Same Company</option>
                                        {companies
                                            .filter(company => company.id !== selectedStructure.company)
                                            .map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                    </Form.Select>
                                    <Form.Text className="text-muted">
                                        Leave blank to copy within the same company
                                    </Form.Text>
                                </Form.Group>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Copy Options</label>
                                    <Form.Check
                                        type="checkbox"
                                        label="Copy Allowances"
                                        checked={copyData.copy_allowances}
                                        onChange={(e) => setCopyData({ ...copyData, copy_allowances: e.target.checked })}
                                    />
                                    <Form.Check
                                        type="checkbox"
                                        label="Copy Deductions"
                                        checked={copyData.copy_deductions}
                                        onChange={(e) => setCopyData({ ...copyData, copy_deductions: e.target.checked })}
                                    />
                                </div>

                                <div className="alert alert-info">
                                    <small>
                                        <strong>Note:</strong> The structure configuration will be copied.
                                        You can modify the new structure after creation.
                                    </small>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCopyModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="warning"
                            onClick={handleCopySubmit}
                            disabled={submitLoading || !copyData.new_name}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Copying...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:copy-broken" className="me-1" />
                                    Copy Structure
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Validation Results Modal */}
                <Modal show={showValidationModal} onHide={() => setShowValidationModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                            Structure Validation Results
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {validationResult && (
                            <div>
                                <div className="mb-4">
                                    <div className={`alert ${validationResult.is_valid ? 'alert-success' : 'alert-warning'} d-flex align-items-center`}>
                                        <IconifyIcon
                                            icon={validationResult.is_valid ? "solar:check-circle-broken" : "solar:danger-triangle-broken"}
                                            className={`fs-20 me-2 ${validationResult.is_valid ? 'text-success' : 'text-warning'}`}
                                        />
                                        <div>
                                            <strong>
                                                {validationResult.is_valid ? 'Structure is Valid' : 'Structure has Issues'}
                                            </strong>
                                            <br />
                                            <small>
                                                {validationResult.is_valid
                                                    ? 'This structure is ready for use and assignment to employees.'
                                                    : 'Please review the issues below and make necessary corrections.'
                                                }
                                            </small>
                                        </div>
                                    </div>
                                </div>

                                {validationResult.errors && validationResult.errors.length > 0 && (
                                    <div className="mb-3">
                                        <h6 className="text-danger mb-2">
                                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                            Errors ({validationResult.errors.length})
                                        </h6>
                                        <div className="list-group list-group-flush">
                                            {validationResult.errors.map((error, index) => (
                                                <div key={index} className="list-group-item border-start border-danger border-3 bg-danger bg-opacity-5">
                                                    <small className="text-danger">{error}</small>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {validationResult.warnings && validationResult.warnings.length > 0 && (
                                    <div className="mb-3">
                                        <h6 className="text-warning mb-2">
                                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                            Warnings ({validationResult.warnings.length})
                                        </h6>
                                        <div className="list-group list-group-flush">
                                            {validationResult.warnings.map((warning, index) => (
                                                <div key={index} className="list-group-item border-start border-warning border-3 bg-warning bg-opacity-5">
                                                    <small className="text-warning">{warning}</small>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {validationResult.recommendations && validationResult.recommendations.length > 0 && (
                                    <div className="mb-3">
                                        <h6 className="text-info mb-2">
                                            <IconifyIcon icon="solar:lightbulb-broken" className="me-1" />
                                            Recommendations ({validationResult.recommendations.length})
                                        </h6>
                                        <div className="list-group list-group-flush">
                                            {validationResult.recommendations.map((recommendation, index) => (
                                                <div key={index} className="list-group-item border-start border-info border-3 bg-info bg-opacity-5">
                                                    <small className="text-info">{recommendation}</small>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowValidationModal(false)}>
                            Close
                        </Button>
                        {selectedStructure && !validationResult?.is_valid && uiPermissions.canUpdate && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowValidationModal(false);
                                    handleEditClick(selectedStructure);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Fix Issues
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Salary Breakdown Modal */}
                <Modal show={showBreakdownModal} onHide={() => setShowBreakdownModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calculator-broken" className="me-2" />
                            Salary Breakdown - {salaryBreakdown?.structure_name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {salaryBreakdown && (
                            <div>
                                {/* Summary Cards */}
                                <Row className="mb-4">
                                    <Col md={3}>
                                        <Card className="border-0 bg-primary bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <div className="avatar-md bg-primary bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-primary fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-primary">৳{formatCurrency(salaryBreakdown.breakdown.base_salary)}</h5>
                                                <p className="text-muted mb-0 fs-12">Base Salary</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-success bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <div className="avatar-md bg-success bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:add-circle-broken" className="text-success fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-success">৳{formatCurrency(salaryBreakdown.breakdown.total_allowances)}</h5>
                                                <p className="text-muted mb-0 fs-12">Total Allowances</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-warning bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <div className="avatar-md bg-warning bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:minus-circle-broken" className="text-warning fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-warning">৳{formatCurrency(salaryBreakdown.breakdown.total_deductions)}</h5>
                                                <p className="text-muted mb-0 fs-12">Total Deductions</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-info bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <div className="avatar-md bg-info bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:hand-money-broken" className="text-info fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-info">৳{formatCurrency(salaryBreakdown.breakdown.net_salary)}</h5>
                                                <p className="text-muted mb-0 fs-12">Net Salary</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                </Row>

                                <Row>
                                    {/* Allowances */}
                                    <Col md={6}>
                                        <Card className="h-100">
                                            <Card.Header className="bg-success bg-opacity-10 border-success border-opacity-25">
                                                <h6 className="mb-0 text-success">
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Allowances ({salaryBreakdown.breakdown.allowance_details?.length || 0})
                                                </h6>
                                            </Card.Header>
                                            <Card.Body className="p-0">
                                                {salaryBreakdown.breakdown.allowance_details && salaryBreakdown.breakdown.allowance_details.length > 0 ? (
                                                    <div className="table-responsive">
                                                        <table className="table table-sm mb-0">
                                                            <thead className="bg-light">
                                                                <tr>
                                                                    <th>Allowance</th>
                                                                    <th>Type</th>
                                                                    <th className="text-end">Amount</th>
                                                                    <th className="text-center">Taxable</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {salaryBreakdown.breakdown.allowance_details.map((allowance, index) => (
                                                                    <tr key={index}>
                                                                        <td>
                                                                            <span className="fw-medium">{allowance.name}</span>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={allowance.type === 'FIXED' ? 'primary' : 'info'} className="fs-11">
                                                                                {allowance.type}
                                                                            </Badge>
                                                                        </td>
                                                                        <td className="text-end">৳{formatCurrency(allowance.amount)}</td>
                                                                        <td className="text-center">
                                                                            {allowance.is_taxable ? (
                                                                                <IconifyIcon icon="solar:check-circle-broken" className="text-success" />
                                                                            ) : (
                                                                                <IconifyIcon icon="solar:close-circle-broken" className="text-danger" />
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-3 text-muted">
                                                        <IconifyIcon icon="solar:inbox-broken" className="fs-24 mb-2" />
                                                        <p className="mb-0">No allowances configured</p>
                                                    </div>
                                                )}
                                            </Card.Body>
                                        </Card>
                                    </Col>

                                    {/* Deductions */}
                                    <Col md={6}>
                                        <Card className="h-100">
                                            <Card.Header className="bg-warning bg-opacity-10 border-warning border-opacity-25">
                                                <h6 className="mb-0 text-warning">
                                                    <IconifyIcon icon="solar:minus-circle-broken" className="me-1" />
                                                    Deductions ({salaryBreakdown.breakdown.deduction_details?.length || 0})
                                                </h6>
                                            </Card.Header>
                                            <Card.Body className="p-0">
                                                {salaryBreakdown.breakdown.deduction_details && salaryBreakdown.breakdown.deduction_details.length > 0 ? (
                                                    <div className="table-responsive">
                                                        <table className="table table-sm mb-0">
                                                            <thead className="bg-light">
                                                                <tr>
                                                                    <th>Deduction</th>
                                                                    <th>Category</th>
                                                                    <th>Type</th>
                                                                    <th className="text-end">Amount</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {salaryBreakdown.breakdown.deduction_details.map((deduction, index) => (
                                                                    <tr key={index}>
                                                                        <td>
                                                                            <span className="fw-medium">{deduction.name}</span>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg="secondary" className="fs-11">
                                                                                {deduction.category}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={deduction.type === 'FIXED' ? 'primary' : 'info'} className="fs-11">
                                                                                {deduction.type}
                                                                            </Badge>
                                                                        </td>
                                                                        <td className="text-end">৳{formatCurrency(deduction.amount)}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-3 text-muted">
                                                        <IconifyIcon icon="solar:inbox-broken" className="fs-24 mb-2" />
                                                        <p className="mb-0">No deductions configured</p>
                                                    </div>
                                                )}
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                </Row>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowBreakdownModal(false)}>
                            Close
                        </Button>
                        <Button
                            variant="primary"
                            onClick={() => {
                                // TODO: Implement payslip preview
                                showAlert('Payslip preview feature coming soon!', 'info');
                            }}
                        >
                            <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                            Preview Payslip
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Compare Structures Modal */}
                <Modal show={showCompareModal} onHide={() => setShowCompareModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                            Compare Salary Structures
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="mb-3">
                            <Form.Group>
                                <Form.Label>Custom Base Salary (Optional)</Form.Label>
                                <Form.Control
                                    type="number"
                                    placeholder="Enter amount to compare with custom base salary"
                                    value={compareData.base_salary}
                                    onChange={(e) => setCompareData({ ...compareData, base_salary: e.target.value })}
                                    step="0.01"
                                    min="0"
                                />
                                <Form.Text className="text-muted">
                                    Leave blank to use each structure's default base salary
                                </Form.Text>
                            </Form.Group>
                        </div>

                        <div className="alert alert-info">
                            <small>
                                <strong>Selected Structures:</strong> {selectedStructures.length} structures will be compared.
                                Click "Compare Now" to see detailed breakdown comparison.
                            </small>
                        </div>

                        {/* TODO: Implement comparison results display */}
                        <div className="text-center py-4">
                            <IconifyIcon icon="solar:chart-2-broken" className="fs-48 text-muted mb-3" />
                            <h5 className="text-muted">Comparison Results</h5>
                            <p className="text-muted">Detailed comparison will be displayed here</p>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCompareModal(false)}>
                            Close
                        </Button>
                        <Button
                            variant="primary"
                            onClick={() => {
                                // TODO: Implement structure comparison
                                showAlert('Structure comparison feature coming soon!', 'info');
                            }}
                        >
                            <IconifyIcon icon="solar:chart-2-broken" className="me-1" />
                            Compare Now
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

                    .fs-20 {
                        font-size: 1.25rem;
                    }

                    .fs-24 {
                        font-size: 1.5rem;
                    }

                    .fs-48 {
                        font-size: 3rem;
                    }
                    
                    .avatar-lg {
                        width: 64px;
                        height: 64px;
                        font-size: 1.5rem;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default SalaryStructureManagementPage;