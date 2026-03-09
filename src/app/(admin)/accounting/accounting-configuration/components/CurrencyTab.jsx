import { useState, useEffect } from 'react';
import {
    Button, Table, Spinner, InputGroup, Form, Col, Row, Badge
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { currencyApi } from '../utils/accountingConfigApi';
import CurrencyModal from '../modals/CurrencyModal';
import DeleteConfirmModal from '../../../../../components/modals/DeleteConfirmModal';
import HistoryViewModal from '../../../../../components/modals/HistoryViewModal';
import RecordHistoryModal from '../../../../../components/modals/RecordHistoryModal';

const CurrencyTab = ({ uiPermissions, showAlert, companyId }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [currencies, setCurrencies] = useState([]);
    const [filteredCurrencies, setFilteredCurrencies] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [modalError, setModalError] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
    const [selectedCurrency, setSelectedCurrency] = useState(null);

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [currencyToDelete, setCurrencyToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState(''); // Add this line

    // History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);

    // Fetch currencies
    const fetchCurrencies = async () => {
        if (!companyId) return;

        try {
            setLoading(true);
            const data = await currencyApi.getAll(companyId);
            setCurrencies(data);
        } catch (error) {
            showAlert(`Failed to load currencies: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async (currId = null) => {
        return (currId) ? 
            await currencyApi.getHistory(currId) :
            await currencyApi.getHistory();
    }

    useEffect(() => {
        if (uiPermissions.canView && companyId) {
            fetchCurrencies();
        }
    }, [uiPermissions.canView, companyId]);

    // Filter currencies based on search
    useEffect(() => {
        let filtered = currencies;

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(currency =>
                currency.code?.toLowerCase().includes(searchLower) ||
                currency.name?.toLowerCase().includes(searchLower) ||
                currency.symbol?.toLowerCase().includes(searchLower) ||
                currency.company_name?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredCurrencies(filtered);
    }, [currencies, searchTerm]);

    // Modal Handlers
    const handleShowModal = (mode, currency = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create currencies', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update currencies', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedCurrency(currency);
        setModalError('');
        setShowModal(true);
    };

    const handleShowRecordHistoryModal = (currency = null) => {
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setSelectedCurrency(currency);
        setModalError('');
        setShowRecordHistoryModal(true);
    }

    const handleShowHistoryModal = ()=>{
        if(!uiPermissions.canAuditViewModel){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setShowHistoryModal(true);
    }

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedCurrency(null);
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
                await currencyApi.create(dataWithCompany);
                showAlert('Currency created successfully', 'success');
            } else if (modalMode === 'edit') {
                await currencyApi.update(selectedCurrency.id, dataWithCompany);
                showAlert('Currency updated successfully', 'success');
            }
            await fetchCurrencies();
            handleCloseModal();
        } catch (error) {
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Modal Handlers
    const handleShowDeleteModal = (currency) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete currencies', 'warning');
            return;
        }
        setCurrencyToDelete(currency);
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setCurrencyToDelete(null);
        setDeleteError('');
    };

    const handleConfirmDelete = async () => {
        try {
            setSubmitting(true);
            setDeleteError('');
            await currencyApi.delete(currencyToDelete.id);
            showAlert('Currency deleted successfully', 'success');
            await fetchCurrencies();
            handleCloseDeleteModal();
        } catch (error) {
            setDeleteError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading currencies...</p>
            </div>
        );
    }

    return (
        <>
            {/* Filters and Actions */}
            <div className="p-3 border-bottom">
                <Row className="g-3 align-items-center">
                    <Col md={8}>
                        <Form.Group>
                            <InputGroup>
                                <InputGroup.Text>
                                    <IconifyIcon icon="solar:magnifer-broken" />
                                </InputGroup.Text>
                                <Form.Control
                                    type="text"
                                    placeholder="Search by code, name, symbol, or company..."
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
                            >
                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                Add Currency
                            </Button>
                        )}
                        {uiPermissions.canAuditViewModel && (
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

            {/* Currency Table */}
            {filteredCurrencies.length === 0 ? (
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:dollar-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No Currencies Found</h5>
                    <p className="text-muted">
                        {currencies.length === 0
                            ? 'No currencies have been configured yet.'
                            : 'No currencies match your search criteria.'
                        }
                    </p>
                    {uiPermissions.canCreate && currencies.length === 0 && (
                        <Button variant="primary" onClick={() => handleShowModal('create')}>
                            <IconifyIcon icon="solar:plus-broken" className="me-1" />
                            Add First Currency
                        </Button>
                    )}
                </div>
            ) : (
                <div className="table-responsive">
                    <Table className="align-middle text-nowrap table-hover mb-0">
                        <thead className="bg-light-subtle">
                            <tr>
                                <th>#</th>
                                <th>Code</th>
                                <th>Name</th>
                                <th>Symbol</th>
                                <th>Precision</th>
                                <th style={{ width: '120px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredCurrencies.map((currency, idx) => (
                                <tr key={currency.id}>
                                    <td>{idx + 1}</td>
                                    <td>
                                        <Badge bg="primary">{currency.code}</Badge>
                                    </td>
                                    <td>{currency.name}</td>
                                    <td>
                                        <span className="fw-bold">{currency.symbol}</span>
                                    </td>
                                    <td>{currency.precision} decimals</td>
                                    <td>
                                        <div className="d-flex gap-1">
                                            <Button
                                                variant="soft-info"
                                                onClick={() => handleShowModal('view', currency)}
                                                title="View Details"
                                            >
                                                <IconifyIcon icon="solar:eye-broken" />
                                            </Button>
                                            {uiPermissions.canUpdate && (
                                                <Button
                                                    variant="soft-primary"
                                                    onClick={() => handleShowModal('edit', currency)}
                                                    disabled={submitting}
                                                    title="Edit Currency"
                                                >
                                                    <IconifyIcon icon="solar:pen-2-broken" />
                                                </Button>
                                            )}
                                            {uiPermissions.canDelete && (
                                                <Button
                                                    variant="soft-danger"
                                                    onClick={() => handleShowDeleteModal(currency)}
                                                    disabled={submitting}
                                                    title="Delete Currency"
                                                >
                                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                </Button>
                                            )}
                                            {uiPermissions.canAuditView && (
                                                <Button
                                                    variant='soft-secondary'
                                                    onClick={()=>handleShowRecordHistoryModal(currency)}
                                                    disabled={submitting}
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
                    Showing {filteredCurrencies.length} of {currencies.length} currencies
                </span>
            </div>

            {/* Currency Modal */}
            <CurrencyModal
                show={showModal}
                mode={modalMode}
                currency={selectedCurrency}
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
                title="Delete Currency"
                message="Are you sure you want to delete this currency?"
                itemName={currencyToDelete ? `${currencyToDelete.code} - ${currencyToDelete.name}` : ''}
                submitting={submitting}
                error={deleteError} // Add this line
            />

            {/* History View Modal*/}
            <HistoryViewModal
                show={showHistoryModal}
                fetchData = {fetchHistory}
                onHide={() => setShowHistoryModal(false)}
                
            />

            <RecordHistoryModal
                show={showRecordHistoryModal}
                fetchData = {() => fetchHistory(selectedCurrency.id)}
                onHide={() => {
                    setShowRecordHistoryModal(false);
                    setSelectedCurrency(null);
                }}
                modelName="Currency Configuration"
            />
        </>
    );
};

export default CurrencyTab;