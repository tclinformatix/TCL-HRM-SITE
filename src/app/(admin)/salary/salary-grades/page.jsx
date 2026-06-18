'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, ProgressBar } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const SalaryGradeManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Basic States
    const [salaryGrades, setSalaryGrades] = useState([]);
    const [companies, setCompanies] = useState([]);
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
    const [showCloneModal, setShowCloneModal] = useState(false);
    const [showBulkStatusModal, setShowBulkStatusModal] = useState(false);
    const [showStatisticsModal, setShowStatisticsModal] = useState(false);

    const [showCompanySelectionModal, setShowCompanySelectionModal] = useState(false);
    const [selectedCompanyForStats, setSelectedCompanyForStats] = useState('');

    // Form states
    const [selectedGrade, setSelectedGrade] = useState(null);
    const [selectedGrades, setSelectedGrades] = useState([]);
    const [statistics, setStatistics] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        grade_name: '',
        grade_code: '',
        min_salary: '',
        max_salary: '',
        description: '',
        is_active: true
    });
    const [cloneData, setCloneData] = useState({
        source_grade_id: '',
        target_company_id: '',
        new_grade_code: '',
        new_grade_name: ''
    });
    const [bulkStatusData, setBulkStatusData] = useState({
        is_active: true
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
    } = usePagePermissions('salary-grades', ['view', 'create', 'update', 'delete']);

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

    const fetchSalaryGrades = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-grades/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSalaryGrades(data);
            } else {
                throw new Error('Failed to fetch salary grades');
            }
        } catch (error) {
            // console.error('Error fetching salary grades:', error);
            showAlert('Failed to fetch salary grades', 'danger');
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

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchSalaryGrades();
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchSalaryGrades]);

    const fetchStatistics = async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-grades/grade-statistics/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setStatistics(data);
            }
        } catch (error) {
            // console.error('Error fetching statistics:', error);
        }
    };

    const createSalaryGrade = async (gradeData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-grades/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(gradeData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create salary grade');
        }

        return response.json();
    };

    const updateSalaryGrade = async (id, gradeData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-grades/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(gradeData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update salary grade');
        }

        return response.json();
    };

    const deleteSalaryGrade = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-grades/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete salary grade');
        }
    };

    const toggleGradeStatus = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-grades/${id}/toggle-status/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to toggle status');
        }

        return response.json();
    };

    const cloneSalaryGrade = async (cloneData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-grades/clone-grade/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(cloneData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to clone salary grade');
        }

        return response.json();
    };

    const bulkStatusUpdate = async (gradeIds, isActive) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-grades/bulk-status-update/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                grade_ids: gradeIds,
                is_active: isActive
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update status');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            company: '',
            grade_name: '',
            grade_code: '',
            min_salary: '',
            max_salary: '',
            description: '',
            is_active: true
        });
        setFormErrors({});
        setSelectedGrade(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.grade_name) {
            errors.grade_name = 'Grade name is required';
        }
        if (!formData.grade_code) {
            errors.grade_code = 'Grade code is required';
        }
        if (!formData.min_salary || formData.min_salary < 0) {
            errors.min_salary = 'Minimum salary is required and must be non-negative';
        }
        if (!formData.max_salary || formData.max_salary < 0) {
            errors.max_salary = 'Maximum salary is required and must be non-negative';
        }

        if (formData.min_salary && formData.max_salary && parseFloat(formData.min_salary) > parseFloat(formData.max_salary)) {
            errors.max_salary = 'Maximum salary cannot be less than minimum salary';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create salary grades', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (grade) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update salary grades', 'warning');
            return;
        }
        setSelectedGrade(grade);
        setFormData({
            company: grade.company_pk || '',
            grade_name: grade.grade_name || '',
            grade_code: grade.grade_code || '',
            min_salary: grade.min_salary || '',
            max_salary: grade.max_salary || '',
            description: grade.description || '',
            is_active: grade.is_active ?? true
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (grade) => {
        setSelectedGrade(grade);
        setShowViewModal(true);
    };

    const handleDeleteClick = (grade) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete salary grades', 'warning');
            return;
        }
        setSelectedGrade(grade);
        setShowDeleteModal(true);
    };

    const handleCloneClick = (grade) => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to clone salary grades', 'warning');
            return;
        }
        setSelectedGrade(grade);
        setCloneData({
            source_grade_id: grade.id,
            target_company_id: '',
            new_grade_code: '',
            new_grade_name: grade.grade_name + ' (Copy)'
        });
        setShowCloneModal(true);
    };

    const handleToggleStatus = async (grade) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update salary grade status', 'warning');
            return;
        }

        try {
            await toggleGradeStatus(grade.id);
            await fetchSalaryGrades();
            showAlert(`Salary grade ${grade.is_active ? 'deactivated' : 'activated'} successfully!`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        }
    };

    const handleStatisticsClick = async (companyId) => {
        await fetchStatistics(companyId);
        setShowStatisticsModal(true);
    };

    const handleBulkStatusClick = () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update salary grade status', 'warning');
            return;
        }
        if (selectedGrades.length === 0) {
            showAlert('Please select salary grades to update', 'warning');
            return;
        }
        setBulkStatusData({ is_active: true });
        setShowBulkStatusModal(true);
    };

    // Form submit handlers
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
            await createSalaryGrade(formData);
            setShowAddModal(false);
            resetForm();
            await fetchSalaryGrades();
            showAlert('Salary grade created successfully!', 'success');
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
            await updateSalaryGrade(selectedGrade.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchSalaryGrades();
            showAlert('Salary grade updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteSalaryGrade(selectedGrade.id);
            setShowDeleteModal(false);
            await fetchSalaryGrades();
            showAlert('Salary grade deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedGrade(null);
        }
    };

    const handleCloneSubmit = async () => {
        if (!cloneData.target_company_id || !cloneData.new_grade_code) {
            showAlert('Please fill all required fields', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            await cloneSalaryGrade(cloneData);
            setShowCloneModal(false);
            await fetchSalaryGrades();
            showAlert('Salary grade cloned successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkStatusSubmit = async () => {
        setSubmitLoading(true);
        try {
            await bulkStatusUpdate(selectedGrades, bulkStatusData.is_active);
            setShowBulkStatusModal(false);
            setSelectedGrades([]);
            await fetchSalaryGrades();
            showAlert('Status updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleCompanyStatsSubmit = async () => {
        if (!selectedCompanyForStats) {
            showAlert('Please select a company', 'warning');
            return;
        }

        setShowCompanySelectionModal(false);
        await fetchStatistics(selectedCompanyForStats);
        setShowStatisticsModal(true);
    };

    // ==================== COMPUTED VALUES ====================

    const filteredGrades = useMemo(() => {
        return salaryGrades.filter(grade => {
            const matchesSearch = searchTerm === '' ||
                grade.grade_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                grade.grade_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                grade.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || grade.company_name === companyFilter;
            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && grade.is_active) ||
                (statusFilter === 'inactive' && !grade.is_active);

            return matchesSearch && matchesCompany && matchesStatus;
        });
    }, [salaryGrades, searchTerm, companyFilter, statusFilter]);

    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(salaryGrades.map(grade => grade.company_name).filter(Boolean))];
        return { companyNames };
    }, [salaryGrades]);

    // Pagination
    const totalPages = Math.ceil(filteredGrades.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentGrades = filteredGrades.slice(startIndex, endIndex);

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

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Salary Grade Management" />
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
                <PageTitle subName="Payroll Management" title="Salary Grade Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading salary grades...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="salary-grades" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Salary Grade Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Salary Grades</CardTitle>
                                    <div className="d-flex gap-2">
                                        <AppButton variant="outline-info" size="sm" onClick={() => {
                                            setSelectedCompanyForStats('');
                                            setShowCompanySelectionModal(true);
                                        }}>
                                            <IconifyIcon icon="solar:chart-2-broken" className="me-1" />
                                            Statistics
                                        </AppButton>
                                        {uiPermissions.canCreate && (
                                            <AppButton variant="primary" size="sm" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Grade
                                            </AppButton>
                                        )}
                                        {uiPermissions.canUpdate && selectedGrades.length > 0 && (
                                            <AppButton variant="warning" size="sm" onClick={handleBulkStatusClick}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Update Status ({selectedGrades.length})
                                            </AppButton>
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
                                                placeholder="Search grades..."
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
                                        <AppButton
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !statusFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </AppButton>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || statusFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredGrades.length} of {salaryGrades.length} salary grades
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentGrades.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:medal-ribbon-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Salary Grades Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredGrades.length === 0 && salaryGrades.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating salary grades for your companies"
                                            }
                                        </p>
                                        {filteredGrades.length === 0 && salaryGrades.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <AppButton variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Grade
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
                                                    <th style={{ width: '30px' }}>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={selectedGrades.length === currentGrades.length && currentGrades.length > 0}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setSelectedGrades(currentGrades.map(g => g.id));
                                                                } else {
                                                                    setSelectedGrades([]);
                                                                }
                                                            }}
                                                        />
                                                    </th>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Grade</th>
                                                    <th>Company</th>
                                                    <th>Salary Range</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentGrades.map((grade, idx) => (
                                                    <tr key={grade.id}>
                                                        <td>
                                                            <Form.Check
                                                                type="checkbox"
                                                                checked={selectedGrades.includes(grade.id)}
                                                                onChange={(e) => {
                                                                    if (e.target.checked) {
                                                                        setSelectedGrades([...selectedGrades, grade.id]);
                                                                    } else {
                                                                        setSelectedGrades(selectedGrades.filter(id => id !== grade.id));
                                                                    }
                                                                }}
                                                            />
                                                        </td>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:medal-ribbon-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {grade.grade_name}
                                                                    </span>
                                                                    <small className="text-muted d-block">
                                                                        Code: {grade.grade_code}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {grade.company_name}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    {formatCurrency(grade.min_salary)} - {formatCurrency(grade.max_salary)}
                                                                </div>
                                                                <small className="text-muted">
                                                                    Range: {formatCurrency(grade.max_salary - grade.min_salary)}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <button
                                                                className="btn btn-link p-0 border-0"
                                                                onClick={() => handleToggleStatus(grade)}
                                                                disabled={!uiPermissions.canUpdate}
                                                                style={{ textDecoration: 'none' }}
                                                            >
                                                                {getStatusBadge(grade.is_active)}
                                                            </button>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <AppButton
                                                                    variant="light"
                                                                    title="View Grade"
                                                                    onClick={() => handleViewClick(grade)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-primary"
                                                                        title="Edit Grade"
                                                                        onClick={() => handleEditClick(grade)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canCreate && (
                                                                    <AppButton
                                                                        variant="soft-warning"
                                                                        title="Clone Grade"
                                                                        onClick={() => handleCloneClick(grade)}
                                                                    >
                                                                        <IconifyIcon icon="solar:copy-broken" className="align-middle fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        title="Delete Grade"
                                                                        onClick={() => handleDeleteClick(grade)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredGrades.length)} of {filteredGrades.length} grades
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

                {/* View Grade Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Salary Grade Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedGrade && (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Grade Name</label>
                                        <p className="text-muted mb-0">{selectedGrade.grade_name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Grade Code</label>
                                        <p className="text-muted mb-0">{selectedGrade.grade_code}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Company</label>
                                        <p className="text-muted mb-0">{selectedGrade.company_name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Status</label>
                                        <div>{getStatusBadge(selectedGrade.is_active)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Minimum Salary</label>
                                        <p className="text-muted mb-0">{formatCurrency(selectedGrade.min_salary)}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Maximum Salary</label>
                                        <p className="text-muted mb-0">{formatCurrency(selectedGrade.max_salary)}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Salary Range</label>
                                        <p className="text-muted mb-0">{formatCurrency(selectedGrade.max_salary - selectedGrade.min_salary)}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Created Date</label>
                                        <p className="text-muted mb-0">{new Date(selectedGrade.created_at).toLocaleDateString()}</p>
                                    </div>
                                </Col>
                                {selectedGrade.description && (
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Description</label>
                                            <p className="text-muted mb-0">{selectedGrade.description}</p>
                                        </div>
                                    </Col>
                                )}
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedGrade);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Grade
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Add Grade Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Salary Grade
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
                                    <Form.Label>Grade Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="grade_name"
                                        value={formData.grade_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Senior Manager"
                                        isInvalid={!!formErrors.grade_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.grade_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Grade Code <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="grade_code"
                                        value={formData.grade_code}
                                        onChange={handleInputChange}
                                        placeholder="e.g., SM01"
                                        isInvalid={!!formErrors.grade_code}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.grade_code}
                                    </Form.Control.Feedback>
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
                                    <Form.Label>Minimum Salary <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="min_salary"
                                        value={formData.min_salary}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.min_salary}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.min_salary}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Maximum Salary <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="max_salary"
                                        value={formData.max_salary}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.max_salary}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.max_salary}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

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
                        <AppButton variant="secondary" onClick={() => setShowAddModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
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
                                    Create Grade
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Grade Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Salary Grade
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedGrade?.company_name || ''}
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
                                    <Form.Label>Grade Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="grade_name"
                                        value={formData.grade_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Senior Manager"
                                        isInvalid={!!formErrors.grade_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.grade_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Grade Code <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="grade_code"
                                        value={formData.grade_code}
                                        onChange={handleInputChange}
                                        placeholder="e.g., SM01"
                                        isInvalid={!!formErrors.grade_code}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.grade_code}
                                    </Form.Control.Feedback>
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
                                    <Form.Label>Minimum Salary <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="min_salary"
                                        value={formData.min_salary}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.min_salary}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.min_salary}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Maximum Salary <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="max_salary"
                                        value={formData.max_salary}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.max_salary}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.max_salary}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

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
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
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
                                    Update Grade
                                </>
                            )}
                        </AppButton>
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
                        {selectedGrade && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this salary grade? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:medal-ribbon-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedGrade.grade_name}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedGrade.company_name} • {selectedGrade.grade_code}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="alert alert-warning mt-3 mb-0">
                                    <small>
                                        <strong>Warning:</strong> Deleting this salary grade may affect related salary structures and employees.
                                    </small>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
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
                                    Delete Grade
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Clone Grade Modal */}
                <Modal show={showCloneModal} onHide={() => setShowCloneModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:copy-broken" className="me-2" />
                            Clone Salary Grade
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedGrade && (
                            <div>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Source Grade</label>
                                    <div className="bg-light p-3 rounded">
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:medal-ribbon-broken" className="text-primary fs-18" />
                                            </div>
                                            <div>
                                                <h6 className="mb-1">{selectedGrade.grade_name}</h6>
                                                <p className="text-muted mb-0">
                                                    {selectedGrade.company_name} • {selectedGrade.grade_code}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>Target Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={cloneData.target_company_id}
                                        onChange={(e) => setCloneData({ ...cloneData, target_company_id: e.target.value })}
                                    >
                                        <option value="">Select Target Company</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>New Grade Code <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={cloneData.new_grade_code}
                                        onChange={(e) => setCloneData({ ...cloneData, new_grade_code: e.target.value })}
                                        placeholder="Enter unique grade code"
                                    />
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>New Grade Name</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={cloneData.new_grade_name}
                                        onChange={(e) => setCloneData({ ...cloneData, new_grade_name: e.target.value })}
                                        placeholder="Leave blank to use original name"
                                    />
                                </Form.Group>

                                <div className="alert alert-info">
                                    <small>
                                        <strong>Note:</strong> All grade configuration will be copied to the target company.
                                        You can modify them later if needed.
                                    </small>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCloneModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="warning"
                            onClick={handleCloneSubmit}
                            disabled={submitLoading || !cloneData.target_company_id || !cloneData.new_grade_code}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Cloning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:copy-broken" className="me-1" />
                                    Clone Grade
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Status Update Modal */}
                <Modal show={showBulkStatusModal} onHide={() => setShowBulkStatusModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                            Bulk Status Update
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Selected Grades</label>
                            <div className="bg-light p-3 rounded">
                                <p className="mb-0 text-muted">{selectedGrades.length} grades selected</p>
                            </div>
                        </div>

                        <Form.Group className="mb-3">
                            <Form.Label>New Status</Form.Label>
                            <Form.Check
                                type="radio"
                                label="Active"
                                name="status"
                                checked={bulkStatusData.is_active === true}
                                onChange={() => setBulkStatusData({ ...bulkStatusData, is_active: true })}
                            />
                            <Form.Check
                                type="radio"
                                label="Inactive"
                                name="status"
                                checked={bulkStatusData.is_active === false}
                                onChange={() => setBulkStatusData({ ...bulkStatusData, is_active: false })}
                            />
                        </Form.Group>

                        <div className="alert alert-warning">
                            <small>
                                <strong>Warning:</strong> This will update the status of all selected salary grades.
                            </small>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowBulkStatusModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="warning"
                            onClick={handleBulkStatusSubmit}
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
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Update Status
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                <Modal show={showCompanySelectionModal} onHide={() => setShowCompanySelectionModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:buildings-broken" className="me-2" />
                            Select Company for Statistics
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={selectedCompanyForStats}
                                onChange={(e) => setSelectedCompanyForStats(e.target.value)}
                            >
                                <option value="">Select a company</option>
                                {companies.map(company => (
                                    <option key={company.id} value={company.id}>
                                        {company.name}
                                    </option>
                                ))}
                            </Form.Select>
                            <Form.Text className="text-muted">
                                Select a company to view salary grade statistics
                            </Form.Text>
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCompanySelectionModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleCompanyStatsSubmit}
                            disabled={!selectedCompanyForStats}
                        >
                            <IconifyIcon icon="solar:chart-2-broken" className="me-1" />
                            View Statistics
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                <Modal show={showStatisticsModal} onHide={() => setShowStatisticsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                            Salary Grade Statistics - {companies.find(c => c.id == selectedCompanyForStats)?.name || 'Company'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {statistics ? (
                            <Row>
                                <Col md={6}>
                                    <Card className="border-0 bg-light">
                                        <Card.Body className="text-center">
                                            <div className="avatar-lg bg-primary bg-opacity-10 rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:medal-ribbon-broken" className="text-primary fs-24" />
                                            </div>
                                            <h4 className="mb-1">{statistics.total_grades}</h4>
                                            <p className="text-muted mb-0">Total Grades</p>
                                        </Card.Body>
                                    </Card>
                                </Col>
                                <Col md={6}>
                                    <Card className="border-0 bg-light">
                                        <Card.Body className="text-center">
                                            <div className="avatar-lg bg-success bg-opacity-10 rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24" />
                                            </div>
                                            <h4 className="mb-1">{statistics.active_grades}</h4>
                                            <p className="text-muted mb-0">Active Grades</p>
                                        </Card.Body>
                                    </Card>
                                </Col>
                                <Col md={6}>
                                    <Card className="border-0 bg-light">
                                        <Card.Body className="text-center">
                                            <div className="avatar-lg bg-secondary bg-opacity-10 rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:close-circle-broken" className="text-secondary fs-24" />
                                            </div>
                                            <h4 className="mb-1">{statistics.inactive_grades}</h4>
                                            <p className="text-muted mb-0">Inactive Grades</p>
                                        </Card.Body>
                                    </Card>
                                </Col>
                                <Col md={6}>
                                    <Card className="border-0 bg-light">
                                        <Card.Body className="text-center">
                                            <div className="avatar-lg bg-info bg-opacity-10 rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-info fs-24" />
                                            </div>
                                            <h6 className="mb-1">
                                                {formatCurrency(statistics.min_salary_range?.min_salary || 0)} - {formatCurrency(statistics.min_salary_range?.max_salary || 0)}
                                            </h6>
                                            <p className="text-muted mb-0">Salary Range</p>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            </Row>
                        ) : (
                            <div className="text-center py-4">
                                <div className="spinner-border text-primary" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                <p className="text-muted mt-2">Loading statistics...</p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowStatisticsModal(false)}>
                            Close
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

export default SalaryGradeManagementPage;