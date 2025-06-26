'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Tab, Tabs } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const LeavePolicyManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Cache refs for API data
    const companiesCache = useRef(null);
    const initialDataFetched = useRef(false);

    // Enhanced loading states
    const [loadingStates, setLoadingStates] = useState({
        initial: true,
        companies: false,
        policies: false
    });

    const [tabValidationState, setTabValidationState] = useState({
        basic: false,
        settings: false
    });

    const [policies, setPolicies] = useState([]);
    const [companies, setCompanies] = useState([]);

    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [leaveTypeFilter, setLeaveTypeFilter] = useState('');
    const [paidFilter, setPaidFilter] = useState('');
    const [approvalFilter, setApprovalFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedPolicy, setSelectedPolicy] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        leave_type: '',
        leave_days_per_year: 0,
        max_carry_forward_days: 0,
        is_paid: true,
        requires_approval: true,
        is_department_lead_first_signatory: true,
        terms_and_conditions: ''
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('leave-policy', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    // Common leave types
    const LEAVE_TYPES = [
        'Annual Leave',
        'Sick Leave',
        'Maternity Leave',
        'Paternity Leave',
        'Casual Leave',
        'Emergency Leave',
        'Study Leave',
        'Bereavement Leave',
        'Compensatory Off',
        'Sabbatical Leave'
    ];

    // Optimized loading state setter
    const updateLoadingState = useCallback((key, value) => {
        setLoadingStates(prev => ({ ...prev, [key]: value }));
    }, []);

    // Optimized alert function
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // Optimized companies fetching with caching
    const fetchCompanies = useCallback(async () => {
        if (companiesCache.current) {
            setCompanies(companiesCache.current);
            return companiesCache.current;
        }

        try {
            updateLoadingState('companies', true);
            console.log('Fetching companies...');

            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                companiesCache.current = data;
                setCompanies(data);
                console.log('Companies fetched:', data.length, 'companies');
                return data;
            }
            throw new Error('Failed to fetch companies');
        } catch (error) {
            console.error('Error fetching companies:', error);
            showAlert('Failed to load companies', 'danger');
            const fallbackData = [
                { id: 1, name: 'TechCorp Ltd' },
                { id: 2, name: 'InnovateHub Inc' }
            ];
            setCompanies(fallbackData);
            return fallbackData;
        } finally {
            updateLoadingState('companies', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Optimized policies fetching
    const fetchPolicies = useCallback(async () => {
        try {
            updateLoadingState('policies', true);
            console.log('Fetching leave policies...');

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const policies = Array.isArray(data) ? data : (data.results || data.data || []);
                setPolicies(policies);
                console.log('Policies fetched:', policies.length, 'policies');
            } else {
                throw new Error('Failed to fetch leave policies');
            }
        } catch (error) {
            console.error('Error fetching policies:', error);
            showAlert('Failed to fetch leave policies', 'danger');
        } finally {
            updateLoadingState('policies', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Unified initial data fetching
    const fetchInitialData = useCallback(async () => {
        if (initialDataFetched.current) {
            console.log('Initial data already fetched, skipping...');
            return;
        }

        try {
            console.log('Starting initial data fetch...');
            updateLoadingState('initial', true);
            initialDataFetched.current = true;

            // Fetch companies first, then policies
            await fetchCompanies();
            await fetchPolicies();

            console.log('Initial data fetch completed successfully');
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchCompanies, fetchPolicies, updateLoadingState, showAlert]);

    // Initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission, skipping data load');
            updateLoadingState('initial', false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    const validateTab = (tabKey, currentFormData = formData) => {
        switch (tabKey) {
            case 'basic':
                return !!(
                    currentFormData.company &&
                    currentFormData.leave_type?.trim() &&
                    currentFormData.leave_days_per_year >= 0 &&
                    currentFormData.max_carry_forward_days >= 0 &&
                    currentFormData.max_carry_forward_days <= currentFormData.leave_days_per_year
                );
            case 'settings':
                return true; // Settings tab is always valid as all fields are optional booleans
            default:
                return false;
        }
    };

    const updateTabValidationState = (currentFormData = formData) => {
        setTabValidationState({
            basic: validateTab('basic', currentFormData),
            settings: validateTab('settings', currentFormData)
        });
    };

    // API Functions
    const createPolicy = async (policyData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(policyData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to create leave policy');
        }

        return response.json();
    };

    const updatePolicy = async (id, policyData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(policyData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to update leave policy');
        }

        return response.json();
    };

    const deletePolicy = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to delete leave policy');
        }
    };

    const resetForm = () => {
        setFormData({
            company: '',
            leave_type: '',
            leave_days_per_year: 0,
            max_carry_forward_days: 0,
            is_paid: true,
            requires_approval: true,
            is_department_lead_first_signatory: true,
            terms_and_conditions: ''
        });
        setFormErrors({});
        setSelectedPolicy(null);
        setTabValidationState({
            basic: false,
            settings: false
        });
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.leave_type.trim()) {
            errors.leave_type = 'Leave type is required';
        }

        if (formData.leave_days_per_year < 0) {
            errors.leave_days_per_year = 'Leave days per year cannot be negative';
        }

        if (formData.max_carry_forward_days < 0) {
            errors.max_carry_forward_days = 'Max carry forward days cannot be negative';
        }

        if (formData.max_carry_forward_days > formData.leave_days_per_year) {
            errors.max_carry_forward_days = 'Carry forward days cannot exceed total leave days';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave policies', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (policy) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update leave policies', 'warning');
            return;
        }
        setSelectedPolicy(policy);
        const newFormData = {
            company: policy.company || '',
            leave_type: policy.leave_type || '',
            leave_days_per_year: policy.leave_days_per_year || 0,
            max_carry_forward_days: policy.max_carry_forward_days || 0,
            is_paid: policy.is_paid !== undefined ? policy.is_paid : true,
            requires_approval: policy.requires_approval !== undefined ? policy.requires_approval : true,
            is_department_lead_first_signatory: policy.is_department_lead_first_signatory !== undefined ? policy.is_department_lead_first_signatory : true,
            terms_and_conditions: policy.terms_and_conditions || ''
        };
        setFormData(newFormData);
        setFormErrors({});
        updateTabValidationState(newFormData);
        setShowEditModal(true);
    };

    const TabHeader = ({ eventKey, children, isValid, hasError }) => (
        <div className="d-flex align-items-center">
            {children}
            {isValid ? (
                <span className="ms-2 text-success">
                    <IconifyIcon icon="solar:check-circle-bold" className="fs-16" />
                </span>
            ) : hasError ? (
                <span className="ms-2 text-danger">
                    <IconifyIcon icon="solar:close-circle-bold" className="fs-16" />
                </span>
            ) : (
                <span className="ms-2 text-warning">
                    <IconifyIcon icon="solar:clock-circle-broken" className="fs-16" />
                </span>
            )}
        </div>
    );

    const handleViewClick = (policy) => {
        setSelectedPolicy(policy);
        setShowViewModal(true);
    };

    const handleDeleteClick = (policy) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete leave policies', 'warning');
            return;
        }
        setSelectedPolicy(policy);
        setShowDeleteModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        const newFormData = {
            ...formData,
            [name]: type === 'checkbox' ? checked : (type === 'number' ? parseInt(value) || 0 : value)
        };
        setFormData(newFormData);

        // Clear error when user starts typing
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }

        // Update tab validation state
        updateTabValidationState(newFormData);
    };

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createPolicy(formData);
            setShowAddModal(false);
            resetForm();
            await fetchPolicies();
            showAlert('Leave policy created successfully!', 'success');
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
            await updatePolicy(selectedPolicy.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchPolicies();
            showAlert('Leave policy updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deletePolicy(selectedPolicy.id);
            setShowDeleteModal(false);
            await fetchPolicies();
            showAlert('Leave policy deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedPolicy(null);
        }
    };

    // Get company name by ID
    const getCompanyName = useCallback((companyId) => {
        const company = companies.find(c => c.id == companyId);
        return company ? company.name : 'Unknown Company';
    }, [companies]);

    // Enhanced filtered policies
    const filteredPolicies = useMemo(() => {
        return policies.filter(policy => {
            const matchesSearch = searchTerm === '' ||
                policy.leave_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                policy.terms_and_conditions?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                getCompanyName(policy.company).toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || policy.company == companyFilter;
            const matchesLeaveType = leaveTypeFilter === '' || policy.leave_type === leaveTypeFilter;
            const matchesPaid = paidFilter === '' || policy.is_paid.toString() === paidFilter;
            const matchesApproval = approvalFilter === '' || policy.requires_approval.toString() === approvalFilter;

            return matchesSearch && matchesCompany && matchesLeaveType && matchesPaid && matchesApproval;
        });
    }, [policies, searchTerm, companyFilter, leaveTypeFilter, paidFilter, approvalFilter, getCompanyName]);

    // Pagination
    const totalPages = Math.ceil(filteredPolicies.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentPolicies = filteredPolicies.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, leaveTypeFilter, paidFilter, approvalFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setLeaveTypeFilter('');
        setPaidFilter('');
        setApprovalFilter('');
        setCurrentPage(1);
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const leaveTypes = [...new Set(policies.map(policy => policy.leave_type).filter(Boolean))];
        return { leaveTypes };
    }, [policies]);

    const CompletionSummary = () => {
        const completedTabs = Object.values(tabValidationState).filter(Boolean).length;
        const totalTabs = Object.keys(tabValidationState).length;
        const isComplete = completedTabs === totalTabs;

        return (
            <div className={`p-3 rounded mb-3 ${isComplete ? 'bg-success bg-opacity-10 border border-success' : 'bg-warning bg-opacity-10 border border-warning'}`}>
                <div className="d-flex align-items-center justify-content-between">
                    <div>
                        <h6 className={`mb-1 ${isComplete ? 'text-success' : 'text-warning'}`}>
                            <IconifyIcon icon={isComplete ? "solar:check-circle-bold" : "solar:info-circle-broken"} className="me-2" />
                            Form Completion Status
                        </h6>
                        <small className="text-muted">
                            {completedTabs} of {totalTabs} sections completed
                        </small>
                    </div>
                    <div className="text-end">
                        <div className={`badge ${isComplete ? 'bg-success' : 'bg-warning'} fs-12`}>
                            {Math.round((completedTabs / totalTabs) * 100)}%
                        </div>
                    </div>
                </div>

                {!isComplete && (
                    <div className="mt-2">
                        <small className="text-muted">Required sections:</small>
                        <ul className="list-unstyled mb-0 mt-1">
                            {!tabValidationState.basic && <li className="text-danger fs-12">• Basic Information incomplete</li>}
                            {!tabValidationState.settings && <li className="text-danger fs-12">• Policy Settings incomplete</li>}
                        </ul>
                    </div>
                )}
            </div>
        );
    };

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Policy Management" />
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

    // Show loading screen for initial load
    if (loadingStates.initial) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Policy Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading system data...</span>
                                </div>
                                <div className="d-flex justify-content-center gap-3 mt-3">
                                    <Badge bg={loadingStates.companies ? 'primary' : 'success'}>
                                        Companies {loadingStates.companies ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.policies ? 'primary' : 'success'}>
                                        Leave Policies {loadingStates.policies ? '...' : '✓'}
                                    </Badge>
                                </div>
                                <small className="text-muted d-block mt-2">
                                    Please wait while we load your data...
                                </small>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="leave-policy" requiredAction="view">
            <>
                <PageTitle subName="Leave Management" title="Leave Policy Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Leave Policies</CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button variant="primary" size="sm" onClick={handleAddClick}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Policy
                                        </Button>
                                    )}
                                </div>

                                {/* Enhanced Search and Filters */}
                                <Row className="g-3">
                                    <Col md={3}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search policies..."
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
                                                <option key={company.id} value={company.id}>{company.name}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={leaveTypeFilter}
                                            onChange={(e) => setLeaveTypeFilter(e.target.value)}
                                        >
                                            <option value="">All Leave Types</option>
                                            {filterOptions.leaveTypes.map(type => (
                                                <option key={type} value={type}>{type}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={paidFilter}
                                            onChange={(e) => setPaidFilter(e.target.value)}
                                        >
                                            <option value="">All Types</option>
                                            <option value="true">Paid</option>
                                            <option value="false">Unpaid</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Form.Select
                                            value={approvalFilter}
                                            onChange={(e) => setApprovalFilter(e.target.value)}
                                        >
                                            <option value="">All</option>
                                            <option value="true">Required</option>
                                            <option value="false">Not Required</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !leaveTypeFilter && !paidFilter && !approvalFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Enhanced Filter Summary */}
                                {(searchTerm || companyFilter || leaveTypeFilter || paidFilter || approvalFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredPolicies.length} of {policies.length} policies
                                            {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                            {companyFilter && <span className="ms-1">• Company: {getCompanyName(companyFilter)}</span>}
                                            {leaveTypeFilter && <span className="ms-1">• Type: {leaveTypeFilter}</span>}
                                            {paidFilter && <span className="ms-1">• {paidFilter === 'true' ? 'Paid' : 'Unpaid'}</span>}
                                            {approvalFilter && <span className="ms-1">• Approval: {approvalFilter === 'true' ? 'Required' : 'Not Required'}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentPolicies.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Leave Policies Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredPolicies.length === 0 && policies.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating leave policies for your company"
                                            }
                                        </p>
                                        {filteredPolicies.length === 0 && policies.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Policy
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
                                                    <th>Leave Type</th>
                                                    <th>Company</th>
                                                    <th>Days/Year</th>
                                                    <th>Carry Forward</th>
                                                    <th>Payment</th>
                                                    <th>Approval</th>
                                                    <th>First Signatory</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentPolicies.map((policy, idx) => (
                                                    <tr key={policy.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon
                                                                        icon="solar:document-text-broken"
                                                                        className="text-primary fs-18"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {policy.leave_type}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-dark">
                                                                {getCompanyName(policy.company)}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {policy.leave_days_per_year} days
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="secondary" className="fs-12">
                                                                {policy.max_carry_forward_days} days
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg={policy.is_paid ? 'success' : 'danger'} className="fs-12">
                                                                {policy.is_paid ? 'Paid' : 'Unpaid'}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg={policy.requires_approval ? 'warning' : 'info'} className="fs-12">
                                                                {policy.requires_approval ? 'Required' : 'Not Required'}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg={policy.is_department_lead_first_signatory ? 'primary' : 'secondary'} className="fs-12">
                                                                {policy.is_department_lead_first_signatory ? 'Dept. Lead' : 'Other'}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Policy"
                                                                    onClick={() => handleViewClick(policy)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Policy"
                                                                        onClick={() => handleEditClick(policy)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Policy"
                                                                        onClick={() => handleDeleteClick(policy)}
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredPolicies.length)} of {filteredPolicies.length} policies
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

                {/* Add Policy Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Leave Policy
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Tabs defaultActiveKey="basic" className="mb-3">
                            <Tab eventKey="basic" title="Basic Information">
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
                                                <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                                                <Form.Select
                                                    name="leave_type"
                                                    value={formData.leave_type}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.leave_type}
                                                >
                                                    <option value="">Select Leave Type</option>
                                                    {LEAVE_TYPES.map(type => (
                                                        <option key={type} value={type}>
                                                            {type}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.leave_type}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Leave Days Per Year</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="leave_days_per_year"
                                                    value={formData.leave_days_per_year}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    placeholder="Enter days per year"
                                                    isInvalid={!!formErrors.leave_days_per_year}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.leave_days_per_year}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Max Carry Forward Days</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="max_carry_forward_days"
                                                    value={formData.max_carry_forward_days}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    placeholder="Enter carry forward days"
                                                    isInvalid={!!formErrors.max_carry_forward_days}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.max_carry_forward_days}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Terms and Conditions</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={4}
                                            name="terms_and_conditions"
                                            value={formData.terms_and_conditions}
                                            onChange={handleInputChange}
                                            placeholder="Enter terms and conditions for this leave policy"
                                        />
                                    </Form.Group>
                                </Form>
                            </Tab>

                            <Tab eventKey="settings" title="Policy Settings">
                                <Form>
                                    <div className="mb-4">
                                        <h6 className="mb-3">Policy Configuration</h6>
                                        <Row>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Check
                                                        type="checkbox"
                                                        name="is_paid"
                                                        checked={formData.is_paid}
                                                        onChange={handleInputChange}
                                                        label="Is Paid Leave"
                                                        className="fs-14"
                                                    />
                                                    <small className="text-muted">
                                                        Check if this leave type includes salary payment
                                                    </small>
                                                </Form.Group>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Check
                                                        type="checkbox"
                                                        name="requires_approval"
                                                        checked={formData.requires_approval}
                                                        onChange={handleInputChange}
                                                        label="Requires Approval"
                                                        className="fs-14"
                                                    />
                                                    <small className="text-muted">
                                                        Check if this leave requires manager approval
                                                    </small>
                                                </Form.Group>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Check
                                                        type="checkbox"
                                                        name="is_department_lead_first_signatory"
                                                        checked={formData.is_department_lead_first_signatory}
                                                        onChange={handleInputChange}
                                                        label="Department Lead First Signatory"
                                                        className="fs-14"
                                                    />
                                                    <small className="text-muted">
                                                        Department lead must approve first
                                                    </small>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    </div>

                                    <div className="bg-light rounded-3 p-3">
                                        <h6 className="mb-2">Policy Summary</h6>
                                        <div className="row">
                                            <div className="col-md-6">
                                                <small className="text-muted d-block mb-1">Leave Type:</small>
                                                <div>{formData.leave_type || 'Not specified'}</div>
                                            </div>
                                            <div className="col-md-6">
                                                <small className="text-muted d-block mb-1">Annual Allocation:</small>
                                                <div>{formData.leave_days_per_year} days per year</div>
                                            </div>
                                            <div className="col-md-6 mt-2">
                                                <small className="text-muted d-block mb-1">Carry Forward:</small>
                                                <div>{formData.max_carry_forward_days} days maximum</div>
                                            </div>
                                            <div className="col-md-6 mt-2">
                                                <small className="text-muted d-block mb-1">Payment:</small>
                                                <Badge bg={formData.is_paid ? 'success' : 'secondary'} className="fs-11">
                                                    {formData.is_paid ? 'Paid' : 'Unpaid'}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                </Form>
                            </Tab>
                        </Tabs>
                        <CompletionSummary />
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
                                    Create Policy
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Policy Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Leave Policy
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Tabs defaultActiveKey="basic" className="mb-3">
                            <Tab eventKey="basic" title={
                                <TabHeader
                                    eventKey="basic"
                                    isValid={tabValidationState.basic}
                                    hasError={!!(formErrors.company || formErrors.leave_type || formErrors.leave_days_per_year || formErrors.max_carry_forward_days)}
                                >
                                    Basic Information
                                </TabHeader>
                            }>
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
                                                <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                                                <Form.Select
                                                    name="leave_type"
                                                    value={formData.leave_type}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.leave_type}
                                                >
                                                    <option value="">Select Leave Type</option>
                                                    {LEAVE_TYPES.map(type => (
                                                        <option key={type} value={type}>
                                                            {type}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.leave_type}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Leave Days Per Year</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="leave_days_per_year"
                                                    value={formData.leave_days_per_year}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    placeholder="Enter days per year"
                                                    isInvalid={!!formErrors.leave_days_per_year}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.leave_days_per_year}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Max Carry Forward Days</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="max_carry_forward_days"
                                                    value={formData.max_carry_forward_days}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    placeholder="Enter carry forward days"
                                                    isInvalid={!!formErrors.max_carry_forward_days}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.max_carry_forward_days}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Terms and Conditions</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={4}
                                            name="terms_and_conditions"
                                            value={formData.terms_and_conditions}
                                            onChange={handleInputChange}
                                            placeholder="Enter terms and conditions for this leave policy"
                                        />
                                    </Form.Group>
                                </Form>
                            </Tab>

                            <Tab eventKey="settings" title={
                                <TabHeader
                                    eventKey="settings"
                                    isValid={tabValidationState.settings}
                                    hasError={false}
                                >
                                    Policy Settings
                                </TabHeader>
                            }>
                                <Form>
                                    <div className="mb-4">
                                        <h6 className="mb-3">Policy Configuration</h6>
                                        <Row>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Check
                                                        type="checkbox"
                                                        name="is_paid"
                                                        checked={formData.is_paid}
                                                        onChange={handleInputChange}
                                                        label="Is Paid Leave"
                                                        className="fs-14"
                                                    />
                                                    <small className="text-muted">
                                                        Check if this leave type includes salary payment
                                                    </small>
                                                </Form.Group>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Check
                                                        type="checkbox"
                                                        name="requires_approval"
                                                        checked={formData.requires_approval}
                                                        onChange={handleInputChange}
                                                        label="Requires Approval"
                                                        className="fs-14"
                                                    />
                                                    <small className="text-muted">
                                                        Check if this leave requires manager approval
                                                    </small>
                                                </Form.Group>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Group className="mb-3">
                                                    <Form.Check
                                                        type="checkbox"
                                                        name="is_department_lead_first_signatory"
                                                        checked={formData.is_department_lead_first_signatory}
                                                        onChange={handleInputChange}
                                                        label="Department Lead First Signatory"
                                                        className="fs-14"
                                                    />
                                                    <small className="text-muted">
                                                        Department lead must approve first
                                                    </small>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    </div>

                                    <div className="bg-light rounded-3 p-3">
                                        <h6 className="mb-2">Policy Summary</h6>
                                        <div className="row">
                                            <div className="col-md-6">
                                                <small className="text-muted d-block mb-1">Leave Type:</small>
                                                <div>{formData.leave_type || 'Not specified'}</div>
                                            </div>
                                            <div className="col-md-6">
                                                <small className="text-muted d-block mb-1">Annual Allocation:</small>
                                                <div>{formData.leave_days_per_year} days per year</div>
                                            </div>
                                            <div className="col-md-6 mt-2">
                                                <small className="text-muted d-block mb-1">Carry Forward:</small>
                                                <div>{formData.max_carry_forward_days} days maximum</div>
                                            </div>
                                            <div className="col-md-6 mt-2">
                                                <small className="text-muted d-block mb-1">Payment:</small>
                                                <Badge bg={formData.is_paid ? 'success' : 'secondary'} className="fs-11">
                                                    {formData.is_paid ? 'Paid' : 'Unpaid'}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                </Form>
                            </Tab>
                        </Tabs>
                        <CompletionSummary />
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
                                    Update Policy
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Policy Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Leave Policy Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedPolicy && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon
                                            icon="solar:document-text-broken"
                                            className="text-primary fs-48"
                                        />
                                    </div>
                                    <h4 className="mb-1">{selectedPolicy.leave_type}</h4>
                                    <p className="text-muted mb-0">
                                        {getCompanyName(selectedPolicy.company)}
                                    </p>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Leave Days Per Year</label>
                                            <p className="text-muted mb-0">{selectedPolicy.leave_days_per_year} days</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Max Carry Forward Days</label>
                                            <p className="text-muted mb-0">{selectedPolicy.max_carry_forward_days} days</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Payment Type</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.is_paid ? 'success' : 'danger'}>
                                                    {selectedPolicy.is_paid ? 'Paid' : 'Unpaid'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Approval Required</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.requires_approval ? 'warning' : 'info'}>
                                                    {selectedPolicy.requires_approval ? 'Required' : 'Not Required'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">First Signatory</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.is_department_lead_first_signatory ? 'primary' : 'secondary'}>
                                                    {selectedPolicy.is_department_lead_first_signatory ? 'Department Lead' : 'Other'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                {selectedPolicy.terms_and_conditions && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Terms and Conditions</label>
                                        <div className="bg-light p-3 rounded">
                                            <p className="text-muted mb-0">{selectedPolicy.terms_and_conditions}</p>
                                        </div>
                                    </div>
                                )}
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
                                    handleEditClick(selectedPolicy);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Policy
                            </Button>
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
                        {selectedPolicy && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this leave policy? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon
                                                icon="solar:document-text-broken"
                                                className="text-danger fs-24"
                                            />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedPolicy.leave_type}</h6>
                                            <p className="text-muted mb-0">
                                                {getCompanyName(selectedPolicy.company)} • {selectedPolicy.leave_days_per_year} days/year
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
                                    Delete Policy
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default LeavePolicyManagementPage;