import { useState, useEffect, useMemo } from 'react';
import {
    Button, Table, Spinner, InputGroup, Form, Col, Row, Badge
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { currencyApi } from '../utils/accountingConfigApi';
import CurrencyModal from '../modals/CurrencyModal';
import formatDate from '@/utils/formatDate';

const CurrencyTab = ({ uiPermissions, showAlert }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [currencies, setCurrencies] = useState([]);
    const [filteredCurrencies, setFilteredCurrencies] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
    const [selectedCurrency, setSelectedCurrency] = useState(null);

    // Fetch currencies
    const fetchCurrencies = async () => {
        try {
            setLoading(true);
            const data = await currencyApi.getAll();
            setCurrencies(data);
        } catch (error) {
            showAlert(`Failed to load currencies: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (uiPermissions.canView) {
            fetchCurrencies();
        }
    }, [uiPermissions.canView]);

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
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedCurrency(null);
        setModalMode('create');
    };

    const handleSave = async (formData) => {
        try {
            setSubmitting(true);
            if (modalMode === 'create') {
                await currencyApi.create(formData);
                showAlert('Currency created successfully', 'success');
            } else if (modalMode === 'edit') {
                await currencyApi.update(selectedCurrency.id, formData);
                showAlert('Currency updated successfully', 'success');
            }
            await fetchCurrencies();
            handleCloseModal();
        } catch (error) {
            showAlert(`Failed to save currency: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (currency) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete currencies', 'warning');
            return;
        }

        if (!window.confirm(`Are you sure you want to delete currency "${currency.code} - ${currency.name}"?`)) {
            return;
        }

        try {
            setSubmitting(true);
            await currencyApi.delete(currency.id);
            showAlert('Currency deleted successfully', 'success');
            await fetchCurrencies();
        } catch (error) {
            showAlert(`Failed to delete currency: ${error.message}`, 'danger');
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
                    <Col md={4} className="text-end">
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
                                <th>Company</th>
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
                                        <small className="text-muted">{currency.company_name || 'N/A'}</small>
                                    </td>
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
                                                    onClick={() => handleDelete(currency)}
                                                    disabled={submitting}
                                                    title="Delete Currency"
                                                >
                                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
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
            />
        </>
    );
};

export default CurrencyTab;