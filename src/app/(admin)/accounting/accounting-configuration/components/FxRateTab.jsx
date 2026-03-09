import { useState, useEffect } from 'react';
import {
    Button, Table, Spinner, InputGroup, Form, Col, Row, Badge, Alert
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { fxRateApi, currencyApi } from '../utils/accountingConfigApi';
import FxRateModal from '../modals/FxRateModal';
import DeleteConfirmModal from '../../../../../components/modals/DeleteConfirmModal';
import HistoryViewModal from '../../../../../components/modals/HistoryViewModal';
import formatDate from '@/utils/formatDate';
import RecordHistoryModal from '../../../../../components/modals/RecordHistoryModal';

const FxRateTab = ({ uiPermissions, showAlert, companyId }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [fxRates, setFxRates] = useState([]);
    const [filteredFxRates, setFilteredFxRates] = useState([]);
    const [currencies, setCurrencies] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCurrency, setFilterCurrency] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [modalError, setModalError] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedFxRate, setSelectedFxRate] = useState(null);

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [fxRateToDelete, setFxRateToDelete] = useState(null);

    // History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);

    // Fetch currencies for dropdown
    const fetchCurrencies = async () => {
        if (!companyId) return;

        try {
            const data = await currencyApi.getAll(companyId);
            setCurrencies(data);
        } catch (error) {
            console.error('Failed to fetch currencies:', error);
        }
    };

    // Fetch FX rates
    const fetchFxRates = async () => {
        if (!companyId) return;

        try {
            setLoading(true);
            const data = await fxRateApi.getAll(companyId);
            setFxRates(data);
        } catch (error) {
            showAlert(`Failed to load FX rates: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async (historyId = null) => {
        return (historyId) ? 
            await fxRateApi.getHistory(historyId) :
            await fxRateApi.getHistory();
    }

    useEffect(() => {
        if (uiPermissions.canView && companyId) {
            fetchCurrencies();
            fetchFxRates();
        }
    }, [uiPermissions.canView, companyId]);

    // Filter FX rates
    useEffect(() => {
        let filtered = fxRates;

        // Filter by currency
        if (filterCurrency) {
            filtered = filtered.filter(rate =>
                rate.from_currency_code === filterCurrency ||
                rate.to_currency_code === filterCurrency
            );
        }

        // Filter by search
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(rate =>
                rate.from_currency_code?.toLowerCase().includes(searchLower) ||
                rate.to_currency_code?.toLowerCase().includes(searchLower) ||
                rate.company_name?.toLowerCase().includes(searchLower) ||
                rate.rate?.toString().includes(searchLower)
            );
        }

        setFilteredFxRates(filtered);
    }, [fxRates, searchTerm, filterCurrency]);

    // Modal Handlers
    const handleShowModal = (mode, fxRate = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create FX rates', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update FX rates', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedFxRate(fxRate);
        setModalError('');
        setShowModal(true);
    };

    const handleShowHistoryModal = () => {
        if(!uiPermissions.canAuditViewModal){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setShowHistoryModal(true);
    }

    const handleShowRecordHistoryModal = (fxRate = null) => {
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setSelectedFxRate(fxRate);
        setModalError('');
        setShowRecordHistoryModal(true);
    }

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedFxRate(null);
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
                await fxRateApi.create(dataWithCompany);
                showAlert('FX rate created successfully', 'success');
            } else if (modalMode === 'edit') {
                await fxRateApi.update(selectedFxRate.id, dataWithCompany);
                showAlert('FX rate updated successfully', 'success');
            }
            await fetchFxRates();
            handleCloseModal();
        } catch (error) {
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Modal Handlers
    const handleShowDeleteModal = (fxRate) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete FX rates', 'warning');
            return;
        }
        setFxRateToDelete(fxRate);
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setFxRateToDelete(null);
    };

    const handleConfirmDelete = async () => {
        try {
            setSubmitting(true);
            await fxRateApi.delete(fxRateToDelete.id);
            showAlert('FX rate deleted successfully', 'success');
            await fetchFxRates();
            handleCloseDeleteModal();
        } catch (error) {
            showAlert(`Failed to delete FX rate: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading FX rates...</p>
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
                                value={filterCurrency}
                                onChange={(e) => setFilterCurrency(e.target.value)}
                            >
                                <option value="">All Currencies</option>
                                {currencies.map(currency => (
                                    <option key={currency.id} value={currency.code}>
                                        {currency.code} - {currency.name}
                                    </option>
                                ))}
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
                                    placeholder="Search by currency codes or rate..."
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
                                disabled={submitting || currencies.length < 2}
                            >
                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                Add FX Rate
                            </Button>
                        )}
                        {uiPermissions.canAuditViewModal && (
                            <Button
                                variant="secondary"
                                onClick={handleShowHistoryModal}
                                disabled={submitting}
                            >
                                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                                History
                            </Button>
                        )}
                    </Col>
                </Row>
            </div>

            {/* Warning if not enough currencies */}
            {currencies.length < 2 && (
                <div className="p-3">
                    <Alert variant="warning">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                        You need at least 2 currencies to create FX rates. Please add currencies first.
                    </Alert>
                </div>
            )}

            {/* FX Rate Table */}
            {filteredFxRates.length === 0 ? (
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:card-transfer-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No FX Rates Found</h5>
                    <p className="text-muted">
                        {fxRates.length === 0
                            ? 'No foreign exchange rates have been configured yet.'
                            : 'No FX rates match your search criteria.'
                        }
                    </p>
                    {uiPermissions.canCreate && fxRates.length === 0 && currencies.length >= 2 && (
                        <Button variant="primary" onClick={() => handleShowModal('create')}>
                            <IconifyIcon icon="solar:plus-broken" className="me-1" />
                            Add First FX Rate
                        </Button>
                    )}
                </div>
            ) : (
                <div className="table-responsive">
                    <Table className="align-middle text-nowrap table-hover mb-0">
                        <thead className="bg-light-subtle">
                            <tr>
                                <th>#</th>
                                <th>From Currency</th>
                                <th>To Currency</th>
                                <th>Exchange Rate</th>
                                <th>Date</th>
                                <th style={{ width: '120px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredFxRates.map((rate, idx) => (
                                <tr key={rate.id}>
                                    <td>{idx + 1}</td>
                                    <td>
                                        <Badge bg="primary">{rate.from_currency_code}</Badge>
                                    </td>
                                    <td>
                                        <Badge bg="info">{rate.to_currency_code}</Badge>
                                    </td>
                                    <td className="fw-bold">{parseFloat(rate.rate).toFixed(6)}</td>
                                    <td>{formatDate(rate.date)}</td>
                                    <td>
                                        <div className="d-flex gap-1">
                                            <Button
                                                variant="soft-info"
                                                onClick={() => handleShowModal('view', rate)}
                                                title="View Details"
                                            >
                                                <IconifyIcon icon="solar:eye-broken" />
                                            </Button>
                                            {uiPermissions.canUpdate && (
                                                <Button
                                                    variant="soft-primary"
                                                    onClick={() => handleShowModal('edit', rate)}
                                                    disabled={submitting}
                                                    title="Edit FX Rate"
                                                >
                                                    <IconifyIcon icon="solar:pen-2-broken" />
                                                </Button>
                                            )}
                                            {uiPermissions.canDelete && (
                                                <Button
                                                    variant="soft-danger"
                                                    onClick={() => handleShowDeleteModal(rate)}
                                                    disabled={submitting}
                                                    title="Delete FX Rate"
                                                >
                                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                </Button>
                                            )}
                                            {uiPermissions.canAuditView && (
                                                <Button
                                                    variant='soft-secondary'
                                                    onClick={() => handleShowRecordHistoryModal(rate)}
                                                    disabled={false}
                                                    title="View Edit Hostory"
                                                >
                                                    <IconifyIcon icon="solar:history-broken" />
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

            {/* Footer */}
            <div className="p-3 border-top">
                <span className="text-muted">
                    Showing {filteredFxRates.length} of {fxRates.length} FX rates
                </span>
            </div>

            {/* FX Rate Modal */}
            <FxRateModal
                show={showModal}
                mode={modalMode}
                fxRate={selectedFxRate}
                currencies={currencies}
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
                title="Delete FX Rate"
                message="Are you sure you want to delete this FX rate?"
                itemName={fxRateToDelete ? `${fxRateToDelete.from_currency_code}/${fxRateToDelete.to_currency_code}` : ''}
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
                fetchData = {() => fetchHistory(selectedFxRate.id)}
                onHide={() => {
                    setShowRecordHistoryModal(false);
                    setSelectedFxRate(null);
                }}
                modelName="Fix Rate Configuration"
            />
        </>
    );
};

export default FxRateTab;