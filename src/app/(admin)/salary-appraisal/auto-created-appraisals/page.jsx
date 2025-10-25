'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal
} from 'react-bootstrap';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const CompanySalaryAppraisalPage = () => {
    const API_BASE_URL = BaseURL;
    const getAuthHeaders = () => ({
        'Authorization': `Bearer ${secureTokenManager.getToken('access_token')}`,
        'Content-Type': 'application/json',
    });

    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('auto-created-appraisals', ['view', 'create', 'update', 'delete', 'approve', 'reject']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
    const [appraisals, setAppraisals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showApplyModal, setShowApplyModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedAppraisal, setSelectedAppraisal] = useState(null);
    const [showRejectModal, setShowRejectModal] = useState(false);

    const [lookupData, setLookupData] = useState({
        companies: [],
        locations: [],
        departments: [],
        designations: [],
        salaryStructures: []
    });
    const [filteredLookupData, setFilteredLookupData] = useState({
        locations: [],
        departments: [],
        designations: [],
        salaryStructures: []
    });
    const [loadingLookup, setLoadingLookup] = useState(false);

    // Apply Form States
    const [applyFormData, setApplyFormData] = useState({
        change_by: '',
        final_company_id: '',
        final_designation_id: '',
        final_salary_structure_id: '',
        final_working_location_id: '',
        final_department_id: ''
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const resetApplyForm = () => {
        setApplyFormData({
            change_by: '',
            final_company_id: '',
            final_designation_id: '',
            final_salary_structure_id: '',
            final_working_location_id: '',
            final_department_id: ''
        });
        setFilteredLookupData({
            locations: [],
            departments: [],
            designations: [],
            salaryStructures: []
        });
    };

    const calculateFinalSalary = (currentSalary, changeBy, appraisalType = 'increment') => {
        if (!currentSalary || changeBy === null || changeBy === undefined || changeBy === '') {
            return parseFloat(currentSalary) || 0;
        }

        const current = parseFloat(currentSalary) || 0;
        const percentage = parseFloat(changeBy) || 0;

        if (appraisalType === 'increment' || appraisalType === 'INCREMENT') {
            return current + (current * (percentage / 100));
        } else {
            return Math.max(0, current - (current * (percentage / 100)));
        }
    };

    const getCompanyName = useCallback((id) => {
        const company = lookupData.companies.find(c => c.id === id);
        return company?.name || `ID: ${id}`;
    }, [lookupData.companies]);

    const getLocationName = (id) => {
        const location = lookupData.locations.find(l => l.id === id);
        return location?.name || `ID: ${id}`;
    };

    const getDepartmentName = (id) => {
        const department = lookupData.departments.find(d => d.id === id);
        return department?.name || `ID: ${id}`;
    };

    const getDesignationName = (id) => {
        const designation = lookupData.designations.find(d => d.id === id);
        return designation?.title || `ID: ${id}`;
    };

    const getSalaryStructureName = (id) => {
        const structure = lookupData.salaryStructures.find(s => s.id === id);
        return structure?.structure_name || `ID: ${id}`;
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount || 0);
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    // API Functions
    const fetchLookupData = useCallback(async () => {
        try {
            setLoadingLookup(true);
            const [companies, locations, departments, designations, salaryStructures] = await Promise.all([
                fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, { headers: getAuthHeaders() }).then(r => r.json()),
                fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, { headers: getAuthHeaders() }).then(r => r.json()),
                fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all`, { headers: getAuthHeaders() }).then(r => r.json()),
                fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, { headers: getAuthHeaders() }).then(r => r.json()),
                fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/fetch-all/`, { headers: getAuthHeaders() }).then(r => r.json())
            ]);

            setLookupData({
                companies: Array.isArray(companies) ? companies : [],
                locations: Array.isArray(locations) ? locations : [],
                departments: Array.isArray(departments) ? departments : [],
                designations: Array.isArray(designations) ? designations : [],
                salaryStructures: Array.isArray(salaryStructures) ? salaryStructures : []
            });
        } catch (error) {
            console.error('Failed to fetch lookup data:', error);
            showAlert('Failed to load dropdown options', 'warning');
        } finally {
            setLoadingLookup(false);
        }
    }, [API_BASE_URL, showAlert]);

    const fetchAppraisals = useCallback(async () => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/fetch-auto-created-appraisal/`,
                { headers: getAuthHeaders() }
            );
            if (response.ok) {
                const data = await response.json();
                setAppraisals(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch appraisals');
            }
        } catch (error) {
            showAlert('Failed to load salary appraisals', 'danger');
            setAppraisals([]);
        }
    }, [API_BASE_URL, showAlert]);

    const applyAppraisal = async () => {
        if (!selectedAppraisal) return;

        if (!applyFormData.change_by) {
            showAlert('Please enter a valid change percentage', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/${selectedAppraisal.id}/apply-salary-appraisal/`,
                {
                    method: 'PUT',
                    headers: getAuthHeaders(),
                    body: JSON.stringify({
                        ...applyFormData,
                    })
                }
            );

            if (response.ok) {
                showAlert('Salary appraisal approved successfully', 'success');
                await fetchAppraisals();
                setShowApplyModal(false);
                setSelectedAppraisal(null);
                resetApplyForm();
            } else {
                const error = await response.json();
                showAlert(`Failed to apply appraisal: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to apply appraisal', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const rejectAppraisal = async () => {
        if (!selectedAppraisal) return;

        try {
            setSubmitting(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/${selectedAppraisal.id}/reject-salary-appraisal/`,
                {
                    method: 'PUT',
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json();

            if (response.ok) {
                showAlert('Salary appraisal rejected successfully', 'success');
                setShowRejectModal(false);
                fetchAppraisals();
            } else {
                showAlert(data.error || 'Failed to reject appraisal', 'danger');
            }
        } catch (error) {
            showAlert('An error occurred while rejecting the appraisal', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Filter locations, salary structures based on company
    const handleCompanyChange = (companyId) => {
        setApplyFormData(prev => ({
            ...prev,
            final_company_id: companyId,
            final_working_location_id: '',
            final_department_id: '',
            final_designation_id: '',
            final_salary_structure_id: ''
        }));

        if (companyId) {
            const filteredLocations = lookupData.locations.filter(loc => loc.company === parseInt(companyId));
            const filteredSalaryStructures = lookupData.salaryStructures.filter(ss => ss.company === parseInt(companyId));

            setFilteredLookupData(prev => ({
                ...prev,
                locations: filteredLocations,
                departments: [],
                designations: [],
                salaryStructures: filteredSalaryStructures
            }));
        } else {
            setFilteredLookupData({
                locations: [],
                departments: [],
                designations: [],
                salaryStructures: []
            });
        }
    };

    // Filter departments based on location
    const handleLocationChange = (locationId) => {
        setApplyFormData(prev => ({
            ...prev,
            final_working_location_id: locationId,
            final_department_id: '',
            final_designation_id: ''
        }));

        if (locationId) {
            const filteredDepartments = lookupData.departments.filter(dept => dept.location === parseInt(locationId));

            setFilteredLookupData(prev => ({
                ...prev,
                departments: filteredDepartments,
                designations: []
            }));
        } else {
            setFilteredLookupData(prev => ({
                ...prev,
                departments: [],
                designations: []
            }));
        }
    };

    // Filter designations based on department
    const handleDepartmentChange = (departmentId) => {
        setApplyFormData(prev => ({
            ...prev,
            final_department_id: departmentId,
            final_designation_id: ''
        }));

        if (departmentId) {
            const filteredDesignations = lookupData.designations.filter(des => des.department === parseInt(departmentId));

            setFilteredLookupData(prev => ({
                ...prev,
                designations: filteredDesignations
            }));
        } else {
            setFilteredLookupData(prev => ({
                ...prev,
                designations: []
            }));
        }
    };

    // Filter lookup data based on company
    const filterLookupDataByCompany = (companyId) => {
        if (!companyId) {
            setFilteredLookupData({
                locations: [],
                departments: [],
                designations: [],
                salaryStructures: []
            });
            return;
        }

        const filteredLocations = lookupData.locations.filter(
            loc => loc.company === parseInt(companyId)
        );
        const filteredSalaryStructures = lookupData.salaryStructures.filter(
            ss => ss.company === parseInt(companyId)
        );

        setFilteredLookupData({
            locations: filteredLocations,
            departments: [],
            designations: [],
            salaryStructures: filteredSalaryStructures
        });
    };

    const handleApplyClick = async (appraisal) => {
        setSelectedAppraisal(appraisal);
        await fetchLookupData();

        setApplyFormData({
            change_by: appraisal.change_by || '',
            final_company_id: appraisal.company, // Auto-set from employee's company
            final_designation_id: '',
            final_salary_structure_id: '',
            final_working_location_id: '',
            final_department_id: ''
        });

        setShowApplyModal(true);
    };

    const deleteAppraisal = async () => {
        if (!selectedAppraisal) return;

        try {
            setSubmitting(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/${selectedAppraisal.id}/delete-salary-appraisal/`,
                {
                    method: 'DELETE',
                    headers: getAuthHeaders()
                }
            );

            if (response.ok) {
                showAlert('Appraisal deleted successfully', 'success');
                await fetchAppraisals();
                setShowDeleteModal(false);
                setSelectedAppraisal(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to delete appraisal: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to delete appraisal', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
    const handleShowDetailsModal = (appraisal) => {
        setSelectedAppraisal(appraisal);
        setShowDetailsModal(true);
    };

    const handleShowApplyModal = async (appraisal) => {
        if (!appraisal || !appraisal.id) {
            showAlert('Invalid appraisal data', 'danger');
            return;
        }

        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to apply appraisals', 'warning');
            return;
        }

        try {
            setSelectedAppraisal(appraisal);

            // Fetch lookup data if not already loaded
            if (!lookupData.companies.length) {
                await fetchLookupData();
            }

            // Initialize form data
            setApplyFormData({
                change_by: appraisal?.change_by?.toString() || '',
                final_company_id: appraisal?.company || '',
                final_designation_id: appraisal?.final_designation?.id || appraisal?.final_designation || '',
                final_salary_structure_id: appraisal?.final_salary_structure?.id || appraisal?.final_salary_structure || '',
                final_working_location_id: appraisal?.final_working_location?.id || appraisal?.final_working_location || '',
                final_department_id: appraisal?.final_department?.id || appraisal?.final_department || ''
            });

            // Filter lookup data by company
            if (appraisal?.company) {
                filterLookupDataByCompany(appraisal.company);
            }

            setShowApplyModal(true);
        } catch (error) {
            console.error('Error opening apply modal:', error);
            showAlert('Failed to open apply modal. Please try again.', 'danger');
        }
    };

    const handleShowDeleteModal = (appraisal) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete appraisals', 'warning');
            return;
        }
        setSelectedAppraisal(appraisal);
        setShowDeleteModal(true);
    };

    const clearFilters = () => {
        setSearchTerm('');
        setSelectedCompany('');
        setSelectedStatus('');
        setCurrentPage(1);
    };

    // Get unique companies from appraisals
    const companies = useMemo(() => {
        const uniqueCompanies = [...new Set(appraisals.map(a => getCompanyName(a.company)).filter(Boolean))];
        return uniqueCompanies.sort();
    }, [appraisals, getCompanyName]);

    // Filtered data
    const filteredAppraisals = useMemo(() => {
        let filtered = appraisals.filter(appraisal => {
            const companyName = getCompanyName(appraisal.company);

            const matchesSearch = searchTerm === '' ||
                appraisal.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                appraisal.employee?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                companyName?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = selectedCompany === '' ||
                companyName === selectedCompany;

            const matchesStatus = selectedStatus === '' ||
                (selectedStatus === 'approved' && appraisal.auto_created_approval_status === "Approved") ||
                (selectedStatus === 'rejected' && appraisal.auto_created_approval_status === "Rejected") ||
                (selectedStatus === 'pending' && appraisal.auto_created_approval_status === "Pending");

            return matchesSearch && matchesCompany && matchesStatus;
        });

        // Sort by created date (newest first)
        filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        return filtered;
    }, [appraisals, searchTerm, selectedCompany, selectedStatus, getCompanyName]);

    // Pagination
    const totalPages = Math.ceil(filteredAppraisals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentAppraisals = filteredAppraisals.slice(startIndex, endIndex);

    // Effects
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCompany, selectedStatus]);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            await Promise.all([fetchAppraisals(), fetchLookupData()]);
            setLoading(false);
        };
        loadData();
    }, [fetchAppraisals, fetchLookupData]);

    // Trigger filtering when apply modal opens with auto-selected company
    useEffect(() => {
        if (showApplyModal && applyFormData.final_company_id && lookupData.companies.length > 0) {
            const companyId = applyFormData.final_company_id;
            const filteredLocations = lookupData.locations.filter(loc => loc.company === parseInt(companyId));
            const filteredSalaryStructures = lookupData.salaryStructures.filter(ss => ss.company === parseInt(companyId));

            setFilteredLookupData(prev => ({
                ...prev,
                locations: filteredLocations,
                salaryStructures: filteredSalaryStructures
            }));
        }
    }, [showApplyModal, applyFormData.final_company_id, lookupData]);

    if (permissionsLoading || loading) {
        return (
            <>
                <PageTitle subName="Salary Appraisal" title="Auto-Created Appraisals" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">{permissionsLoading ? 'Checking permissions...' : 'Loading appraisals...'}</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="auto-created-appraisals" requiredAction="view">
            <>
                <PageTitle subName="Salary Appraisal" title="Auto Created Appraisals" />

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

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <CardTitle as={'h4'} className="mb-3">
                                    Auto Created Salary Appraisals
                                </CardTitle>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={5}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by employee name, ID, or company..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Company</Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={(e) => setSelectedCompany(e.target.value)}
                                            >
                                                <option value="">All Companies</option>
                                                {companies.map(company => (
                                                    <option key={company} value={company}>
                                                        {company}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Status</Form.Label>
                                            <Form.Select
                                                value={selectedStatus}
                                                onChange={(e) => setSelectedStatus(e.target.value)}
                                            >
                                                <option value="">All</option>
                                                <option value="pending">Pending</option>
                                                <option value="approved">Approved</option>
                                                <option value="rejected">Rejected</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">&nbsp;</Form.Label>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !selectedCompany && !selectedStatus}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Alert variant="info" className="mt-3 mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Auto-created salary appraisals based on company policies. Review and apply changes to employee records.
                                </Alert>

                                {/* Filter Summary */}
                                {(searchTerm || selectedCompany || selectedStatus) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredAppraisals.length} of {appraisals.length} appraisals
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {selectedCompany && <span className="ms-1">• Company: {selectedCompany}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentAppraisals.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Appraisals Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredAppraisals.length === 0 && appraisals.length > 0
                                                ? 'Try adjusting your search or filter criteria'
                                                : 'No auto-created salary appraisals available.'
                                            }
                                        </p>
                                        {filteredAppraisals.length === 0 && appraisals.length > 0 && (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Employee</th>
                                                    <th>Company</th>
                                                    <th>Type</th>
                                                    <th>Current Salary</th>
                                                    <th>Change %</th>
                                                    <th>Final Salary</th>
                                                    <th>Status</th>
                                                    <th>Effective From</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentAppraisals.map((appraisal, idx) => (
                                                    <tr key={appraisal.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="fw-medium">{appraisal.employee_name || 'N/A'}</div>
                                                            <small className="text-muted">ID: {appraisal.employee || 'N/A'}</small>
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">{getCompanyName(appraisal.company)}</small>
                                                        </td>
                                                        <td>
                                                            <Badge bg={appraisal.appraisal_type === 'increment' ? 'success' : 'danger'}>
                                                                {appraisal.appraisal_type?.toUpperCase() || 'N/A'}
                                                            </Badge>
                                                        </td>
                                                        <td className="fw-medium">
                                                            {formatCurrency(appraisal.current_salary)}
                                                        </td>
                                                        <td>
                                                            <Badge bg="primary" className="fs-6">
                                                                {appraisal.change_by}%
                                                            </Badge>
                                                        </td>
                                                        <td className="fw-medium text-success">
                                                            {formatCurrency(appraisal.final_salary)}
                                                        </td>
                                                        <td>
                                                            {appraisal.auto_created_approval_status === 'Approved' ? (
                                                                <Badge bg="success">
                                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                                    Approved
                                                                </Badge>
                                                            ) : appraisal.auto_created_approval_status === 'Rejected' ? (
                                                                <Badge bg="danger">
                                                                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                                    Rejected
                                                                </Badge>
                                                            ) : (
                                                                <Badge bg="warning">
                                                                    <IconifyIcon icon="solar:clock-circle-broken" className="me-1" />
                                                                    Pending
                                                                </Badge>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">
                                                                {formatDate(appraisal.effective_from)}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-2">
                                                                {uiPermissions.canView && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        onClick={() => {
                                                                            setSelectedAppraisal(appraisal);
                                                                            setShowDetailsModal(true);
                                                                        }}
                                                                        title="View Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>
                                                                )}

                                                                {appraisal.auto_created_approval_status === "Pending" && (
                                                                    <>
                                                                        {uiPermissions.canApprove && (
                                                                            <Button
                                                                                variant="soft-success"
                                                                                onClick={() => {
                                                                                    handleShowApplyModal(appraisal);
                                                                                }}
                                                                                title="Apply/Approve Appraisal"
                                                                            >
                                                                                <IconifyIcon icon="solar:check-circle-broken" />
                                                                            </Button>
                                                                        )}

                                                                        {uiPermissions.canReject && (
                                                                            <Button
                                                                                variant="soft-danger"
                                                                                onClick={() => {
                                                                                    setSelectedAppraisal(appraisal);
                                                                                    setShowRejectModal(true);
                                                                                }}
                                                                                title="Reject Appraisal"
                                                                            >
                                                                                <IconifyIcon icon="solar:close-circle-broken" />
                                                                            </Button>
                                                                        )}
                                                                    </>
                                                                )}

                                                                {/* Delete Button - Only if user has delete permission */}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        onClick={() => {
                                                                            setSelectedAppraisal(appraisal);
                                                                            setShowDeleteModal(true);
                                                                        }}
                                                                        title="Delete Appraisal"
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredAppraisals.length)} of {filteredAppraisals.length} appraisals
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

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Appraisal Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedAppraisal && (
                            <div>
                                <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Employee Information</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Employee Name</small>
                                                    <h6 className="mb-0">{selectedAppraisal.employee_name || 'N/A'}</h6>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Company</small>
                                                    <h6 className="mb-0">{getCompanyName(selectedAppraisal.company)}</h6>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Salary Details</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={4}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Current Salary</small>
                                                    <h5 className="mb-0">{formatCurrency(selectedAppraisal.current_salary)}</h5>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Change Percentage</small>
                                                    <h5>
                                                        <Badge bg="primary" className="fs-5">
                                                            {selectedAppraisal.change_by}%
                                                        </Badge>
                                                    </h5>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Final Salary</small>
                                                    <h5 className="mb-0 text-success">{formatCurrency(selectedAppraisal.final_salary)}</h5>
                                                </div>
                                            </Col>
                                        </Row>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Appraisal Type</small>
                                                    <Badge bg={selectedAppraisal.appraisal_type === 'increment' ? 'success' : 'danger'} className="fs-6">
                                                        {selectedAppraisal.appraisal_type?.toUpperCase() || 'N/A'}
                                                    </Badge>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Status</small>
                                                    {selectedAppraisal.auto_created_approval_status === 'Approved' ? (
                                                        <Badge bg="success">
                                                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                            Approved
                                                        </Badge>
                                                    ) : selectedAppraisal.auto_created_approval_status === 'Rejected' ? (
                                                        <Badge bg="danger">
                                                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                            Rejected
                                                        </Badge>
                                                    ) : (
                                                        <Badge bg="warning">
                                                            <IconifyIcon icon="solar:clock-circle-broken" className="me-1" />
                                                            Pending
                                                        </Badge>
                                                    )}
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Current Position Details</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Designation</small>
                                                    <span>{getDesignationName(selectedAppraisal.current_designation)}</span>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Department</small>
                                                    <span>{getDepartmentName(selectedAppraisal.current_department)}</span>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Salary Structure</small>
                                                    <span>{getSalaryStructureName(selectedAppraisal.current_salary_structure)}</span>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Working Location</small>
                                                    <span>{getLocationName(selectedAppraisal.current_working_location)}</span>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {(selectedAppraisal.final_designation || selectedAppraisal.final_department ||
                                    selectedAppraisal.final_salary_structure || selectedAppraisal.final_working_location) && (
                                        <Card className="border mb-3">
                                            <CardHeader className="bg-light">
                                                <h6 className="mb-0">Final Position Details</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <Row>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <small className="text-muted d-block">Designation</small>
                                                            <span>{selectedAppraisal.final_designation ? getDesignationName(selectedAppraisal.final_designation) : 'No Change'}</span>
                                                        </div>
                                                    </Col>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <small className="text-muted d-block">Department</small>
                                                            <span>{selectedAppraisal.final_department ? getDepartmentName(selectedAppraisal.final_department) : 'No Change'}</span>
                                                        </div>
                                                    </Col>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <small className="text-muted d-block">Salary Structure</small>
                                                            <span>{selectedAppraisal.final_salary_structure ? getSalaryStructureName(selectedAppraisal.final_salary_structure) : 'No Change'}</span>
                                                        </div>
                                                    </Col>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <small className="text-muted d-block">Working Location</small>
                                                            <span>{selectedAppraisal.final_working_location ? getLocationName(selectedAppraisal.final_working_location) : 'No Change'}</span>
                                                        </div>
                                                    </Col>
                                                </Row>
                                            </CardBody>
                                        </Card>
                                    )}

                                <Card className="border mb-0">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Timeline</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Created At</small>
                                                    <span>{formatDate(selectedAppraisal.created_at)}</span>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Effective From</small>
                                                    <span>{formatDate(selectedAppraisal.effective_from)}</span>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Effective To</small>
                                                    <span>{formatDate(selectedAppraisal.effective_to)}</span>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </Button>
                        {selectedAppraisal?.auto_created_approval_status === 'Pending' && uiPermissions.canUpdate && (
                            <Button
                                variant="success"
                                onClick={() => {
                                    setShowDetailsModal(false);
                                    handleShowApplyModal(selectedAppraisal);
                                }}
                            >
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Apply Appraisal
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Apply Modal */}
                <Modal show={showApplyModal} onHide={() => setShowApplyModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Apply Salary Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedAppraisal && (
                            <Form>
                                <Alert variant="info" className="mb-3">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <strong>Employee:</strong> {selectedAppraisal.employee_name}
                                    <br />
                                    <strong>Current Salary:</strong> {formatCurrency(selectedAppraisal.current_salary)}
                                </Alert>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Change By (%)<span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="number"
                                                placeholder="Enter percentage"
                                                value={applyFormData.change_by}
                                                onChange={(e) => setApplyFormData(prev => ({
                                                    ...prev,
                                                    change_by: e.target.value
                                                }))}
                                                disabled={submitting}
                                                min="0"
                                                step="0.01"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Final Salary (Calculated)</Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={formatCurrency(calculateFinalSalary(
                                                    selectedAppraisal?.current_salary,
                                                    applyFormData.change_by,
                                                    selectedAppraisal?.appraisal_type
                                                ))}
                                                disabled
                                                className="bg-light fw-bold"
                                            />
                                            <Form.Text className="text-muted">
                                                Current: {formatCurrency(selectedAppraisal?.current_salary)}
                                                {applyFormData.change_by && ` + ${applyFormData.change_by}%`}
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Company</Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={getCompanyName(selectedAppraisal.company)}
                                                disabled
                                                readOnly
                                            />
                                            <Form.Text className="text-muted">
                                                Company is automatically set from employee&apos;s assignment
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Final Working Location (Optional)</Form.Label>
                                            {loadingLookup ? (
                                                <Form.Control as="select" disabled>
                                                    <option>Loading...</option>
                                                </Form.Control>
                                            ) : (
                                                <Form.Select
                                                    value={applyFormData.final_working_location_id}
                                                    onChange={(e) => handleLocationChange(e.target.value)}
                                                    disabled={submitting}
                                                >
                                                    <option value="">Keep current location</option>
                                                    {filteredLookupData.locations.map(location => (
                                                        <option key={location.id} value={location.id}>
                                                            {location.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            )}

                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Final Department (Optional)</Form.Label>
                                            {loadingLookup ? (
                                                <Form.Control as="select" disabled>
                                                    <option>Loading...</option>
                                                </Form.Control>
                                            ) : (
                                                <Form.Select
                                                    value={applyFormData.final_department_id}
                                                    onChange={(e) => handleDepartmentChange(e.target.value)}
                                                    disabled={submitting || !applyFormData.final_working_location_id}
                                                >
                                                    <option value="">Keep current department</option>
                                                    {filteredLookupData.departments.map(department => (
                                                        <option key={department.id} value={department.id}>
                                                            {department.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            )}
                                            {!applyFormData.final_working_location_id && (
                                                <Form.Text className="text-muted">
                                                    Select a location first
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Final Designation (Optional)</Form.Label>
                                            {loadingLookup ? (
                                                <Form.Control as="select" disabled>
                                                    <option>Loading...</option>
                                                </Form.Control>
                                            ) : (
                                                <Form.Select
                                                    value={applyFormData.final_designation_id}
                                                    onChange={(e) => setApplyFormData(prev => ({
                                                        ...prev,
                                                        final_designation_id: e.target.value
                                                    }))}
                                                    disabled={submitting || !applyFormData.final_department_id}
                                                >
                                                    <option value="">Keep current designation</option>
                                                    {filteredLookupData.designations.map(designation => (
                                                        <option key={designation.id} value={designation.id}>
                                                            {designation.title}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            )}
                                            {!applyFormData.final_department_id && (
                                                <Form.Text className="text-muted">
                                                    Select a department first
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Final Salary Structure (Optional)</Form.Label>
                                            {loadingLookup ? (
                                                <Form.Control as="select" disabled>
                                                    <option>Loading...</option>
                                                </Form.Control>
                                            ) : (
                                                <Form.Select
                                                    value={applyFormData.final_salary_structure_id}
                                                    onChange={(e) => setApplyFormData(prev => ({
                                                        ...prev,
                                                        final_salary_structure_id: e.target.value
                                                    }))}
                                                    disabled={submitting}
                                                >
                                                    <option value="">Keep current structure</option>
                                                    {filteredLookupData.salaryStructures.map(structure => (
                                                        <option key={structure.id} value={structure.id}>
                                                            {structure.structure_name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            )}

                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Alert variant="warning" className="mb-0">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    <strong>Warning:</strong> Applying this appraisal will update the employee&apos;s salary and related information immediately.
                                </Alert>
                            </Form>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowApplyModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            onClick={applyAppraisal}
                            disabled={submitting || !applyFormData.change_by || !uiPermissions.canApprove}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Applying...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Apply Appraisal
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            Delete Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedAppraisal && (
                            <div>
                                <Alert variant="danger">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    <strong>Warning:</strong> This action cannot be undone.
                                </Alert>

                                <p>Are you sure you want to delete this salary appraisal for <strong>{selectedAppraisal.employee_name}</strong>?</p>

                                <div className="bg-light p-3 rounded">
                                    <h6 className="mb-2">Appraisal Details:</h6>
                                    <ul className="mb-0">
                                        <li>Current Salary: <strong>{formatCurrency(selectedAppraisal.current_salary)}</strong></li>
                                        <li>Change: <strong>{selectedAppraisal.change_by}%</strong></li>
                                        <li>Final Salary: <strong>{formatCurrency(selectedAppraisal.final_salary)}</strong></li>
                                        <li>Status: <strong>{selectedAppraisal.auto_created_approval_status === "Pending" ? "Pending" : selectedAppraisal.auto_created_approval_status === "Approved" ? "Approved" : "Rejected"}</strong></li>
                                    </ul>
                                </div>

                                {!selectedAppraisal.auto_created_approval_status === "Pending" && (
                                    <Alert variant="warning" className="mt-3 mb-0">
                                        <small>
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                            <strong>Note:</strong> This appraisal has already been applied. Deleting it will not revert the changes made to the employee record.
                                        </small>
                                    </Alert>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button variant="danger" onClick={deleteAppraisal} disabled={submitting}>
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Yes, Delete Appraisal
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
                {/* Reject Confirmation Modal */}
                <Modal show={showRejectModal} onHide={() => setShowRejectModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-warning">
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Reject Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedAppraisal && (
                            <div>
                                <Alert variant="warning">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <strong>Confirmation Required:</strong> Are you sure you want to reject this salary appraisal?
                                </Alert>

                                <p>You are about to reject the salary appraisal for <strong>{selectedAppraisal.employee_name}</strong>.</p>

                                <div className="bg-light p-3 rounded">
                                    <h6 className="mb-2">Appraisal Details:</h6>
                                    <ul className="mb-0">
                                        <li>Employee: <strong>{selectedAppraisal.employee_name}</strong></li>
                                        <li>Current Salary: <strong>{formatCurrency(selectedAppraisal.current_salary)}</strong></li>
                                        <li>Change: <strong>{selectedAppraisal.change_by}%</strong></li>
                                        <li>Expected Final Salary: <strong>{formatCurrency(selectedAppraisal.final_salary)}</strong></li>
                                    </ul>
                                </div>

                                <Alert variant="info" className="mt-3 mb-0">
                                    <small>
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        <strong>Note:</strong> The appraisal status will be changed to "Rejected" and no changes will be applied to the employee record.
                                    </small>
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowRejectModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="warning"
                            onClick={rejectAppraisal}
                            disabled={submitting || !uiPermissions.canReject}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Rejecting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                    Yes, Reject Appraisal
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default CompanySalaryAppraisalPage;