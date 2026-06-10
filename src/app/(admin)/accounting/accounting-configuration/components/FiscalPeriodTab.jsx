import { useState, useEffect } from 'react';
import {
    Spinner, InputGroup, Form, Col, Row
} from 'react-bootstrap';
import Button from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/TableView';
import { accountingUtilityApi, fiscalPeriodApi } from '../utils/accountingConfigApi';
import FiscalPeriodModal from '../modals/FiscalPeriodModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import { useFiscalPeriodTableConfig } from '../hooks/useFiscalPeriodTableConfig';

const FiscalPeriodTab = ({ uiPermissions, showAlert, companyId }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [fiscalPeriods, setFiscalPeriods] = useState([]);
    const [filteredFiscalPeriods, setFilteredFiscalPeriods] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState(''); // '', 'active', 'closed'
    const [submitting, setSubmitting] = useState(false);
    const [utilityData, setUtilityData] = useState(null);
    const [modalError, setModalError] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedFiscalPeriod, setSelectedFiscalPeriod] = useState(null);

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [fiscalPeriodToDelete, setFiscalPeriodToDelete] = useState(null);

    // History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    
    // Fetch utility data
    const fetchUtilityData = async (companyId) => {
        try {
            const data = await accountingUtilityApi.getUtils(companyId);
            setUtilityData(data);
        } catch (error) {
            console.error('Failed to fetch utility data:', error);
        }
    };

    // Fetch fiscal periods
    const fetchFiscalPeriods = async () => {
        if (!companyId) return;

        try {
            setLoading(true);
            const data = await fiscalPeriodApi.getAll(companyId);
            setFiscalPeriods(data);
        } catch (error) {
            showAlert(`Failed to load fiscal periods: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async (fpid = null) => {
        return (fpid) ? 
            await fiscalPeriodApi.getHistory(fpid) :
            await fiscalPeriodApi.getHistory();
    }

    useEffect(() => {
        if (uiPermissions.canView && companyId) {
            fetchFiscalPeriods();
            fetchUtilityData(companyId);
        }
    }, [uiPermissions.canView, companyId]);

    // Filter fiscal periods
    useEffect(() => {
        let filtered = fiscalPeriods;

        // Filter by status
        if (filterStatus === 'active') {
            filtered = filtered.filter(fp => fp.status === 'OPEN' || fp.is_active);
        } else if (filterStatus === 'closed') {
            filtered = filtered.filter(fp => fp.status === 'CLOSED' || fp.is_closed);
        }

        // Filter by search
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(fp =>
                (fp.name || fp.period_name)?.toLowerCase().includes(searchLower) ||
                fp.fiscal_year_name?.toLowerCase().includes(searchLower) ||
                fp.start_date?.includes(searchTerm) ||
                fp.end_date?.includes(searchTerm)
            );
        }

        setFilteredFiscalPeriods(filtered);
    }, [fiscalPeriods, searchTerm, filterStatus]);

    // Modal Handlers
    const handleShowModal = (mode, fiscalPeriod = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create fiscal periods', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update fiscal periods', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedFiscalPeriod(fiscalPeriod);
        setModalError('');
        setShowModal(true);
    };

    const handleShowHistoryModal = ()=>{
        if(!uiPermissions.canAuditViewModel){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setShowHistoryModal(true);
    }

    const handleShowRecordHistoryModal = (fisPeriod = null) => {
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setSelectedFiscalPeriod(fisPeriod);
        setModalError('');
        setShowRecordHistoryModal(true);
    }

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedFiscalPeriod(null);
        setModalMode('create');
        setModalError('');
    };

    const handleSave = async (formData) => {
        try {
            setSubmitting(true);
            setModalError('');

            // Add company_id to formData
            const dataWithCompany = {
                ...formData,
                company: companyId
            };

            if (modalMode === 'create') {
                await fiscalPeriodApi.create(dataWithCompany);
                showAlert('Fiscal period created successfully', 'success');
            } else if (modalMode === 'edit') {
                await fiscalPeriodApi.update(selectedFiscalPeriod.id, dataWithCompany);
                showAlert('Fiscal period updated successfully', 'success');
            }
            await fetchFiscalPeriods();
            handleCloseModal();
        } catch (error) {
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Modal Handlers
    const handleShowDeleteModal = (fiscalPeriod) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete fiscal periods', 'warning');
            return;
        }

        // Check if period is active using status field or is_active field
        const isActive = fiscalPeriod.status === 'OPEN' || fiscalPeriod.is_active;
        if (isActive) {
            showAlert('Cannot delete an open/active fiscal period', 'warning');
            return;
        }

        setFiscalPeriodToDelete(fiscalPeriod);
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setFiscalPeriodToDelete(null);
    };

    const handleConfirmDelete = async () => {
        try {
            setSubmitting(true);
            await fiscalPeriodApi.delete(fiscalPeriodToDelete.id);
            showAlert('Fiscal period deleted successfully', 'success');
            await fetchFiscalPeriods();
            handleCloseDeleteModal();
        } catch (error) {
            showAlert(`Failed to delete fiscal period: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const { columns, actions } = useFiscalPeriodTableConfig({
        uiPermissions,
        submitting,
        utilityData,
        handleShowModal,
        handleShowDeleteModal,
        handleShowRecordHistoryModal
    });

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading fiscal periods...</p>
            </div>
        );
    }

    return (
        <>
            {/* Filters and Actions */}
            <div className="p-3 border-bottom">
                <Row className="g-3 align-items-center">
                    <Col md={3}>
                        <Form.Group>
                            <Form.Select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                            >
                                <option value="">All Status</option>
                                <option value="active">Active</option>
                                <option value="closed">Closed</option>
                            </Form.Select>
                        </Form.Group>
                    </Col>
                    <Col md={5}>
                        <Form.Group>
                            <InputGroup>
                                <InputGroup.Text>
                                    <IconifyIcon icon="solar:magnifer-broken" />
                                </InputGroup.Text>
                                <Form.Control
                                    type="text"
                                    placeholder="Search by period name, fiscal year, or dates..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </InputGroup>
                        </Form.Group>
                    </Col>
                    <Col md={4} className="d-flex justify-content-end gap-2">
                        {uiPermissions.canCreate && (
                            <Button
                                variant="primary"
                                onClick={() => handleShowModal('create')}
                                disabled={submitting}
                                className="d-inline-flex align-items-center gap-1"
                                style={{ height: 38 }}
                            >
                                <IconifyIcon icon="solar:plus-broken" className="fs-16" />
                                Add Fiscal Period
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
                    </Col>
                </Row>
            </div>

            {/* Fiscal Period Table */}
            <TableView
                data={filteredFiscalPeriods}
                columns={columns}
                actions={actions}
                loading={loading}
                bordered
                onRowClick={(record) => handleShowModal('view', record)}
                emptyText={
                    searchTerm || filterStatus
                        ? 'No fiscal periods match your search criteria.'
                        : 'No fiscal periods have been configured yet.'
                }
                emptyAction={
                    uiPermissions.canCreate && fiscalPeriods.length === 0
                        ? {
                            label: 'Add First Fiscal Period',
                            icon: 'solar:plus-broken',
                            variant: 'primary',
                            onClick: () => handleShowModal('create')
                        }
                        : null
                }
            />

            {/* Footer */}
            {!loading && filteredFiscalPeriods.length > 0 && (
                <div className="p-3 border-top">
                    <span className="text-muted">
                        Showing {filteredFiscalPeriods.length} of {fiscalPeriods.length} fiscal periods
                    </span>
                </div>
            )}

            {/* Fiscal Period Modal */}
            <FiscalPeriodModal
                show={showModal}
                mode={modalMode}
                fiscalPeriod={selectedFiscalPeriod}
                fiscalYears={utilityData?.fiscal_years || []}
                onHide={handleCloseModal}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                show={showDeleteModal}
                onHide={handleCloseDeleteModal}
                onConfirm={handleConfirmDelete}
                title="Delete Fiscal Period"
                message="Are you sure you want to delete this fiscal period?"
                itemName={fiscalPeriodToDelete ? (fiscalPeriodToDelete.name || fiscalPeriodToDelete.period_name) : ''}
                submitting={submitting}
            />

            {/* History View Modal*/}
            <HistoryViewModal
                show={showHistoryModal}
                fetchData = {fetchHistory}
                onHide={() => setShowHistoryModal(false)}
            />

            <RecordHistoryModal
                show={showRecordHistoryModal}
                fetchData = {() => fetchHistory(selectedFiscalPeriod.id)}
                onHide={() => {
                    setShowRecordHistoryModal(false);
                    setSelectedFiscalPeriod(null);
                }}
                modelName="Fiscal Period Configuration"
            />
        </>
    );
};

export default FiscalPeriodTab;