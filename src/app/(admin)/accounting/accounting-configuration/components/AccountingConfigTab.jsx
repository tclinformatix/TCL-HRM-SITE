import { useState, useEffect } from 'react';
import {
    Spinner, Col, Row, Badge, Card, CardHeader, CardBody, Alert
} from 'react-bootstrap';
import Button from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { accountingConfigApi } from '../utils/accountingConfigApi';
import AccountingConfigModal from '../modals/AccountingConfigModal';
import DeleteConfirmModal from '../../../../../components/modals/DeleteConfirmModal';
import HistoryViewModal from '../../../../../components/modals/HistoryViewModal';
import formatDate from '@/utils/formatDate';

const AccountingConfigTab = ({ uiPermissions, showAlert, companyId }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [config, setConfig] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteError, setDeleteError] = useState(''); // Add this

    // History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    
    // Fetch accounting configuration
    const fetchConfig = async () => {
        if (!companyId) return;

        try {
            setLoading(true);
            const data = await accountingConfigApi.getConfigs(companyId);
            setConfig(data && data.length > 0 ? data[0] : null);
        } catch (error) {
            showAlert(`Failed to load accounting configuration: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async (historyId = null) => {
        return (historyId) ? 
            await accountingConfigApi.getHistory(historyId) :
            await accountingConfigApi.getHistory();
    }

    useEffect(() => {
        if (uiPermissions.canView && companyId) {
            fetchConfig();
        }
    }, [uiPermissions.canView, companyId]);

    // Modal Handlers
    const handleShowModal = (mode) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create accounting configurations', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update accounting configurations', 'warning');
            return;
        }

        if (mode === 'create' && config) {
            showAlert('Accounting configuration already exists for this company. Each company can have only one accounting configuration.', 'warning');
            return;
        }

        setModalMode(mode);
        setShowModal(true);
    };

    const handleShowHistoryModal = ()=>{
        if(!uiPermissions.canAuditViewModel){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setShowHistoryModal(true);
    }

    const handleCloseModal = () => {
        setShowModal(false);
        setModalMode('create');
    };

    const handleSave = async (formData) => {
        try {
            setSubmitting(true);

            const dataWithCompany = {
                ...formData,
                company: companyId
            };

            if (modalMode === 'create') {
                await accountingConfigApi.createConfig(dataWithCompany);
                showAlert('Accounting configuration created successfully', 'success');
            } else if (modalMode === 'edit') {
                await accountingConfigApi.updateConfig(config.pk, dataWithCompany);
                showAlert('Accounting configuration updated successfully', 'success');
            }
            await fetchConfig();
            handleCloseModal();
        } catch (error) {
            throw error;
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete accounting configurations', 'warning');
            return;
        }
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setDeleteError(''); // Add this
    };

    const handleConfirmDelete = async () => {
        try {
            setSubmitting(true);
            setDeleteError(''); // Clear any previous errors
            await accountingConfigApi.deleteConfig(config.pk);
            showAlert('Accounting configuration deleted successfully', 'success');
            await fetchConfig();
            handleCloseDeleteModal();
        } catch (error) {
            setDeleteError(error.message); // Set error instead of showing alert
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading accounting configuration...</p>
            </div>
        );
    }

    // No configuration exists
    if (!config) {
        return (
            <>
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:settings-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No Accounting Configuration</h5>
                    <p className="text-muted">
                        This company doesn&apos;t have an accounting configuration yet.
                    </p>
                    {uiPermissions.canCreate && (
                        <Button
                            variant="primary"
                            onClick={() => handleShowModal('create')}
                            disabled={submitting}
                            className="d-inline-flex align-items-center gap-1"
                            style={{ height: 38 }}
                        >
                            <IconifyIcon icon="solar:plus-broken" className="fs-16" />
                            Create Configuration
                        </Button>
                    )}
                </div>

                <AccountingConfigModal
                    show={showModal}
                    mode={modalMode}
                    config={null}
                    onHide={handleCloseModal}
                    onSave={handleSave}
                    submitting={submitting}
                    companyId={companyId}
                />
            </>
        );
    }

    // Configuration exists - show details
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
                            className="d-inline-flex align-items-center gap-1"
                            style={{ height: 38 }}
                        >
                            <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                            Edit Configuration
                        </Button>
                    )}
                    {uiPermissions.canDelete && (
                        <Button
                            variant="danger"
                            onClick={handleDelete}
                            disabled={submitting}
                            className="d-inline-flex align-items-center gap-1"
                            style={{ height: 38 }}
                        >
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-16" />
                            Delete
                        </Button>
                    )}
                    {uiPermissions.canAuditViewModel && (
                        <Button
                            variant="secondary"
                            onClick={handleShowHistoryModal}
                            disabled={submitting}
                            className="d-inline-flex align-items-center gap-1"
                            style={{ height: 38 }}
                        >
                            <IconifyIcon icon="solar:clipboard-check-broken" className="fs-16" />
                            History
                        </Button>
                    )}
                </div>

                <Row>
                    {/* COA Setup Card */}
                    <Col md={6} className="mb-4">
                        <Card className="h-100">
                            <CardHeader className="bg-light-subtle">
                                <h6 className="mb-0 fw-semibold">
                                    <IconifyIcon icon="solar:document-text-broken" className="me-2 text-primary" />
                                    Chart of Accounts Setup
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <div className="mb-3">
                                    <small className="text-muted">COA Type</small>
                                    <div>
                                        <Badge bg={config.coa_type === 'SINGLE' ? 'success' : 'info'}>
                                            {config.coa_type || 'Not set'}
                                        </Badge>
                                    </div>
                                </div>
                                {config.coa_type === 'MULTIPLE' && (
                                    <>
                                        <div className="mb-3">
                                            <small className="text-muted">Entity Type</small>
                                            <div>{config.coa_entity_type_display || 'N/A'}</div>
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
                            <CardHeader className="bg-light-subtle">
                                <h6 className="mb-0 fw-semibold">
                                    <IconifyIcon icon="solar:code-broken" className="me-2 text-info" />
                                    Code Generation Settings
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <div className="mb-3">
                                    <small className="text-muted">Code Format</small>
                                    <div>
                                        <Badge bg="info">
                                            {config.code_format || 'Not set'}
                                        </Badge>
                                    </div>
                                </div>
                                <div className="mb-3">
                                    <small className="text-muted">Spacing Strategy</small>
                                    <div>{config.get_spacicing_strategy_display || config.spacing_strategy || 'N/A'}</div>
                                </div>
                                <div className="mb-0">
                                    <small className="text-muted">Max Hierarchy Depth</small>
                                    <div>
                                        <strong>{config.max_hierarchy_depth || 0}</strong> levels
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Account Settings Card */}
                    <Col md={6} className="mb-4">
                        <Card className="h-100">
                            <CardHeader className="bg-light-subtle">
                                <h6 className="mb-0 fw-semibold">
                                    <IconifyIcon icon="solar:bill-list-broken" className="me-2 text-warning" />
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
                                <div className="mb-0">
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
                            <CardHeader className="bg-light-subtle">
                                <h6 className="mb-0 fw-semibold">
                                    <IconifyIcon icon="solar:calendar-broken" className="me-2 text-success" />
                                    Fiscal Year Settings
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <div className="mb-0">
                                    <small className="text-muted">Fiscal Year Start</small>
                                    <div className="mt-1">
                                        <strong>
                                            {config.fiscal_year_start_month || 'N/A'}/{config.fiscal_year_start_day || 'N/A'}
                                        </strong>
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
                            <CardHeader className="bg-light-subtle">
                                <h6 className="mb-0 fw-semibold">
                                    <IconifyIcon icon="solar:dollar-broken" className="me-2 text-secondary" />
                                    Currency Settings
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <small className="text-muted">Base Currency</small>
                                            <div>
                                                {config.currency_code ? (
                                                    <Badge bg="primary">{config.currency_code}</Badge>
                                                ) : (
                                                    <span className="text-muted">Not set</span>
                                                )}
                                            </div>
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

                    {/* System Information Card */}
                    <Col md={12} className="mb-4">
                        <Card>
                            <CardHeader className="bg-light-subtle">
                                <h6 className="mb-0 fw-semibold">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-dark" />
                                    System Information
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <Row>
                                    <Col md={4}>
                                        <div className="mb-2">
                                            <small className="text-muted d-block">Company</small>
                                            <span>{config.company_name || 'N/A'}</span>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-2">
                                            <small className="text-muted d-block">Created At</small>
                                            <span>{formatDate(config.created_at)}</span>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-2">
                                            <small className="text-muted d-block">Last Updated</small>
                                            <span>{formatDate(config.updated_at)}</span>
                                        </div>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Industry Template Info */}
                    {config.industry_template && (
                        <Col md={12}>
                            <Alert variant="info" className="mb-0">
                                <IconifyIcon icon="solar:folder-with-files-broken" className="me-2" />
                                <strong>Industry Template:</strong> {config.industry_template}
                            </Alert>
                        </Col>
                    )}
                </Row>
            </div>

            {/* Modal */}
            <AccountingConfigModal
                show={showModal}
                mode={modalMode}
                config={config}
                onHide={handleCloseModal}
                onSave={handleSave}
                submitting={submitting}
                companyId={companyId}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                show={showDeleteModal}
                onHide={handleCloseDeleteModal}
                onConfirm={handleConfirmDelete}
                title="Delete Accounting Configuration"
                message="Are you sure you want to delete this accounting configuration? This action will remove all accounting settings for this company."
                itemName={config.company_name}
                submitting={submitting}
                error={deleteError} // Add this
            />

            {/* History View Modal*/}
            <HistoryViewModal
                show={showHistoryModal}
                fetchData = {fetchHistory}
                onHide={() => setShowHistoryModal(false)}
                modelName="Accounting Configuration"
            />
        </>
    );
};

export default AccountingConfigTab;