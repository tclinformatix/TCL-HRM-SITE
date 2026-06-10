import { useState, useEffect } from 'react';
import {
    Table, Spinner, InputGroup, Form, Col, Row, Badge
} from 'react-bootstrap';
import Button from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { fiscalYearApi } from '../utils/accountingConfigApi';
import FiscalYearModal from '../modals/FiscalYearModal';
import DeleteConfirmModal from '../../../../../components/modals/DeleteConfirmModal';
import HistoryViewModal from '../../../../../components/modals/HistoryViewModal';
import formatDate from '@/utils/formatDate';
import RecordHistoryModal from '../../../../../components/modals/RecordHistoryModal';

const FiscalYearTab = ({ uiPermissions, showAlert, companyId }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [fiscalYears, setFiscalYears] = useState([]);
    const [filteredFiscalYears, setFilteredFiscalYears] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState(''); // '', 'active', 'closed'
    const [submitting, setSubmitting] = useState(false);
    const [modalError, setModalError] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedFiscalYear, setSelectedFiscalYear] = useState(null);

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [fiscalYearToDelete, setFiscalYearToDelete] = useState(null);

    // History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    
    // Fetch fiscal years
    const fetchFiscalYears = async () => {
        if (!companyId) return;

        try {
            setLoading(true);
            const data = await fiscalYearApi.getAll(companyId);
            setFiscalYears(data);
        } catch (error) {
            showAlert(`Failed to load fiscal years: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async (id = null) => {
        return (id) ? 
            await fiscalYearApi.getHistory(id) :
            await fiscalYearApi.getHistory();
    }

    useEffect(() => {
        if (uiPermissions.canView && companyId) {
            fetchFiscalYears();
        }
    }, [uiPermissions.canView, companyId]);

    // Filter fiscal years
    useEffect(() => {
        let filtered = fiscalYears;

        // Filter by status
        if (filterStatus === 'active') {
            filtered = filtered.filter(fy => fy.is_active);
        } else if (filterStatus === 'closed') {
            filtered = filtered.filter(fy => fy.is_closed);
        }

        // Filter by search
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(fy =>
                fy.company_name?.toLowerCase().includes(searchLower) ||
                fy.start_date?.includes(searchTerm) ||
                fy.end_date?.includes(searchTerm)
            );
        }

        setFilteredFiscalYears(filtered);
    }, [fiscalYears, searchTerm, filterStatus]);

    // Modal Handlers
    const handleShowModal = (mode, fiscalYear = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create fiscal years', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update fiscal years', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedFiscalYear(fiscalYear);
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

    const handleShowRecordHistoryModal = (fiscalYear = null) => {
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setSelectedFiscalYear(fiscalYear);
        setModalError('');
        setShowRecordHistoryModal(true);
    }

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedFiscalYear(null);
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
                await fiscalYearApi.create(dataWithCompany);
                showAlert('Fiscal year created successfully', 'success');
            } else if (modalMode === 'edit') {
                await fiscalYearApi.update(selectedFiscalYear.id, dataWithCompany);
                showAlert('Fiscal year updated successfully', 'success');
            }
            await fetchFiscalYears();
            handleCloseModal();
        } catch (error) {
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Modal Handlers
    const handleShowDeleteModal = (fiscalYear) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete fiscal years', 'warning');
            return;
        }

        if (fiscalYear.is_active) {
            showAlert('Cannot delete an active fiscal year', 'warning');
            return;
        }

        setFiscalYearToDelete(fiscalYear);
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setFiscalYearToDelete(null);
        setModalError("");
    };

    const handleConfirmDelete = async () => {
        try {
            setSubmitting(true);
            setModalError('');
            await fiscalYearApi.delete(fiscalYearToDelete.id);
            showAlert('Fiscal year deleted successfully', 'success');
            await fetchFiscalYears();
            handleCloseDeleteModal();
        } catch (error) {
            setModalError(`${error.message}`);
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusBadge = (fiscalYear) => {
        if (fiscalYear.is_closed) {
            return <Badge bg="secondary">Closed</Badge>;
        }
        if (fiscalYear.is_active) {
            return <Badge bg="success">Active</Badge>;
        }
        return <Badge bg="info">Inactive</Badge>;
    };

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading fiscal years...</p>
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
                                    placeholder="Search by company or dates..."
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
                                Add Fiscal Year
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

            {/* Fiscal Year Table */}
            {filteredFiscalYears.length === 0 ? (
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No Fiscal Years Found</h5>
                    <p className="text-muted">
                        {fiscalYears.length === 0
                            ? 'No fiscal years have been configured yet.'
                            : 'No fiscal years match your search criteria.'
                        }
                    </p>
                    {uiPermissions.canCreate && fiscalYears.length === 0 && (
                        <Button
                            variant="primary"
                            onClick={() => handleShowModal('create')}
                            className="d-inline-flex align-items-center gap-1"
                            style={{ height: 38 }}
                        >
                            <IconifyIcon icon="solar:plus-broken" className="fs-16" />
                            Add First Fiscal Year
                        </Button>
                    )}
                </div>
            ) : (
                <div className="table-responsive">
                    <Table className="align-middle text-nowrap table-hover mb-0">
                        <thead className="bg-light-subtle">
                            <tr>
                                <th>#</th>
                                <th>Start Date</th>
                                <th>End Date</th>
                                <th>Duration</th>
                                <th>Status</th>
                                <th style={{ width: '120px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredFiscalYears.map((fy, idx) => {
                                const startDate = new Date(fy.start_date);
                                const endDate = new Date(fy.end_date);
                                const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

                                return (
                                    <tr key={fy.id}>
                                        <td>{idx + 1}</td>
                                        <td>{formatDate(fy.start_date)}</td>
                                        <td>{formatDate(fy.end_date)}</td>
                                        <td>
                                            <small className="text-muted">{durationDays} days</small>
                                        </td>
                                        <td>{getStatusBadge(fy)}</td>
                                        <td>
                                            <div className="d-flex gap-1">
                                                <Button
                                                    variant="soft-info"
                                                    onClick={() => handleShowModal('view', fy)}
                                                    title="View Details"
                                                >
                                                    <IconifyIcon icon="solar:eye-broken" />
                                                </Button>
                                                {uiPermissions.canUpdate && !fy.is_closed && (
                                                    <Button
                                                        variant="soft-primary"
                                                        onClick={() => handleShowModal('edit', fy)}
                                                        disabled={submitting}
                                                        title="Edit Fiscal Year"
                                                    >
                                                        <IconifyIcon icon="solar:pen-2-broken" />
                                                    </Button>
                                                )}
                                                {uiPermissions.canDelete && !fy.is_active && !fy.is_closed && (
                                                    <Button
                                                        variant="soft-danger"
                                                        onClick={() => handleShowDeleteModal(fy)}
                                                        disabled={submitting}
                                                        title="Delete Fiscal Year"
                                                    >
                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                    </Button>
                                                )}
                                                {uiPermissions.canAuditView && (
                                                    <Button
                                                        variant='soft-secondary'
                                                        onClick={()=>handleShowRecordHistoryModal(fy)}
                                                        disabled={false}
                                                        title="View Edit Hostory"
                                                    >
                                                        <IconifyIcon icon="solar:history-broken" />
                                                    </Button>
                                                )} 
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </Table>
                </div>
            )}

            {/* Footer */}
            <div className="p-3 border-top">
                <span className="text-muted">
                    Showing {filteredFiscalYears.length} of {fiscalYears.length} fiscal years
                </span>
            </div>

            {/* Fiscal Year Modal */}
            <FiscalYearModal
                show={showModal}
                mode={modalMode}
                fiscalYear={selectedFiscalYear}
                companyId={companyId}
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
                title="Delete Fiscal Year"
                message="Are you sure you want to delete this fiscal year?"
                itemName={fiscalYearToDelete ? `${formatDate(fiscalYearToDelete.start_date)} to ${formatDate(fiscalYearToDelete.end_date)}` : ''}
                submitting={submitting}
                error={modalError}
            />

            {/* History View Modal*/}
            <HistoryViewModal
                show={showHistoryModal}
                fetchData = {fetchHistory}
                onHide={() => setShowHistoryModal(false)}
            />

            <RecordHistoryModal
                show={showRecordHistoryModal}
                fetchData = {() => fetchHistory(selectedFiscalYear.id)}
                onHide={() => {
                    setShowRecordHistoryModal(false);
                    setSelectedFiscalYear(null);
                }}
                modelName="Fiscal Year Configuration"
            />
        </>
    );
};

export default FiscalYearTab;