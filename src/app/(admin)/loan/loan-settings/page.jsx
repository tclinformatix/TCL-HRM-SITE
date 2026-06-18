'use client'

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    createLoanSettingAPI,
    fetchLoanSettingsAPI,
    updateLoanSettingAPI,
    deleteLoanSettingAPI,
    fetchLoanUtilsAPI
} from '@/app/(admin)/loan/loan-settings/api';

/**
 * LoanSettings Component
 * Manages loan approval workflow settings for different companies
 * Includes CRUD operations, filtering, pagination, and permission-based access control
 */
const LoanSettings = () => {
    // ============================================================
    // PERMISSION MANAGEMENT
    // ============================================================
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('loan-settings', ['view', 'create', 'update', 'delete']);

    // Memoized permission checks for UI rendering
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // ============================================================
    // STATE MANAGEMENT
    // ============================================================
    
    // Data States
    const [settings, setSettings] = useState([]);
    const [companies, setCompanies] = useState([]);
    
    // Loading States
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCompany, setSelectedCompany] = useState('');
    
    // Pagination States
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedSetting, setSelectedSetting] = useState(null);

    // Alert States
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [modalError, setModalError] = useState('');

    // Form State
    const [formData, setFormData] = useState({
        company: '',
        company_name: '',
        allow_line_manager_first_signatory: false,
        allow_department_head_first_signatory: false
    });

    // ============================================================
    // HELPER FUNCTIONS
    // ============================================================

    /**
     * Display an alert message
     * @param {string} message - Alert message
     * @param {string} type - Alert type (success, danger, warning, info)
     */
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    /**
     * Reset form data to initial state
     */
    const resetForm = useCallback(() => {
        setFormData({
            company: '',
            company_name: '',
            allow_line_manager_first_signatory: false,
            allow_department_head_first_signatory: false
        });
        setModalError('');
    }, []);

    /**
     * Clear all filters and reset to default view
     */
    const clearFilters = useCallback(() => {
        setSearchTerm('');
        setSelectedCompany('');
        setCurrentPage(1);
    }, []);

    /**
     * Handle company selection change in form
     * @param {Event} e - Change event
     */
    const handleCompanyChange = useCallback((e) => {
        const companyId = e.target.value;
        const company = companies.find(c => c.id === companyId);

        setFormData(prev => ({
            ...prev,
            company: companyId,
            company_name: company?.name || "",
        }));
    }, [companies]);

    // ============================================================
    // MODAL HANDLERS
    // ============================================================

    /**
     * Open create modal with permission check
     */
    const handleShowCreateModal = useCallback(() => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create loan settings', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
    }, [uiPermissions.canCreate, resetForm, showAlert]);

    /**
     * Open edit modal with permission check
     * @param {Object} setting - Setting object to edit
     */
    const handleShowEditModal = useCallback((setting) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit loan settings', 'warning');
            return;
        }

        setSelectedSetting(setting);
        setFormData({
            company: setting.company.toString(),
            company_name: setting.company_name.toString(),
            allow_line_manager_first_signatory: setting.allow_line_manager_first_signatory || false,
            allow_department_head_first_signatory: setting.allow_department_head_first_signatory || false
        });
        setModalError('');
        setShowEditModal(true);
    }, [uiPermissions.canUpdate, showAlert]);

    /**
     * Open delete modal with permission check
     * @param {Object} setting - Setting object to delete
     */
    const handleShowDeleteModal = useCallback((setting) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete loan settings', 'warning');
            return;
        }
        setSelectedSetting(setting);
        setShowDeleteModal(true);
    }, [uiPermissions.canDelete, showAlert]);

    /**
     * Open details modal
     * @param {Object} setting - Setting object to view
     */
    const handleShowDetailsModal = useCallback((setting) => {
        setSelectedSetting(setting);
        setShowDetailsModal(true);
    }, []);

    /**
     * Close details modal
     */
    const handleCloseDetailsModal = useCallback(() => {
        setShowDetailsModal(false);
        setSelectedSetting(null);
    }, []);

    /**
     * Close create modal
     */
    const handleCloseCreateModal = useCallback(() => {
        setShowCreateModal(false);
        resetForm();
    }, [resetForm]);

    /**
     * Close edit modal
     */
    const handleCloseEditModal = useCallback(() => {
        setShowEditModal(false);
        setSelectedSetting(null);
        resetForm();
    }, [resetForm]);

    /**
     * Close delete modal
     */
    const handleCloseDeleteModal = useCallback(() => {
        setShowDeleteModal(false);
        setSelectedSetting(null);
    }, []);

    // ============================================================
    // API CALLS AND DATA HANDLERS
    // ============================================================

    /**
     * Fetch utility data (companies)
     * @returns {Promise<Array>} Array of companies
     */
    const fetchUtilsData = useCallback(async () => {
        try {
            const response = await fetchLoanUtilsAPI();
            if (response.ok) {
                const data = await response.json();
                setCompanies(data.companies || []);
                return data.companies || [];
            }
            throw new Error('Failed to fetch utilities');
        } catch (error) {
            console.error('Fetch utils error:', error);
            showAlert('Failed to load companies', 'warning');
            return [];
        }
    }, [showAlert]);

    /**
     * Fetch all loan settings and enrich with company names
     * @param {Array} companiesList - List of companies for enrichment
     */
    const fetchSettings = useCallback(async (companiesList) => {
        try {
            const response = await fetchLoanSettingsAPI();
            if (response.ok) {
                const data = await response.json();
                
                // Ensure data is an array
                const dataArray = Array.isArray(data) ? data : [data];
                
                // Enrich settings with company names
                const enrichedData = dataArray.map(setting => {
                    const company = companiesList.find(c => c.id === setting.company);
                    return {
                        ...setting,
                        company_name: company?.name || "Unknown Company"
                    };
                });

                setSettings(enrichedData);
            } else {
                throw new Error('Failed to fetch loan settings');
            }
        } catch (error) {
            console.error('Fetch settings error:', error);
            showAlert('Failed to load loan settings', 'danger');
            setSettings([]);
        }
    }, [showAlert]);

    /**
     * Create new loan setting
     */
    const createSettings = useCallback(async () => {
        // Validation
        if (!formData.company) {
            setModalError('Please select a company');
            return;
        }

        setSubmitting(true);
        setModalError('');

        try {
            const dataToSend = {
                company: formData.company,
                allow_line_manager_first_signatory: formData.allow_line_manager_first_signatory,
                allow_department_head_first_signatory: formData.allow_department_head_first_signatory
            };
            const response = await createLoanSettingAPI(dataToSend);

            if (response.ok) {
                showAlert('Loan settings created successfully', 'success');
                
                // Refresh data
                const companiesList = await fetchUtilsData();
                await fetchSettings(companiesList);
                
                // Close modal and reset form
                handleCloseCreateModal();
            } else {
                const error = await response.json();
                setModalError(error.error || error.message || 'Failed to create settings');
            }
        } catch (error) {
            console.error('Create settings error:', error);
            setModalError('An error occurred while creating settings');
        } finally {
            setSubmitting(false);
        }
    }, [formData, showAlert, fetchUtilsData, fetchSettings, handleCloseCreateModal]);

    /**
     * Update existing loan setting
     */
    const updateSettings = useCallback(async () => {
        // Validation
        if (!selectedSetting?.id) {
            setModalError('No setting selected for update');
            return;
        }

        setSubmitting(true);
        setModalError('');

        try {
            const updateData = {
                allow_line_manager_first_signatory: formData.allow_line_manager_first_signatory,
                allow_department_head_first_signatory: formData.allow_department_head_first_signatory
            };

            const response = await updateLoanSettingAPI(selectedSetting.id, updateData);

            if (response.ok) {
                showAlert('Loan settings updated successfully', 'success');
                
                // Refresh data
                const companiesList = await fetchUtilsData();
                await fetchSettings(companiesList);
                
                // Close modal
                handleCloseEditModal();
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || errorData.message || 'Failed to update settings');
            }
        } catch (error) {
            console.error('Update settings error:', error);
            setModalError('An error occurred while updating settings');
        } finally {
            setSubmitting(false);
        }
    }, [selectedSetting, formData, showAlert, fetchUtilsData, fetchSettings, handleCloseEditModal]);

    /**
     * Delete loan setting
     */
    const deleteSettings = useCallback(async () => {
        if (!selectedSetting?.id) {
            showAlert('No setting selected for deletion', 'warning');
            return;
        }

        setSubmitting(true);

        try {
            const response = await deleteLoanSettingAPI(selectedSetting.id);

            if (response.ok) {
                showAlert('Loan settings deleted successfully', 'success');
                
                // Refresh data
                const companiesList = await fetchUtilsData();
                await fetchSettings(companiesList);
                
                // Close modal
                handleCloseDeleteModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to delete settings: ${error.error || error.message || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Delete settings error:', error);
            showAlert('An error occurred while deleting settings', 'danger');
        } finally {
            setSubmitting(false);
        }
    }, [selectedSetting, showAlert, fetchUtilsData, fetchSettings, handleCloseDeleteModal]);

    // ============================================================
    // COMPUTED VALUES
    // ============================================================

    /**
     * Get companies that don't have settings yet
     */
    const availableCompanies = useMemo(() => {
        const settingsCompanyIds = settings.map(s => s.company);
        return companies.filter(c => !settingsCompanyIds.includes(c.id));
    }, [companies, settings]);

    /**
     * Filter and sort settings based on search and filters
     */
    const filteredSettings = useMemo(() => {
        let filtered = settings.filter(setting => {
            const matchesSearch = searchTerm === '' ||
                setting.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                setting.id?.toString().includes(searchTerm);

            const matchesCompany = selectedCompany === '' || 
                setting.company.toString() === selectedCompany;

            return matchesSearch && matchesCompany;
        });

        // Sort by company name alphabetically
        filtered.sort((a, b) => 
            (a.company_name || '').localeCompare(b.company_name || '')
        );

        return filtered;
    }, [settings, searchTerm, selectedCompany]);

    /**
     * Pagination calculations
     */
    const paginationData = useMemo(() => {
        const totalPages = Math.ceil(filteredSettings.length / itemsPerPage);
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const currentSettings = filteredSettings.slice(startIndex, endIndex);

        return {
            totalPages,
            startIndex,
            endIndex,
            currentSettings
        };
    }, [filteredSettings, currentPage, itemsPerPage]);

    // ============================================================
    // EFFECTS
    // ============================================================

    /**
     * Reset to first page when filters change
     */
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCompany]);

    /**
     * Initial data load
     */
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                
                // Fetch companies first, then settings
                const companiesList = await fetchUtilsData();
                await fetchSettings(companiesList);
                
                setLoading(false);
            };
            
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [permissionsLoading, uiPermissions.canView]);

    // ============================================================
    // LOADING STATES
    // ============================================================

    // Permissions loading state
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Loan Management" title="Loan Settings" />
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

    // Data loading state
    if (loading) {
        return (
            <>
                <PageTitle subName="Loan Management" title="Loan Settings" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading loan settings...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    // ============================================================
    // MAIN RENDER
    // ============================================================

    return (
        <PageAccessGuard featureName="loan-settings" requiredAction="view">
            <>
                <PageTitle subName="Loan Management" title="Loan Settings" />

                {/* Global Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert 
                                variant={alert.type} 
                                dismissible 
                                onClose={() => setAlert({ show: false, message: '', type: '' })}
                            >
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Main Content Card */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            {/* Card Header with Filters */}
                            <CardHeader className="border-bottom">
                                {/* Title and Add Button */}
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Loan Settings
                                    </CardTitle>
                                    {uiPermissions.canCreate && availableCompanies.length > 0 && (
                                        <AppButton
                                            variant="primary"
                                            onClick={handleShowCreateModal}
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Settings
                                        </AppButton>
                                    )}
                                </div>

                                {/* Filter Controls */}
                                <Row className="g-3">
                                    {/* Search Filter */}
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by company name..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>

                                    {/* Company Filter */}
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Company</Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={(e) => setSelectedCompany(e.target.value)}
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

                                    {/* Clear Filters Button */}
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">&nbsp;</Form.Label>
                                            <AppButton
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !selectedCompany}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </AppButton>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Info Alert */}
                                <Alert variant="info" className="mt-3 mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Configure loan policies and approval workflow settings for each company.
                                </Alert>

                                {/* Filter Summary */}
                                {(searchTerm || selectedCompany) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredSettings.length} of {settings.length} settings
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {selectedCompany && (
                                                <span className="ms-1">
                                                    • Company: {companies.find(c => c.id.toString() === selectedCompany)?.name}
                                                </span>
                                            )}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            {/* Card Body with Table */}
                            <CardBody className="p-0">
                                {paginationData.currentSettings.length === 0 ? (
                                    // Empty State
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:settings-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Settings Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredSettings.length === 0 && settings.length > 0
                                                ? 'Try adjusting your search or filter criteria'
                                                : 'Configure loan settings for your companies.'
                                            }
                                        </p>
                                        {filteredSettings.length === 0 && settings.length > 0 && (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        )}
                                        {settings.length === 0 && uiPermissions.canCreate && availableCompanies.length > 0 && (
                                            <AppButton
                                                variant="primary"
                                                onClick={handleShowCreateModal}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Settings
                                            </AppButton>
                                        )}
                                    </div>
                                ) : (
                                    // Settings Table
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Company</th>
                                                    <th>Line Manager First</th>
                                                    <th>Department Head First</th>
                                                    <th>Created At</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {paginationData.currentSettings.map((setting, idx) => (
                                                    <tr key={setting.id}>
                                                        <td>{paginationData.startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="fw-medium">{setting.company_name}</div>
                                                        </td>
                                                        <td>
                                                            {setting.allow_line_manager_first_signatory ? (
                                                                <Badge bg="success">
                                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                                    Enabled
                                                                </Badge>
                                                            ) : (
                                                                <Badge bg="secondary">
                                                                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                                    Disabled
                                                                </Badge>
                                                            )}
                                                        </td>
                                                        <td>
                                                            {setting.allow_department_head_first_signatory ? (
                                                                <Badge bg="success">
                                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                                    Enabled
                                                                </Badge>
                                                            ) : (
                                                                <Badge bg="secondary">
                                                                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                                    Disabled
                                                                </Badge>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">
                                                                {new Date(setting.created_at).toLocaleDateString('en-US', {
                                                                    year: 'numeric',
                                                                    month: 'short',
                                                                    day: 'numeric'
                                                                })}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                {/* View Button */}
                                                                <AppButton
                                                                    variant="soft-info"
                                                                    size="sm"
                                                                    onClick={() => handleShowDetailsModal(setting)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>
                                                                
                                                                {/* Edit Button */}
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        onClick={() => handleShowEditModal(setting)}
                                                                        title="Edit Settings"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-broken" />
                                                                    </AppButton>
                                                                )}
                                                                
                                                                {/* Delete Button */}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        onClick={() => handleShowDeleteModal(setting)}
                                                                        title="Delete Settings"
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                                    </AppButton>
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

                            {/* Pagination Footer */}
                            {paginationData.totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {paginationData.startIndex + 1} to{' '}
                                            {Math.min(paginationData.endIndex, filteredSettings.length)} of{' '}
                                            {filteredSettings.length} settings
                                        </div>
                                        <nav aria-label="Page navigation">
                                            <ul className="pagination justify-content-end mb-0">
                                                {/* Previous Button */}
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

                                                {/* Page Numbers */}
                                                {Array.from({ length: Math.min(5, paginationData.totalPages) }, (_, i) => {
                                                    let pageNum;
                                                    if (paginationData.totalPages <= 5) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage <= 3) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage >= paginationData.totalPages - 2) {
                                                        pageNum = paginationData.totalPages - 4 + i;
                                                    } else {
                                                        pageNum = currentPage - 2 + i;
                                                    }

                                                    return (
                                                        <li 
                                                            key={pageNum} 
                                                            className={`page-item ${currentPage === pageNum ? 'active' : ''}`}
                                                        >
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

                                                {/* Next Button */}
                                                <li className={`page-item ${currentPage === paginationData.totalPages ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === paginationData.totalPages}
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

                {/* ============================================================ */}
                {/* CREATE MODAL */}
                {/* ============================================================ */}
                <Modal show={showCreateModal} onHide={handleCloseCreateModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:settings-broken" className="me-2" />
                            Add Loan Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {/* Modal Error Alert */}
                        {modalError && (
                            <Alert variant="danger" className="mb-3" dismissible onClose={() => setModalError('')}>
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}

                        <Form>
                            {/* Company Selection */}
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Company <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={formData.company}
                                    onChange={handleCompanyChange}
                                    disabled={submitting}
                                >
                                    <option value="">Select Company</option>
                                    {availableCompanies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    Only companies without existing loan settings are shown.
                                </Form.Text>
                            </Form.Group>

                            {/* Approval Workflow Settings */}
                            <Card className="border mb-3">
                                <CardHeader className="bg-light">
                                    <h6 className="mb-0">Approval Workflow Settings</h6>
                                </CardHeader>
                                <CardBody>
                                    {/* Line Manager First Signatory */}
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            id="create-line-manager-first"
                                            label={
                                                <div>
                                                    <strong>Allow Line Manager as First Signatory</strong>
                                                    <Form.Text className="d-block text-muted">
                                                        If enabled, line managers will be able to approve loan requests as the first signatory.
                                                    </Form.Text>
                                                </div>
                                            }
                                            checked={formData.allow_line_manager_first_signatory}
                                            onChange={(e) => setFormData(prev => ({
                                                ...prev,
                                                allow_line_manager_first_signatory: e.target.checked
                                            }))}
                                            disabled={submitting}
                                        />
                                    </Form.Group>

                                    {/* Department Head First Signatory */}
                                    <Form.Group className="mb-0">
                                        <Form.Check
                                            type="checkbox"
                                            id="create-dept-head-first"
                                            label={
                                                <div>
                                                    <strong>Allow Department Head as First Signatory</strong>
                                                    <Form.Text className="d-block text-muted">
                                                        If enabled, department heads will be able to approve loan requests as the first signatory.
                                                    </Form.Text>
                                                </div>
                                            }
                                            checked={formData.allow_department_head_first_signatory}
                                            onChange={(e) => setFormData(prev => ({
                                                ...prev,
                                                allow_department_head_first_signatory: e.target.checked
                                            }))}
                                            disabled={submitting}
                                        />
                                    </Form.Group>
                                </CardBody>
                            </Card>

                            {/* Info Alert */}
                            <Alert variant="info" className="mb-0">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                These settings will determine the approval workflow for loan requests in the selected company.
                            </Alert>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton 
                            variant="secondary" 
                            onClick={handleCloseCreateModal} 
                            disabled={submitting}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={createSettings}
                            disabled={submitting || !formData.company}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Settings
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* ============================================================ */}
                {/* EDIT MODAL */}
                {/* ============================================================ */}
                <Modal show={showEditModal} onHide={handleCloseEditModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:settings-broken" className="me-2" />
                            Edit Loan Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {/* Modal Error Alert */}
                        {modalError && (
                            <Alert variant="danger" className="mb-3" dismissible onClose={() => setModalError('')}>
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}

                        {selectedSetting && (
                            <Form>
                                {/* Company (Read-only) */}
                                <Form.Group className="mb-3">
                                    <Form.Label>Company</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedSetting.company_name}
                                        disabled
                                        readOnly
                                    />
                                </Form.Group>

                                {/* Approval Workflow Settings */}
                                <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Approval Workflow Settings</h6>
                                    </CardHeader>
                                    <CardBody>
                                        {/* Line Manager First Signatory */}
                                        <Form.Group className="mb-3">
                                            <Form.Check
                                                type="checkbox"
                                                id="edit-line-manager-first"
                                                label={
                                                    <div>
                                                        <strong>Allow Line Manager as First Signatory</strong>
                                                        <Form.Text className="d-block text-muted">
                                                            If enabled, line managers will be able to approve loan requests as the first signatory.
                                                        </Form.Text>
                                                    </div>
                                                }
                                                checked={formData.allow_line_manager_first_signatory}
                                                onChange={(e) => setFormData(prev => ({
                                                    ...prev,
                                                    allow_line_manager_first_signatory: e.target.checked
                                                }))}
                                                disabled={submitting}
                                            />
                                        </Form.Group>

                                        {/* Department Head First Signatory */}
                                        <Form.Group className="mb-0">
                                            <Form.Check
                                                type="checkbox"
                                                id="edit-dept-head-first"
                                                label={
                                                    <div>
                                                        <strong>Allow Department Head as First Signatory</strong>
                                                        <Form.Text className="d-block text-muted">
                                                            If enabled, department heads will be able to approve loan requests as the first signatory.
                                                        </Form.Text>
                                                    </div>
                                                }
                                                checked={formData.allow_department_head_first_signatory}
                                                onChange={(e) => setFormData(prev => ({
                                                    ...prev,
                                                    allow_department_head_first_signatory: e.target.checked
                                                }))}
                                                disabled={submitting}
                                            />
                                        </Form.Group>
                                    </CardBody>
                                </Card>

                                {/* Warning Alert */}
                                <Alert variant="warning" className="mb-0">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    Changing these settings may affect pending and future loan requests.
                                </Alert>
                            </Form>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton 
                            variant="secondary" 
                            onClick={handleCloseEditModal} 
                            disabled={submitting}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={updateSettings}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Settings
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* ============================================================ */}
                {/* DETAILS MODAL */}
                {/* ============================================================ */}
                <Modal show={showDetailsModal} onHide={handleCloseDetailsModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Loan Settings Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedSetting && (
                            <div>
                                {/* Company Information */}
                                <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Company Information</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={12}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Company Name</small>
                                                    <h5 className="mb-0">{selectedSetting.company_name}</h5>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Approval Workflow Configuration */}
                                <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Approval Workflow Configuration</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Line Manager as First Signatory</small>
                                                    <div className="mt-2">
                                                        {selectedSetting.allow_line_manager_first_signatory ? (
                                                            <Badge bg="success" className="fs-6">
                                                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                                Enabled
                                                            </Badge>
                                                        ) : (
                                                            <Badge bg="secondary" className="fs-6">
                                                                <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                                Disabled
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <small className="text-muted d-block mt-2">
                                                        Line managers {selectedSetting.allow_line_manager_first_signatory ? 'can' : 'cannot'} approve requests as first signatory
                                                    </small>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Department Head as First Signatory</small>
                                                    <div className="mt-2">
                                                        {selectedSetting.allow_department_head_first_signatory ? (
                                                            <Badge bg="success" className="fs-6">
                                                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                                Enabled
                                                            </Badge>
                                                        ) : (
                                                            <Badge bg="secondary" className="fs-6">
                                                                <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                                Disabled
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <small className="text-muted d-block mt-2">
                                                        Department heads {selectedSetting.allow_department_head_first_signatory ? 'can' : 'cannot'} approve requests as first signatory
                                                    </small>
                                                </div>
                                            </Col>
                                        </Row>

                                        <Alert variant="info" className="mb-0 mt-3">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                            <strong>Approval Flow:</strong> These settings determine who can act as the first signatory in the loan approval workflow.
                                        </Alert>
                                    </CardBody>
                                </Card>

                                {/* Timestamp Information */}
                                <Card className="border mb-0">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Timestamp Information</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-0">
                                                    <small className="text-muted d-block">Created At</small>
                                                    <strong>
                                                        {new Date(selectedSetting.created_at).toLocaleString('en-US', {
                                                            year: 'numeric',
                                                            month: 'long',
                                                            day: 'numeric',
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}
                                                    </strong>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-0">
                                                    <small className="text-muted d-block">Last Updated</small>
                                                    <strong>
                                                        {new Date(selectedSetting.updated_at).toLocaleString('en-US', {
                                                            year: 'numeric',
                                                            month: 'long',
                                                            day: 'numeric',
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}
                                                    </strong>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseDetailsModal}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && selectedSetting && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    handleCloseDetailsModal();
                                    handleShowEditModal(selectedSetting);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-broken" className="me-1" />
                                Edit Settings
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* ============================================================ */}
                {/* DELETE MODAL */}
                {/* ============================================================ */}
                <Modal show={showDeleteModal} onHide={handleCloseDeleteModal} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            Delete Loan Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedSetting && (
                            <div>
                                {/* Danger Alert */}
                                <Alert variant="danger">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    <strong>Warning:</strong> This action cannot be undone. Deleting these settings may affect loan workflows.
                                </Alert>

                                <p>
                                    Are you sure you want to delete loan settings for{' '}
                                    <strong>{selectedSetting.company_name}</strong>?
                                </p>

                                {/* Current Settings Summary */}
                                <div className="bg-light p-3 rounded">
                                    <h6 className="mb-2">Current Settings:</h6>
                                    <ul className="mb-0">
                                        <li>
                                            Line Manager First:{' '}
                                            <strong>
                                                {selectedSetting.allow_line_manager_first_signatory ? 'Enabled' : 'Disabled'}
                                            </strong>
                                        </li>
                                        <li>
                                            Department Head First:{' '}
                                            <strong>
                                                {selectedSetting.allow_department_head_first_signatory ? 'Enabled' : 'Disabled'}
                                            </strong>
                                        </li>
                                        <li>
                                            Created:{' '}
                                            <strong>
                                                {new Date(selectedSetting.created_at).toLocaleDateString()}
                                            </strong>
                                        </li>
                                    </ul>
                                </div>

                                {/* Warning Note */}
                                <Alert variant="warning" className="mt-3 mb-0">
                                    <small>
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        <strong>Note:</strong> You can recreate these settings later if needed.
                                    </small>
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton 
                            variant="secondary" 
                            onClick={handleCloseDeleteModal} 
                            disabled={submitting}
                        >
                            Cancel
                        </AppButton>
                        <AppButton 
                            variant="danger" 
                            onClick={deleteSettings} 
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Yes, Delete Settings
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default LoanSettings;