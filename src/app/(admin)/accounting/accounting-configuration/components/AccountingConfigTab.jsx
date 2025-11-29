import { useState, useEffect } from 'react';
import {
    Button, Card, CardHeader, CardBody, CardFooter, Spinner, Row, Col, Badge, Alert, Modal
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { accountingConfigApi } from '../utils/accountingConfigApi';
import AccountingConfigModal from '../modals/AccountingConfigModal';

const AccountingConfigTab = ({ uiPermissions, showAlert }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [config, setConfig] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [modalError, setModalError] = useState('');

    // Fetch configuration
    const fetchConfig = async () => {
        try {
            setLoading(true);
            const data = await accountingConfigApi.getConfigs();
            // Usually one config per company
            if (data && data.length > 0) {
                setConfig(data[0]);
            } else {
                setConfig(null);
            }
        } catch (error) {
            showAlert(`Failed to load configuration: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (uiPermissions.canView) {
            fetchConfig();
        }
    }, [uiPermissions.canView]);

    // Modal Handlers
    const handleShowModal = (mode) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create configuration', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update configuration', 'warning');
            return;
        }

        setModalMode(mode);
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setModalMode('create');
        setModalError('');
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setModalError(''); // Clear errors when closing
    };

    const handleSave = async (formData) => {
        try {
            setSubmitting(true);
            setModalError('');
            if (modalMode === 'create') {
                await accountingConfigApi.createConfig(formData);
                showAlert('Configuration created successfully', 'success');
                await fetchConfig();
                handleCloseModal();
            } else if (modalMode === 'edit') {
                await accountingConfigApi.updateConfig(config.company, formData);
                showAlert('Configuration updated successfully', 'success');
                await fetchConfig();
                handleCloseModal();
            }
        } catch (error) {
            setModalError(error.message || 'Failed to save configuration');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete configuration', 'warning');
            return;
        }
        setShowDeleteModal(true);
    };

    const handleConfirmDelete = async () => {
        try {
            setSubmitting(true);
            setModalError('');
            await accountingConfigApi.deleteConfig(config.company);
            showAlert('Configuration deleted successfully', 'success');
            setConfig(null);
            setShowDeleteModal(false);
        } catch (error) {
            setModalError(error.message || 'Failed to delete configuration');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading configuration...</p>
            </div>
        );
    }

    // No configuration exists
    if (!config) {
        return (
            <div className="p-4">
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:settings-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No Configuration Found</h5>
                    <p className="text-muted">
                        Accounting configuration has not been set up for this company yet.
                    </p>
                    {uiPermissions.canCreate && (
                        <Button variant="primary" onClick={() => handleShowModal('create')}>
                            <IconifyIcon icon="solar:plus-broken" className="me-1" />
                            Create Configuration
                        </Button>
                    )}
                </div>
                {/* Configuration Modal */}
                <AccountingConfigModal
                    show={showModal}
                    mode={modalMode}
                    config={config}
                    onHide={handleCloseModal}
                    onSave={handleSave}
                    submitting={submitting}
                    error={modalError}
                    onClearError={() => setModalError('')}
                />
            </div>
        );
    }

    // Configuration exists - display in cards
    return (
        <>
            <div className="p-4">
                {/* Action buttons */}
                <div className="d-flex justify-content-end mb-4 gap-2">
                    {uiPermissions.canUpdate && (
                        <Button
                            variant="primary"
                            onClick={() => handleShowModal('edit')}
                            disabled={submitting}
                        >
                            <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                            Edit Configuration
                        </Button>
                    )}
                    {uiPermissions.canDelete && (
                        <Button
                            variant="danger"
                            onClick={handleDelete}
                            disabled={submitting}
                        >
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                            Delete
                        </Button>
                    )}
                </div>

                <Row>
                    {/* COA Setup Card */}
                    <Col md={6} className="mb-4">
                        <Card className="h-100">
                            <CardHeader className="bg-primary text-white">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                                    Chart of Accounts Setup
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <div className="mb-3">
                                    <small className="text-muted">COA Type</small>
                                    <div>
                                        <Badge bg={config.coa_type === 'SINGLE' ? 'success' : 'info'}>
                                            {config.coa_type}
                                        </Badge>
                                    </div>
                                </div>
                                {config.coa_type === 'MULTIPLE' && (
                                    <>
                                        <div className="mb-3">
                                            <small className="text-muted">Entity Type</small>
                                            <div>{config.coa_entity_type || 'N/A'}</div>
                                        </div>
                                        <div className="mb-3">
                                            <small className="text-muted">Sync Depth</small>
                                            <div>{config.sync_depth} levels</div>
                                        </div>
                                    </>
                                )}
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Code Generation Card */}
                    <Col md={6} className="mb-4">
                        <Card className="h-100">
                            <CardHeader className="bg-info text-white">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:code-broken" className="me-2" />
                                    Code Generation Settings
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <div className="mb-3">
                                    <small className="text-muted">Code Format</small>
                                    <div>{config.code_format}</div>
                                </div>
                                <div className="mb-3">
                                    <small className="text-muted">Spacing Strategy</small>
                                    <div>{config.get_spacicing_strategy_display}</div>
                                </div>
                                <div className="mb-3">
                                    <small className="text-muted">Max Hierarchy Depth</small>
                                    <div>{config.max_hierarchy_depth} levels</div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Account Settings Card */}
                    <Col md={6} className="mb-4">
                        <Card className="h-100">
                            <CardHeader className="bg-warning text-dark">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:bill-list-broken" className="me-2" />
                                    Account Settings
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <div className="mb-3">
                                    <small className="text-muted">Allow Transactions on Header</small>
                                    <div>
                                        <Badge bg={config.allow_transactions_on_header ? 'success' : 'secondary'}>
                                            {config.allow_transactions_on_header ? 'Yes' : 'No'}
                                        </Badge>
                                    </div>
                                </div>
                                <div className="mb-3">
                                    <small className="text-muted">Enforce Parent Type Match</small>
                                    <div>
                                        <Badge bg={config.enforce_parent_type_match ? 'success' : 'secondary'}>
                                            {config.enforce_parent_type_match ? 'Yes' : 'No'}
                                        </Badge>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Fiscal Year Settings Card */}
                    <Col md={6} className="mb-4">
                        <Card className="h-100">
                            <CardHeader className="bg-success text-white">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                    Fiscal Year Settings
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <div className="mb-3">
                                    <small className="text-muted">Fiscal Year Start</small>
                                    <div>
                                        {config.fiscal_year_start_month}/{config.fiscal_year_start_day}
                                        {' '}
                                        <small className="text-muted">
                                            (Month/Day)
                                        </small>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Currency Settings Card */}
                    <Col md={12} className="mb-4">
                        <Card>
                            <CardHeader className="bg-secondary text-white">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:dollar-broken" className="me-2" />
                                    Currency Settings
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <small className="text-muted">Base Currency</small>
                                            <div>{config.currency_code || 'Not set'}</div>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <small className="text-muted">Multi-Currency Enabled</small>
                                            <div>
                                                <Badge bg={config.enable_multi_currency ? 'success' : 'secondary'}>
                                                    {config.enable_multi_currency ? 'Yes' : 'No'}
                                                </Badge>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Template Info Card */}
                    {config.industry_template && (
                        <Col md={12}>
                            <Alert variant="info" className="mb-0">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                <strong>Industry Template:</strong> {config.industry_template}
                            </Alert>
                        </Col>
                    )}
                </Row>
            </div>

            {/* Configuration Modal */}
            <AccountingConfigModal
                show={showModal}
                mode={modalMode}
                config={config}
                onHide={handleCloseModal}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
                onClearError={() => setModalError('')}
            />

            {/* Delete Confirmation Modal */}
            <Modal show={showDeleteModal} onHide={handleCloseDeleteModal} centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-2 text-danger" />
                        Confirm Delete
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {modalError && (
                        <Alert variant="danger" dismissible onClose={() => setModalError('')} className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            {modalError}
                        </Alert>
                    )}
                    <Alert variant="warning" className="mb-3">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                        This action cannot be undone!
                    </Alert>
                    <p className="mb-0">
                        Are you sure you want to delete this accounting configuration?
                        All settings will be permanently removed.
                    </p>
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant="secondary"
                        onClick={handleCloseDeleteModal}
                        disabled={submitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="danger"
                        onClick={handleConfirmDelete}
                        disabled={submitting}
                    >
                        {submitting ? (
                            <>
                                <Spinner size="sm" className="me-2" />
                                Deleting...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                                Delete Configuration
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default AccountingConfigTab;