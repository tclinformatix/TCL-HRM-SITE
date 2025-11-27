import { useState, useEffect } from 'react';
import {
    Button, Table, Spinner, InputGroup, Form, Col, Row, Badge
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { fiscalPeriodApi, fiscalYearApi } from '../utils/accountingConfigApi';
import FiscalPeriodModal from '../modals/FiscalPeriodModal';
import formatDate from '@/utils/formatDate';

const FiscalPeriodTab = ({ uiPermissions, showAlert }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [fiscalPeriods, setFiscalPeriods] = useState([]);
    const [filteredFiscalPeriods, setFilteredFiscalPeriods] = useState([]);
    const [fiscalYears, setFiscalYears] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterFiscalYear, setFilterFiscalYear] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [utilityData, setUtilityData] = useState(null);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedFiscalPeriod, setSelectedFiscalPeriod] = useState(null);

    // Fetch utility data
    const fetchUtilityData = async () => {
        try {
            const data = await fiscalPeriodApi.getUtils();
            setUtilityData(data);
        } catch (error) {
            console.error('Failed to fetch utility data:', error);
        }
    };

    // Fetch fiscal years for filter
    const fetchFiscalYears = async () => {
        try {
            const data = await fiscalYearApi.getAll();
            setFiscalYears(data);
        } catch (error) {
            console.error('Failed to fetch fiscal years:', error);
        }
    };

    // Fetch fiscal periods
    const fetchFiscalPeriods = async () => {
        try {
            setLoading(true);
            const data = await fiscalPeriodApi.getAll();
            setFiscalPeriods(data);
        } catch (error) {
            showAlert(`Failed to load fiscal periods: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (uiPermissions.canView) {
            fetchUtilityData();
            fetchFiscalYears();
            fetchFiscalPeriods();
        }
    }, [uiPermissions.canView]);

    // Filter fiscal periods
    useEffect(() => {
        let filtered = fiscalPeriods;

        // Filter by fiscal year
        if (filterFiscalYear) {
            filtered = filtered.filter(fp => fp.fiscal_year === filterFiscalYear);
        }

        // Filter by status
        if (filterStatus) {
            filtered = filtered.filter(fp => fp.status === filterStatus);
        }

        // Filter by search
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(fp =>
                fp.name?.toLowerCase().includes(searchLower) ||
                fp.fiscal_year_name?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredFiscalPeriods(filtered);
    }, [fiscalPeriods, searchTerm, filterFiscalYear, filterStatus]);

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
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedFiscalPeriod(null);
        setModalMode('create');
    };

    const handleSave = async (formData) => {
        try {
            setSubmitting(true);
            if (modalMode === 'create') {
                await fiscalPeriodApi.create(formData);
                showAlert('Fiscal period created successfully', 'success');
            } else if (modalMode === 'edit') {
                await fiscalPeriodApi.update(selectedFiscalPeriod.id, formData);
                showAlert('Fiscal period updated successfully', 'success');
            }
            await fetchFiscalPeriods();
            handleCloseModal();
        } catch (error) {
            showAlert(`Failed to save fiscal period: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (fiscalPeriod) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete fiscal periods', 'warning');
            return;
        }

        if (fiscalPeriod.status === 'CLOSED' || fiscalPeriod.status === 'LOCKED') {
            showAlert(`Cannot delete a ${fiscalPeriod.status.toLowerCase()} fiscal period`, 'warning');
            return;
        }

        if (!window.confirm(`Are you sure you want to delete fiscal period "${fiscalPeriod.name}"?`)) {
            return;
        }

        try {
            setSubmitting(true);
            await fiscalPeriodApi.delete(fiscalPeriod.id);
            showAlert('Fiscal period deleted successfully', 'success');
            await fetchFiscalPeriods();
        } catch (error) {
            showAlert(`Failed to delete fiscal period: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            'OPEN': 'success',
            'CLOSED': 'secondary',
            'LOCKED': 'danger'
        };
        return <Badge bg={statusMap[status] || 'secondary'}>{status}</Badge>;
    };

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
                                value={filterFiscalYear}
                                onChange={(e) => setFilterFiscalYear(e.target.value)}
                            >
                                <option value="">All Fiscal Years</option>
                                {fiscalYears.map(fy => (
                                    <option key={fy.id} value={fy.id}>
                                        {formatDate(fy.start_date)} - {formatDate(fy.end_date)}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    </Col>
                    <Col md={2}>
                        <Form.Group>
                            <Form.Select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                            >
                                <option value="">All Status</option>
                                <option value="OPEN">Open</option>
                                <option value="CLOSED">Closed</option>
                                <option value="LOCKED">Locked</option>
                            </Form.Select>
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group>
                            <InputGroup>
                                <InputGroup.Text>
                                    <IconifyIcon icon="solar:magnifer-broken" />
                                </InputGroup.Text>
                                <Form.Control
                                    type="text"
                                    placeholder="Search by name..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </InputGroup>
                        </Form.Group>
                    </Col>
                    <Col md={3} className="text-end">
                        {uiPermissions.canCreate && (
                            <Button
                                variant="primary"
                                onClick={() => handleShowModal('create')}
                                disabled={submitting || fiscalYears.length === 0}
                            >
                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                Add Period
                            </Button>
                        )}
                    </Col>
                </Row>
            </div>

            {/* Fiscal Period Table */}
            {filteredFiscalPeriods.length === 0 ? (
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:calendar-date-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No Fiscal Periods Found</h5>
                    <p className="text-muted">
                        {fiscalPeriods.length === 0
                            ? 'No fiscal periods have been configured yet.'
                            : 'No fiscal periods match your search criteria.'
                        }
                    </p>
                    {uiPermissions.canCreate && fiscalPeriods.length === 0 && fiscalYears.length > 0 && (
                        <Button variant="primary" onClick={() => handleShowModal('create')}>
                            <IconifyIcon icon="solar:plus-broken" className="me-1" />
                            Add First Fiscal Period
                        </Button>
                    )}
                </div>
            ) : (
                <div className="table-responsive">
                    <Table className="align-middle text-nowrap table-hover mb-0">
                        <thead className="bg-light-subtle">
                            <tr>
                                <th>#</th>
                                <th>Period Name</th>
                                <th>Fiscal Year</th>
                                <th>Start Date</th>
                                <th>End Date</th>
                                <th>Duration</th>
                                <th>Status</th>
                                <th style={{ width: '120px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredFiscalPeriods.map((period, idx) => {
                                const startDate = new Date(period.start_date);
                                const endDate = new Date(period.end_date);
                                const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
                                
                                return (
                                    <tr key={period.id}>
                                        <td>{idx + 1}</td>
                                        <td>
                                            <strong>{period.name}</strong>
                                        </td>
                                        <td>
                                            <small className="text-muted">
                                                {period.fiscal_year_name || 'N/A'}
                                            </small>
                                        </td>
                                        <td>{formatDate(period.start_date)}</td>
                                        <td>{formatDate(period.end_date)}</td>
                                        <td>
                                            <small className="text-muted">{durationDays} days</small>
                                        </td>
                                        <td>{getStatusBadge(period.status)}</td>
                                        <td>
                                            <div className="d-flex gap-1">
                                                <Button
                                                    variant="soft-info"
                                                    onClick={() => handleShowModal('view', period)}
                                                    title="View Details"
                                                >
                                                    <IconifyIcon icon="solar:eye-broken" />
                                                </Button>
                                                {uiPermissions.canUpdate && period.status !== 'LOCKED' && (
                                                    <Button
                                                        variant="soft-primary"
                                                        onClick={() => handleShowModal('edit', period)}
                                                        disabled={submitting}
                                                        title="Edit Period"
                                                    >
                                                        <IconifyIcon icon="solar:pen-2-broken" />
                                                    </Button>
                                                )}
                                                {uiPermissions.canDelete && period.status === 'OPEN' && (
                                                    <Button
                                                        variant="soft-danger"
                                                        onClick={() => handleDelete(period)}
                                                        disabled={submitting}
                                                        title="Delete Period"
                                                    >
                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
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
                    Showing {filteredFiscalPeriods.length} of {fiscalPeriods.length} fiscal periods
                </span>
            </div>

            {/* Fiscal Period Modal */}
            <FiscalPeriodModal
                show={showModal}
                mode={modalMode}
                fiscalPeriod={selectedFiscalPeriod}
                fiscalYears={fiscalYears}
                utilityData={utilityData}
                onHide={handleCloseModal}
                onSave={handleSave}
                submitting={submitting}
            />
        </>
    );
};

export default FiscalPeriodTab;