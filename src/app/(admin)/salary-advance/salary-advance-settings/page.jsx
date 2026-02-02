'use client'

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
import { createSettingAPI, fetchSettingsAPI } from '@/app/(admin)/salary-advance/salary-advance-settings/api';

const SalaryAdvanceSettings = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('salary-advance-settings', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const [settings, setSettings] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCompany, setSelectedCompany] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedSetting, setSelectedSetting] = useState(null);

    // Alert State
    const [modalError, setModalError] = useState(''); // Add this line

    // Form States
    const [formData, setFormData] = useState({
        company: '',
        company_name: '',
        allow_line_manager_first_signatory: false,
        allow_department_head_first_signatory: false
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const handleShowDetailsModal = (setting) => {
        setSelectedSetting(setting);
        setShowDetailsModal(true);
    };
    
    const resetForm = () => {
        setFormData({
            company: '',
            company_name: '',
            allow_line_manager_first_signatory: false,
            allow_department_head_first_signatory: false
        });
    };

    const clearFilters = () => {
        setSearchTerm('');
        setSelectedCompany('');
        setCurrentPage(1);
    };

    const handleCompanyChange = (e) => {
        const companyId = e.target.value;
        const company = companies.find(c => c.id === companyId);

        setFormData(prev => ({
            ...prev,
            company: companyId,
            company_name: company?.name || "",
        }));
    };

    const handleCloseDetailsModal = () => {
        setShowDetailsModal(false);
        setSelectedSetting(null);
    };

    //Showing Popup
    const handleShowCreateModal = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create settings', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
    };

   const handleShowEditModal = (setting) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit settings', 'warning');
            return;
        }

        setSelectedSetting(setting);
        setFormData({
            company: setting.company.toString(),
            company_name: setting.company_name.toString(),
            allow_line_manager_first_signatory: setting.allow_line_manager_first_signatory || false,
            allow_department_head_first_signatory: setting.allow_department_head_first_signatory || false
        });
        setShowEditModal(true);
    };

    const handleShowDeleteModal = (setting) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete settings', 'warning');
            return;
        }
        setSelectedSetting(setting);
        setShowDeleteModal(true);
    };

    //API call and data handlers    
    //Get
    const fetchSettings = useCallback(async (companies) => {
        try {
            const response = await fetchSettingsAPI();
            if (response.ok) {
                const data = await response.json();
                
                // Check if data is an array or single object
                const dataArray = Array.isArray(data) ? data : [data];
                
                // Enrich each setting with company name
                const enrichedData = dataArray.map(setting => {
                    const company = companies.find(c => c.id === setting.company);
                    return {
                        ...setting,
                        company_name: company?.name || "Unknown Company"
                    };
                });

                setSettings(enrichedData);
            } else {
                throw new Error('Failed to fetch settings');
            }
        } catch (error) {
            console.error('Fetch settings error:', error);
            showAlert('Failed to load salary advance settings', 'danger');
            setSettings([]);
        }
    }, [companies, showAlert, companies]);

    //Create
    const createSettings = async () => {
        if (!formData.company) {
            setModalError('Please select a company');
            return;
        }

        setSubmitting(true);
        setModalError('');

        try {
            const response = await createSettingAPI(
                formData.company,
                formData.allow_line_manager_first_signatory,
                formData.allow_department_head_first_signatory
            );

            if (response.ok) {
                showAlert('Salary advance settings created successfully', 'success');
                const companies = await fetchUtilsData();
                await fetchSettings(companies);
                setShowCreateModal(false);
                resetForm();
            } else {
                const error = await response.json();
                showAlert(`Failed to create settings: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            setModalError('An error occurred while creating settings');
        } finally {
            setSubmitting(false);
        }
    };

    //Update
    const updateSettings = async () => {
        if (!selectedSetting?.id) {
            setModalError('No setting selected for update');
            return;
        }

        setSubmitting(true);
        setModalError('');

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/settings/${selectedSetting.id}/update/`, {
                method: 'PATCH', // Changed from PUT to PATCH
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    // Updated keys to match your Salary Advance Settings model
                    allow_line_manager_first_signatory: formData.allow_line_manager_first_signatory,
                    allow_department_head_first_signatory: formData.allow_department_head_first_signatory
                })
            });

            if (response.ok) {
                showAlert('Salary advance settings updated successfully', 'success');
                const companies = await fetchUtilsData();
                await fetchSettings(companies);
                setShowEditModal(false);
                setSelectedSetting(null);
                resetForm();
            } else {
                const errorData = await response.json();
                // Handle cases where error might be a string or an object
                setModalError(errorData.error || errorData.message || 'Failed to update settings');
            }
        } catch (error) {
            setModalError('An error occurred while updating settings');
            console.error("Update Error:", error);
        } finally {
            setSubmitting(false);
        }
    };

    //Delete
    const deleteSettings = async () => {
        if (!selectedSetting) return;

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/settings/${selectedSetting.id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Settings deleted successfully', 'success');
                const companies = await fetchUtilsData();
                await fetchSettings(companies);
                setShowDeleteModal(false);
                setSelectedSetting(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to delete settings: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to delete settings', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    //get
    const fetchUtilsData = useCallback(async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/settings/utils/`, {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                });
                if (response.ok) {
                    const data = await response.json();
                    setCompanies(data.companies || []);
                    return data.companies;
                }
            } catch (error) {
                showAlert('Failed to load companies', 'warning');
            }
        }, [API_BASE_URL, API_TOKEN]);

    // Get companies that don't have settings yet
    const availableCompanies = useMemo(() => {
        const settingsCompanyIds = settings.map(s => s.company);
        return companies.filter(c => !settingsCompanyIds.includes(c.id));
    }, [companies, settings]);

    // Filtered data
    const filteredSettings = useMemo(() => {
        let filtered = settings.filter(setting => {
            const matchesSearch = searchTerm === '' ||
                setting.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                setting.policy?.toString().includes(searchTerm);

            const matchesCompany = selectedCompany === '' || setting.company.toString() === selectedCompany;

            return matchesSearch && matchesCompany;
        });

        // Sort by company name
        filtered.sort((a, b) => (a.company_name || '').localeCompare(b.company_name || ''));

        return filtered;
    }, [settings, searchTerm, selectedCompany]);

    // Pagination
    const totalPages = Math.ceil(filteredSettings.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentSettings = filteredSettings.slice(startIndex, endIndex);
        // Effects
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCompany]);
    
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                // Fetch companies first, then settings (so company names can be enriched)
                const companies = await fetchUtilsData();
                await fetchSettings(companies);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [permissionsLoading, uiPermissions.canView]);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Salary Advance" title="Company Settings" />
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

    if (loading) {
        return (
            <>
                <PageTitle subName="Salary Advance" title="Company Settings" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading settings...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="company-salary-advance-settings" requiredAction="view">
            <>
                <PageTitle subName="Salary Advance" title="Company Settings" />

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
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Salary Advance Settings
                                    </CardTitle>
                                    {uiPermissions.canCreate && availableCompanies.length > 0 && (
                                        <Button
                                            variant="primary"
                                            onClick={handleShowCreateModal}
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Settings
                                        </Button>
                                    )}
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by company name or policy..."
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
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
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
                                                disabled={!searchTerm && !selectedCompany}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Alert variant="info" className="mt-3 mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Configure salary advance policies and approval workflow settings for each company.
                                </Alert>

                                {/* Filter Summary */}
                                {(searchTerm || selectedCompany) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredSettings.length} of {settings.length} settings
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {selectedCompany && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === selectedCompany)?.name}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentSettings.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:settings-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Settings Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredSettings.length === 0 && settings.length > 0
                                                ? 'Try adjusting your search or filter criteria'
                                                : 'Configure salary advance settings for your companies.'
                                            }
                                        </p>
                                        {filteredSettings.length === 0 && settings.length > 0 && (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        )}
                                        {settings.length === 0 && uiPermissions.canCreate && availableCompanies.length > 0 && (
                                            <Button
                                                variant="primary"
                                                onClick={handleShowCreateModal}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Settings
                                            </Button>
                                        )}
                                    </div>
                                ) : (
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
                                                {currentSettings.map((setting, idx) => (
                                                    <tr key={setting.id}>
                                                        <td>{startIndex + idx + 1}</td>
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
                                                                <Button
                                                                    variant="soft-info"
                                                                    onClick={() => handleShowDetailsModal(setting)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        onClick={() => handleShowEditModal(setting)}
                                                                        title="Edit Settings"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-broken" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        onClick={() => handleShowDeleteModal(setting)}
                                                                        title="Delete Settings"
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredSettings.length)} of {filteredSettings.length} settings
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

                {/* Create New Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:settings-broken" className="me-2" />
                            Add Salary Advance Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" className="mb-3" dismissible onClose={() => setModalError('')}>
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}
                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Company <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={formData.company}
                                    onChange={(e) => handleCompanyChange(e)}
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
                                    Only companies without existing settings are shown.
                                </Form.Text>
                            </Form.Group>

                            <Card className="border mb-3">
                                <CardHeader className="bg-light">
                                    <h6 className="mb-0">Approval Workflow Settings</h6>
                                </CardHeader>
                                <CardBody>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            id="create-line-manager-first"
                                            label={
                                                <div>
                                                    <strong>Allow Line Manager as First Signatory</strong>
                                                    <Form.Text className="d-block text-muted">
                                                        If enabled, line managers will be able to approve salary advance requests as the first signatory.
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

                                    <Form.Group className="mb-0">
                                        <Form.Check
                                            type="checkbox"
                                            id="create-dept-head-first"
                                            label={
                                                <div>
                                                    <strong>Allow Department Head as First Signatory</strong>
                                                    <Form.Text className="d-block text-muted">
                                                        If enabled, department heads will be able to approve salary advance requests as the first signatory.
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

                            <Alert variant="info" className="mb-0">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                These settings will determine the approval workflow for salary advance requests in the selected company.
                            </Alert>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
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
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:settings-broken" className="me-2" />
                            Edit Salary Advance Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" className="mb-3" dismissible onClose={() => setModalError('')}>
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}
                        {selectedSetting && (
                            <Form>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedSetting.company_name}
                                        disabled
                                        readOnly
                                    />
                                </Form.Group>

                                <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Approval Workflow Settings</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Form.Group className="mb-3">
                                            <Form.Check
                                                type="checkbox"
                                                id="edit-line-manager-first"
                                                label={
                                                    <div>
                                                        <strong>Allow Line Manager as First Signatory</strong>
                                                        <Form.Text className="d-block text-muted">
                                                            If enabled, line managers will be able to approve salary advance requests as the first signatory.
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

                                        <Form.Group className="mb-0">
                                            <Form.Check
                                                type="checkbox"
                                                id="edit-dept-head-first"
                                                label={
                                                    <div>
                                                        <strong>Allow Department Head as First Signatory</strong>
                                                        <Form.Text className="d-block text-muted">
                                                            If enabled, department heads will be able to approve salary advance requests as the first signatory.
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

                                <Alert variant="warning" className="mb-0">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    Changing these settings may affect pending and future salary advance requests.
                                </Alert>
                            </Form>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={updateSettings}
                            disabled={submitting || modalError !== ''}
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
                        </Button>
                    </Modal.Footer>
                </Modal>

                <Modal show={showDetailsModal} onHide={handleCloseDetailsModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Settings Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedSetting && (
                            <div>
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
                                            <strong>Approval Flow:</strong> These settings determine who can act as the first signatory in the salary advance approval workflow.
                                        </Alert>
                                    </CardBody>
                                </Card>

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
                        <Button variant="secondary" onClick={handleCloseDetailsModal}>
                            Close
                        </Button>
                        {uiPermissions.canUpdate && selectedSetting && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    handleCloseDetailsModal();
                                    handleShowEditModal(selectedSetting);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-broken" className="me-1" />
                                Edit Settings
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            Delete Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedSetting && (
                            <div>
                                <Alert variant="danger">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    <strong>Warning:</strong> This action cannot be undone. Deleting these settings may affect salary advance workflows.
                                </Alert>

                                <p>Are you sure you want to delete salary advance settings for <strong>{selectedSetting.company_name}</strong>?</p>

                                <div className="bg-light p-3 rounded">
                                    <h6 className="mb-2">Current Settings:</h6>
                                    <ul className="mb-0">
                                        <li>Line Manager First: <strong>{selectedSetting.allow_line_manager_first_signatory ? 'Enabled' : 'Disabled'}</strong></li>
                                        <li>Department Head First: <strong>{selectedSetting.allow_department_head_first_signatory ? 'Enabled' : 'Disabled'}</strong></li>
                                        <li>Created: <strong>{new Date(selectedSetting.created_at).toLocaleDateString()}</strong></li>
                                    </ul>
                                </div>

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
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button variant="danger" onClick={deleteSettings} disabled={submitting}>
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
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
}

export default SalaryAdvanceSettings;