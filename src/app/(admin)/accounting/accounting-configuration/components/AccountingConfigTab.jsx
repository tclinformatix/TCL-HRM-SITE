import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    Spinner, Col, Row, Card, CardHeader, CardBody, Alert
} from 'react-bootstrap';
import {
    ActionConfirmModal,
    AppBadge,
    AppButton as Button,
    HistoryViewModal,
    IconifyIcon,
    ModelHistoryButton,
    formatDate,
} from '@/core';
import { StepHeaderActions } from '../shared/ConfigPanel';
import { accountingConfigApi } from '../utils/accountingConfigApi';
import AccountingConfigModal from '../modals/AccountingConfigModal';

const DetailField = ({ label, children, col = { xs: 12, sm: 6 } }) => (
    <Col {...col}>
        <div className="text-muted fs-12 mb-1">{label}</div>
        <div className="fw-medium text-body fs-13">{children}</div>
    </Col>
);

const SectionCard = ({ icon, title, iconClass = 'text-primary', children }) => (
    <Card className="border shadow-none h-100 mb-0">
        <CardHeader className="py-2 px-3 border-bottom bg-transparent d-flex align-items-center gap-2">
            <IconifyIcon icon={icon} className={`fs-16 ${iconClass}`} />
            <h6 className="mb-0 fw-semibold fs-13 text-body">{title}</h6>
        </CardHeader>
        <CardBody className="p-3">{children}</CardBody>
    </Card>
);

