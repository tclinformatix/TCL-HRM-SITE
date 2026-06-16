'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const CompanySalaryAppraisalSettingsPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('company-salary-appraisal-settings', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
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

    const getDaysInMonth = (month) => {
        const daysInMonth = {
            1: 31,  // January
            2: 28,  // February (we'll use 28, not accounting for leap years)
            3: 31,  // March
            4: 30,  // April
            5: 31,  // May
            6: 30,  // June
            7: 31,  // July
            8: 31,  // August
            9: 30,  // September
            10: 31, // October
            11: 30, // November
            12: 31  // December
        };
        return daysInMonth[month] || 31;
    };

    // Form States
    const [formData, setFormData] = useState({
        company: '',
        policy: 0,
        date: 1,
        month: 1,
        is_department_lead_first_signatory: true
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const resetForm = () => {
        setFormData({
            company: '',
            policy: 0,
            date: 1,
            month: 1,
            is_department_lead_first_signatory: true
        });
    };

    const handleMonthChange = (newMonth) => {
        const maxDays = getDaysInMonth(parseInt(newMonth));
        setFormData(prev => ({
            ...prev,
            month: newMonth,
            // If current day is greater than max days in new month, reset to max day
            date: prev.date > maxDays ? maxDays : prev.date
        }));
    };

    const getMonthName = (monthNumber) => {
        const months = [
            '', 'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return months[monthNumber] || 'Unknown';
    };

    // API Functions
    const fetchSettings = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setSettings(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch settings');
            }
        } catch (error) {
            showAlert('Failed to load salary appraisal settings', 'danger');
            setSettings([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchUtilsData = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/fetch-utils/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setCompanies(data.companies || []);
            }
        } catch (error) {
            showAlert('Failed to load companies', 'warning');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const createSettings = async () => {
        if (!formData.company || formData.policy < 0) {
            setModalError('Please fill all required fields correctly'); // Replace showAlert with this
            return;
        }

        setSubmitting(true);
        setModalError(''); // Add this line

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/create/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    company: formData.company,
                    policy: formData.policy,
                    date: parseInt(formData.date),
                    month: parseInt(formData.month),
                    is_department_lead_first_signatory: formData.is_department_lead_first_signatory,
                })
            });

            if (response.ok) {
                showAlert('Salary appraisal settings created successfully', 'success');
                await fetchSettings();
                setShowCreateModal(false);
                resetForm();
            } else {
                const error = await response.json();
                showAlert(`Failed to create settings: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            setModalError('An error occurred while creating settings'); // Add this instead of showAlert
        } finally {
            setSubmitting(false);
        }
    };

    const updateSettings = async () => {
        if (!formData.company || formData.policy < 0) {
            setModalError('Please fill all required fields correctly'); // Replace showAlert
            return;
        }

        setSubmitting(true);
        setModalError(''); // Add this line

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/${selectedSetting.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    company: formData.company,
                    policy: formData.policy,
                    date: parseInt(formData.date),
                    month: parseInt(formData.month),
                    is_department_lead_first_signatory: formData.is_department_lead_first_signatory
                })
            });

            if (response.ok) {
                showAlert('Settings updated successfully', 'success');
                await fetchSettings();
                setShowEditModal(false);
                setSelectedSetting(null);
                resetForm();
            } else {
                const errorData = await response.json();
                setModalError(errorData.message || 'Failed to update settings'); // Add this
            }
        } catch (error) {
            setModalError('An error occurred while updating settings'); // Add this
        } finally {
            setSubmitting(false);
        }
    };

    const deleteSettings = async () => {
        if (!selectedSetting) return;

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/${selectedSetting.id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Settings deleted successfully', 'success');
                await fetchSettings();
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

    // Modal Handlers
    const handleCloseCreateModal = () => {
        setShowCreateModal(false);
        setModalError(''); // Add this line
        resetForm();
    };

    const handleCloseEditModal = () => {
        setShowEditModal(false);
        setModalError(''); // Add this line
        setSelectedSetting(null);
        resetForm();
    };

    const handleShowDetailsModal = (setting) => {
        setSelectedSetting(setting);
        setShowDetailsModal(true);
    };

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
            policy: setting.policy,
            date: setting.date || 1,
            month: setting.month || 1,
            is_department_lead_first_signatory: setting.is_department_lead_first_signatory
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

    const handleCloseDetailsModal = () => {
        setShowDetailsModal(false);
        setSelectedSetting(null);
    };

    const clearFilters = () => {
        setSearchTerm('');
        setSelectedCompany('');
        setCurrentPage(1);
    };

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
                await Promise.all([fetchSettings(), fetchUtilsData()]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchSettings, fetchUtilsData]);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Salary Appraisal" title="Company Settings" />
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
                <PageTitle subName="Salary Appraisal" title="Company Settings" />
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
        <PageAccessGuard featureName="company-salary-appraisal-settings" requiredAction="view">
            <>
                <PageTitle subName="Salary Appraisal" title="Company Settings" />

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
                                        Salary Appraisal Settings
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

                                <Alert variant="info" className="mt-3 mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Configure salary appraisal policies and approval workflow settings for each company.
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
                                                : 'Configure salary appraisal settings for your companies.'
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
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Company</th>
                                                    <th>Policy (%)</th>
                                                    <th>Day & Month</th>
                                                    <th>Department Lead First</th>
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
                                                            <Badge bg="primary" className="fs-6">
                                                                {setting.policy}%
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <small className="text-muted">
                                                                    Day {setting.date} of{' '}
                                                                    {['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][setting.month]}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {setting.is_department_lead_first_signatory ? (
                                                                <Badge bg="success">
                                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                                    Yes
                                                                </Badge>
                                                            ) : (
                                                                <Badge bg="secondary">
                                                                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                                    No
                                                                </Badge>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <AppButton
                                                                    variant="soft-info"
                                                                    onClick={() => handleShowDetailsModal(setting)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-primary"
                                                                        onClick={() => handleShowEditModal(setting)}
                                                                        title="Edit Settings"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-broken" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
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

                {/* Create Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:settings-broken" className="me-2" />
                            Add Salary Appraisal Settings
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
                                    onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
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

                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Policy (%) <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="number"
                                    value={formData.policy}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        const decimalPlaces = value.includes('.') ? value.split('.')[1].length : 0;

                                        if (decimalPlaces > 2) {
                                            setModalError('Policy percentage cannot have more than 2 decimal places');
                                        } else {
                                            setModalError('');
                                            setFormData(prev => ({ ...prev, policy: value }));
                                        }
                                    }}
                                    onBlur={(e) => {
                                        const value = parseFloat(e.target.value);
                                        if (!isNaN(value)) {
                                            setFormData(prev => ({ ...prev, policy: value.toFixed(2) }));
                                        }
                                    }}
                                    disabled={submitting}
                                    placeholder="Enter policy percentage"
                                    min="0"
                                    step="0.01"
                                    isInvalid={modalError !== ''}
                                    required
                                />
                                {modalError && (
                                    <Form.Control.Feedback type="invalid">
                                        {modalError}
                                    </Form.Control.Feedback>
                                )}
                                <Form.Text className="text-muted">
                                    Default salary increment policy percentage for the company.
                                </Form.Text>
                            </Form.Group>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Month <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Select
                                            value={formData.month}
                                            onChange={(e) => handleMonthChange(e.target.value)}
                                            disabled={submitting}
                                        >
                                            <option value="1">January</option>
                                            <option value="2">February</option>
                                            <option value="3">March</option>
                                            <option value="4">April</option>
                                            <option value="5">May</option>
                                            <option value="6">June</option>
                                            <option value="7">July</option>
                                            <option value="8">August</option>
                                            <option value="9">September</option>
                                            <option value="10">October</option>
                                            <option value="11">November</option>
                                            <option value="12">December</option>
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            Month when policy becomes effective.
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Day <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Select
                                            value={formData.date}
                                            onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                                            disabled={submitting}
                                        >
                                            {Array.from({ length: getDaysInMonth(parseInt(formData.month)) }, (_, i) => i + 1).map(day => (
                                                <option key={day} value={day}>{day}</option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            Day of the month (1-{getDaysInMonth(parseInt(formData.month))}).
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    id="create-dept-lead-first"
                                    label="Department Lead as First Signatory"
                                    checked={formData.is_department_lead_first_signatory}
                                    onChange={(e) => setFormData(prev => ({
                                        ...prev,
                                        is_department_lead_first_signatory: e.target.checked
                                    }))}
                                    disabled={submitting}
                                />
                                <Form.Text className="text-muted">
                                    If enabled, department leads will approve salary increment requests before other signatory layers.
                                </Form.Text>
                            </Form.Group>

                            <Alert variant="info" className="mb-0">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                These settings will apply to all salary increment requests for the selected company.
                            </Alert>
                            {formData.policy > 0 ? (
                                <Alert variant="success" className="mt-3 mb-0">
                                    <IconifyIcon icon="solar:calendar-mark-broken" className="me-2" />
                                    <strong>Auto Increment:</strong> A {formData.policy}% salary increment will be automatically applied every year on Day {formData.date} of {getMonthName(parseInt(formData.month))}.
                                </Alert>
                            ) : (
                                <Alert variant="danger" className="mt-3 mb-0">
                                    <IconifyIcon icon="solar:calendar-mark-broken" className="me-2" />
                                    <strong>No Auto Increment</strong> will be applied every year on Day {formData.date} of {getMonthName(parseInt(formData.month))}. But to allow auto increment, set a policy greater than 0%.
                                </Alert>
                            )}
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCreateModal(false)} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={createSettings}
                            disabled={submitting || !formData.company || modalError !== ''}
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

                {/* Edit Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:settings-broken" className="me-2" />
                            Edit Salary Appraisal Settings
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

                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        Policy (%) <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Control
                                        type="number"
                                        value={formData.policy}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            const decimalPlaces = value.includes('.') ? value.split('.')[1].length : 0;

                                            if (decimalPlaces > 2) {
                                                setModalError('Policy percentage cannot have more than 2 decimal places');
                                            } else {
                                                setModalError('');
                                                setFormData(prev => ({ ...prev, policy: value }));
                                            }
                                        }}
                                        onBlur={(e) => {
                                            const value = parseFloat(e.target.value);
                                            if (!isNaN(value)) {
                                                setFormData(prev => ({ ...prev, policy: value.toFixed(2) }));
                                            }
                                        }}
                                        disabled={submitting}
                                        placeholder="Enter policy percentage"
                                        min="0"
                                        step="0.01"
                                        isInvalid={modalError !== ''}
                                        required
                                    />
                                    {modalError && (
                                        <Form.Control.Feedback type="invalid">
                                            {modalError}
                                        </Form.Control.Feedback>
                                    )}
                                </Form.Group>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>
                                                Month <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Select
                                                value={formData.month}
                                                onChange={(e) => handleMonthChange(e.target.value)}
                                                disabled={submitting}
                                            >
                                                <option value="1">January</option>
                                                <option value="2">February</option>
                                                <option value="3">March</option>
                                                <option value="4">April</option>
                                                <option value="5">May</option>
                                                <option value="6">June</option>
                                                <option value="7">July</option>
                                                <option value="8">August</option>
                                                <option value="9">September</option>
                                                <option value="10">October</option>
                                                <option value="11">November</option>
                                                <option value="12">December</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>
                                                Day <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Select
                                                value={formData.date}
                                                onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                                                disabled={submitting}
                                            >
                                                {Array.from({ length: getDaysInMonth(parseInt(formData.month)) }, (_, i) => i + 1).map(day => (
                                                    <option key={day} value={day}>{day}</option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        id="edit-dept-lead-first"
                                        label="Department Lead as First Signatory"
                                        checked={formData.is_department_lead_first_signatory}
                                        onChange={(e) => setFormData(prev => ({
                                            ...prev,
                                            is_department_lead_first_signatory: e.target.checked
                                        }))}
                                        disabled={submitting}
                                    />
                                    <Form.Text className="text-muted">
                                        If enabled, department leads will approve salary increment requests before other signatory layers.
                                    </Form.Text>
                                </Form.Group>

                                <Alert variant="warning" className="mb-0">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    Changing these settings may affect pending and future salary increment requests.
                                </Alert>

                                {formData.policy > 0 ? (
                                    <Alert variant="success" className="mt-3 mb-0">
                                        <IconifyIcon icon="solar:calendar-mark-broken" className="me-2" />
                                        <strong>Auto Increment:</strong> A {formData.policy}% salary increment will be automatically applied every year on Day {formData.date} of {getMonthName(parseInt(formData.month))}.
                                    </Alert>
                                ) : (
                                    <Alert variant="danger" className="mt-3 mb-0">
                                        <IconifyIcon icon="solar:calendar-mark-broken" className="me-2" />
                                        <strong>No Auto Increment</strong> will be applied every year on Day {formData.date} of {getMonthName(parseInt(formData.month))}. But to allow auto increment, set a policy greater than 0%.
                                    </Alert>
                                )}
                            </Form>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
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
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/*  Details Modal */}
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
                                        <h6 className="mb-0">Policy Configuration</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Increment Policy</small>
                                                    <h4>
                                                        <Badge bg="primary" className="fs-5">
                                                            {selectedSetting.policy}%
                                                        </Badge>
                                                    </h4>
                                                    <small className="text-muted">
                                                        Default increment percentage for salary appraisals
                                                    </small>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <small className="text-muted d-block">Effective Day & Month</small>
                                                    <div className="d-flex gap-2">
                                                        <Badge bg="info" className="fs-6">
                                                            Day: {selectedSetting.date}
                                                        </Badge>
                                                        <Badge bg="secondary" className="fs-6">
                                                            Month: {getMonthName(selectedSetting.month)}
                                                        </Badge>
                                                    </div>
                                                    <small className="text-muted d-block mt-2">
                                                        Auto increment becomes effective on the Day: {selectedSetting.date} of the Month: {getMonthName(selectedSetting.month)}
                                                    </small>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Approval Workflow</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <div className="d-flex align-items-center">
                                            <div className="flex-grow-1">
                                                <h6 className="mb-1">Department Lead as First Signatory</h6>
                                                <small className="text-muted">
                                                    Department leads {selectedSetting.is_department_lead_first_signatory ? 'will' : 'will not'} approve requests before other signatory layers
                                                </small>
                                            </div>
                                            <div>
                                                {selectedSetting.is_department_lead_first_signatory ? (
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
                                        </div>

                                        {selectedSetting.is_department_lead_first_signatory && (
                                            <Alert variant="info" className="mt-3 mb-0">
                                                <small>
                                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                    Approval Flow: <strong>Department Lead → Layer 1 → Layer 2 → ...</strong>
                                                </small>
                                            </Alert>
                                        )}
                                        {!selectedSetting.is_department_lead_first_signatory && (
                                            <Alert variant="info" className="mt-3 mb-0">
                                                <small>
                                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                    Approval Flow: <strong>Layer 1 → Layer 2 → Layer 3 → ...</strong>
                                                </small>
                                            </Alert>
                                        )}
                                    </CardBody>
                                </Card> */}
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

                {/* Delete Modal */}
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
                                    <strong>Warning:</strong> This action cannot be undone. Deleting these settings may affect salary increment workflows.
                                </Alert>

                                <p>Are you sure you want to delete salary appraisal settings for <strong>{selectedSetting.company_name}</strong>?</p>

                                <div className="bg-light p-3 rounded">
                                    <h6 className="mb-2">Current Settings:</h6>
                                    <ul className="mb-0">
                                        <li>Policy: <strong>{selectedSetting.policy}%</strong></li>
                                        <li>Effective Day: <strong>{selectedSetting.date}</strong></li>
                                        <li>Effective Month: <strong>{selectedSetting.month}</strong></li>
                                        <li>Department Lead First: <strong>{selectedSetting.is_department_lead_first_signatory ? 'Yes' : 'No'}</strong></li>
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
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton variant="danger" onClick={deleteSettings} disabled={submitting}>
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


export default CompanySalaryAppraisalSettingsPage;