const AccountingConfigTab = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    // State Management
    const [submitting, setSubmitting] = useState(false);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteError, setDeleteError] = useState(''); // Add this

    // History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);

    const {
        data: config = null,
        isLoading: loading,
        error: queryError,
        refetch: refetchConfig,
    } = useQuery({
        queryKey: ['accounting-config-main', companyId],
        queryFn: async () => {
            const data = await accountingConfigApi.getConfigs(companyId);
            return data && data.length > 0 ? data[0] : null;
        },
        enabled: Boolean(uiPermissions.canView && companyId),
    });

    useEffect(() => {
        if (queryError) {
            showAlert(`Failed to load accounting configuration: ${queryError.message}`, 'danger');
        }
    }, [queryError, showAlert]);

    const fetchHistory = async (historyId = null) => {
        return (historyId) ?
            await accountingConfigApi.getHistory(historyId) :
            await accountingConfigApi.getHistory();
    };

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
            await refetchConfig();
            onChanged?.();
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
            await refetchConfig();
            onChanged?.();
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
                            pill
                            onClick={() => handleShowModal('create')}
                            disabled={submitting}
                            icon="solar:plus-broken"
                        >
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
            <StepHeaderActions>
                <ModelHistoryButton
                    show={uiPermissions.canAuditViewModel}
                    onClick={handleShowHistoryModal}
                    disabled={submitting}
                    size="sm"
                    pill
                />
                {uiPermissions.canDelete && (
                    <Button
                        variant="soft-danger"
                        size="sm"
                        pill
                        icon="solar:trash-bin-minimalistic-broken"
                        onClick={handleDelete}
                        disabled={submitting}
                    >
                        Delete
                    </Button>
                )}
                {uiPermissions.canUpdate && (
                    <Button
                        variant="primary"
                        size="sm"
                        pill
                        icon="solar:pen-2-broken"
                        onClick={() => handleShowModal('edit')}
                        disabled={submitting}
                    >
                        Edit Configuration
                    </Button>
                )}
            </StepHeaderActions>

            <Row className="g-3">
                {/* Chart of Accounts & Coding */}
                <Col lg={6}>
                    <SectionCard
                        icon="solar:document-text-broken"
                        iconClass="text-primary"
                        title="Chart of Accounts & Coding"
                    >
                        <Row className="g-3">
                            <DetailField label="COA Type">
                                <AppBadge
                                    variant={config.coa_type === 'SINGLE' ? 'success' : 'info'}
                                    size="sm"
                                >
                                    {config.coa_type || 'Not set'}
                                </AppBadge>
                            </DetailField>
                            <DetailField label="Code Format">
                                <AppBadge variant="info" size="sm">
                                    {config.code_format || 'Not set'}
                                </AppBadge>
                            </DetailField>
                            <DetailField label="Spacing Strategy">
                                {config.get_spacicing_strategy_display || config.spacing_strategy || 'N/A'}
                            </DetailField>
                            <DetailField label="Max Hierarchy Depth">
                                <span className="fw-semibold">{config.max_hierarchy_depth || 0}</span>{' '}
                                <span className="text-muted">levels</span>
                            </DetailField>
                            {config.coa_type === 'MULTIPLE' && (
                                <>
                                    <DetailField label="Entity Type">
                                        {config.coa_entity_type_display || 'N/A'}
                                    </DetailField>
                                    <DetailField label="Sync Depth">
                                        {config.sync_depth} <span className="text-muted">levels</span>
                                    </DetailField>
                                </>
                            )}
                        </Row>
                    </SectionCard>
                </Col>

                {/* Policy, Fiscal & Currency */}
                <Col lg={6}>
                    <SectionCard
                        icon="solar:settings-broken"
                        iconClass="text-success"
                        title="Policy, Fiscal & Currency"
                    >
                        <Row className="g-3">
                            <DetailField label="Allow Transactions on Header">
                                <AppBadge
                                    variant={config.allow_transactions_on_header ? 'success' : 'secondary'}
                                    size="sm"
                                >
                                    {config.allow_transactions_on_header ? 'Yes' : 'No'}
                                </AppBadge>
                            </DetailField>
                            <DetailField label="Enforce Parent Type Match">
                                <AppBadge
                                    variant={config.enforce_parent_type_match ? 'success' : 'secondary'}
                                    size="sm"
                                >
                                    {config.enforce_parent_type_match ? 'Yes' : 'No'}
                                </AppBadge>
                            </DetailField>
                            <DetailField label="Fiscal Year Start">
                                <span className="fw-semibold font-monospace">
                                    {config.fiscal_year_start_month || 'N/A'}/{config.fiscal_year_start_day || 'N/A'}
                                </span>{' '}
                                <span className="text-muted fs-12">(Month/Day)</span>
                            </DetailField>
                            <DetailField label="Base Currency">
                                {config.currency_code ? (
                                    <AppBadge variant="primary" size="sm">
                                        {config.currency_code}
                                    </AppBadge>
                                ) : (
                                    <span className="text-muted">Not set</span>
                                )}
                            </DetailField>
                            <DetailField label="Multi-Currency Enabled">
                                <AppBadge
                                    variant={config.enable_multi_currency ? 'success' : 'secondary'}
                                    size="sm"
                                >
                                    {config.enable_multi_currency ? 'Yes' : 'No'}
                                </AppBadge>
                            </DetailField>
                        </Row>
                    </SectionCard>
                </Col>

                {/* System Information */}
                <Col xs={12}>
                    <SectionCard
                        icon="solar:info-circle-broken"
                        iconClass="text-muted"
                        title="System Information"
                    >
                        <Row className="g-3">
                            <DetailField label="Company" col={{ xs: 12, md: 4 }}>
                                {config.company_name || 'N/A'}
                            </DetailField>
                            <DetailField label="Created At" col={{ xs: 12, md: 4 }}>
                                <span className="font-monospace">{formatDate(config.created_at)}</span>
                            </DetailField>
                            <DetailField label="Last Updated" col={{ xs: 12, md: 4 }}>
                                <span className="font-monospace">{formatDate(config.updated_at)}</span>
                            </DetailField>
                        </Row>
                    </SectionCard>
                </Col>

                {/* Industry Template Info */}
                {config.industry_template && (
                    <Col xs={12}>
                        <Alert variant="info" className="mb-0 py-2 px-3 fs-13">
                            <IconifyIcon icon="solar:folder-with-files-broken" className="me-2" />
                            <strong>Industry Template:</strong> {config.industry_template}
                        </Alert>
                    </Col>
                )}
            </Row>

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
            <ActionConfirmModal
                show={showDeleteModal}
                onHide={handleCloseDeleteModal}
                onConfirm={handleConfirmDelete}
                actionName="Delete"
                actionTimeName="Deleting..."
                variant="danger"
                icon="solar:trash-bin-minimalistic-broken"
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