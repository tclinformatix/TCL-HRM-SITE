import { useState, useEffect, useMemo } from 'react';
import {
    Button, Table, Spinner, InputGroup, Form, Col, Row, Badge, Alert
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { currencyApi } from '../utils/accountingConfigApi';
import CurrencyModal from '../modals/CurrencyModal';
import DeleteConfirmModal from '../modals/DeleteConfirmModal';
import HistoryViewModal from '../modals/HistoryViewModal';
import RecordHistoryModal from '../modals/RecordHistoryModal';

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

    const fetchHistory = async (historyId = null) => {
        return (historyId) ? 
            await currencyApi.getHistory(historyId) :
            await currencyApi.getHistory();
        
        // const data = {
        //     "model_name": "Currency",
        //     "model_type": "currency",
        //     "total_changes": 14,
        //     "total_instances_affected": 5,
        //     "history": {
        //         "2025": {
        //             "October": {
        //                 "21": [
        //                     {
        //                         "id": "832b32c9-c6fb-4756-a79d-048618f4b1be",
        //                         "object_id": "5",
        //                         "object_display": "Company: GGEZ Company TAKA (GBS)",
        //                         "time": "10:06:55",
        //                         "timestamp": "2025-10-21T10:06:55.708860+00:00",
        //                         "action": "CREATE",
        //                         "action_display": "Create",
        //                         "performed_by": "TCL10095 (TCL10095)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [],
        //                         "changes_count": 0,
        //                         "operation": null,
        //                         "summary": "Created Company: GGEZ Company TAKA (GBS)"
        //                     }
        //                 ],
        //                 "22": [
        //                     {
        //                         "id": "dee34fef-8269-4f25-adb7-d6e0d8214cc4",
        //                         "object_id": "4",
        //                         "object_display": "Curreny - ID: 4 - Code: GBGHEHKEHD - Currency Name: TAKA for GGEZ Company",
        //                         "time": "06:01:43",
        //                         "timestamp": "2025-10-22T06:01:43.653113+00:00",
        //                         "action": "UPDATE",
        //                         "action_display": "Update",
        //                         "performed_by": "TCL10095 (TCL10095)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [
        //                             {
        //                                 "field": "code",
        //                                 "field_name": "Code",
        //                                 "old_value": "GBGHEHEHE",
        //                                 "new_value": "GBGHEHKEHD",
        //                                 "display": "Changed Code from GBGHEHEHE to GBGHEHKEHD"
        //                             },
        //                             {
        //                                 "field": "precision",
        //                                 "field_name": "Precision",
        //                                 "old_value": "5",
        //                                 "new_value": "1",
        //                                 "display": "Changed Precision from 5 to 1"
        //                             }
        //                         ],
        //                         "changes_count": 2,
        //                         "operation": null,
        //                         "summary": "Updated 2 fields for Curreny - ID: 4 - Code: GBGHEHKEHD - Currency Name: TAKA for GGEZ Company"
        //                     },
        //                     {
        //                         "id": "323a6031-ad0b-4a9b-950f-7d1d461d33bd",
        //                         "object_id": "4",
        //                         "object_display": "Curreny - ID: 4 - Code: GBGHEHEHE - Currency Name: TAKA for GGEZ Company",
        //                         "time": "05:59:17",
        //                         "timestamp": "2025-10-22T05:59:17.137607+00:00",
        //                         "action": "UPDATE",
        //                         "action_display": "Update",
        //                         "performed_by": "TCL10095 (TCL10095)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [
        //                             {
        //                                 "field": "code",
        //                                 "field_name": "Code",
        //                                 "old_value": "GBP",
        //                                 "new_value": "GBGHEHEHE",
        //                                 "display": "Changed Code from GBP to GBGHEHEHE"
        //                             },
        //                             {
        //                                 "field": "precision",
        //                                 "field_name": "Precision",
        //                                 "old_value": "3",
        //                                 "new_value": "5",
        //                                 "display": "Changed Precision from 3 to 5"
        //                             }
        //                         ],
        //                         "changes_count": 2,
        //                         "operation": null,
        //                         "summary": "Updated 2 fields for Curreny - ID: 4 - Code: GBGHEHEHE - Currency Name: TAKA for GGEZ Company"
        //                     },
        //                     {
        //                         "id": "cb84d1f4-e67d-478e-912e-6fd2df77be19",
        //                         "object_id": "5",
        //                         "object_display": "Curreny - ID:5 - Code:GBGHEHEHE - Currency Name:TAKA for GGEZ Company",
        //                         "time": "05:16:35",
        //                         "timestamp": "2025-10-22T05:16:35.264252+00:00",
        //                         "action": "DELETE",
        //                         "action_display": "Delete",
        //                         "performed_by": "TCL10095 (TCL10095)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [
        //                             {
        //                                 "field": "id",
        //                                 "field_name": "Id",
        //                                 "old_value": "N/A",
        //                                 "new_value": "5",
        //                                 "display": "Set Id to 5"
        //                             },
        //                             {
        //                                 "field": "code",
        //                                 "field_name": "Code",
        //                                 "old_value": "N/A",
        //                                 "new_value": "GBGHEHEHE",
        //                                 "display": "Set Code to GBGHEHEHE"
        //                             },
        //                             {
        //                                 "field": "name",
        //                                 "field_name": "Name",
        //                                 "old_value": "N/A",
        //                                 "new_value": "TAKA",
        //                                 "display": "Set Name to TAKA"
        //                             },
        //                             {
        //                                 "field": "symbol",
        //                                 "field_name": "Symbol",
        //                                 "old_value": "N/A",
        //                                 "new_value": "TK",
        //                                 "display": "Set Symbol to TK"
        //                             },
        //                             {
        //                                 "field": "company",
        //                                 "field_name": "Company",
        //                                 "old_value": "N/A",
        //                                 "new_value": "f398a5d1-3900-46dc-bbbb-46632a2cd481",
        //                                 "display": "Set Company to f398a5d1-3900-46dc-bbbb-46632a2cd481"
        //                             },
        //                             {
        //                                 "field": "precision",
        //                                 "field_name": "Precision",
        //                                 "old_value": "N/A",
        //                                 "new_value": "5",
        //                                 "display": "Set Precision to 5"
        //                             }
        //                         ],
        //                         "changes_count": 6,
        //                         "operation": null,
        //                         "summary": "Deleted Curreny - ID:5 - Code:GBGHEHEHE - Currency Name:TAKA for GGEZ Company"
        //                     },
        //                     {
        //                         "id": "86c9e3ce-d66e-4580-910b-1ceec7544133",
        //                         "object_id": "5",
        //                         "object_display": "Curreny - ID:5 - Code:GBGHEHEHE - Currency Name:TAKA for GGEZ Company",
        //                         "time": "05:14:31",
        //                         "timestamp": "2025-10-22T05:14:31.921561+00:00",
        //                         "action": "UPDATE",
        //                         "action_display": "Update",
        //                         "performed_by": "TCL10095 (TCL10095)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [
        //                             {
        //                                 "field": "code",
        //                                 "field_name": "Code",
        //                                 "old_value": "GBGHE",
        //                                 "new_value": "GBGHEHEHE",
        //                                 "display": "Changed Code from GBGHE to GBGHEHEHE"
        //                             }
        //                         ],
        //                         "changes_count": 1,
        //                         "operation": null,
        //                         "summary": "Updated Code for Curreny - ID:5 - Code:GBGHEHEHE - Currency Name:TAKA for GGEZ Company"
        //                     },
        //                     {
        //                         "id": "79bea07b-c05d-4f0b-bf1c-f9ff5cc50157",
        //                         "object_id": "5",
        //                         "object_display": "Curreny - ID:5 - Code:GBGHE - Currency Name:TAKA for GGEZ Company",
        //                         "time": "05:13:21",
        //                         "timestamp": "2025-10-22T05:13:21.639052+00:00",
        //                         "action": "UPDATE",
        //                         "action_display": "Update",
        //                         "performed_by": "TCL10095 (TCL10095)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [],
        //                         "changes_count": 0,
        //                         "operation": null,
        //                         "summary": "Updated Curreny - ID:5 - Code:GBGHE - Currency Name:TAKA for GGEZ Company"
        //                     },
        //                     {
        //                         "id": "ef0fd85d-b17b-4bb1-936a-96c68cb4ad74",
        //                         "object_id": "5",
        //                         "object_display": "Curreny - ID:5 - Code:GBGHELOOK - Currency Name:TAKA for GGEZ Company",
        //                         "time": "05:13:07",
        //                         "timestamp": "2025-10-22T05:13:07.301038+00:00",
        //                         "action": "UPDATE",
        //                         "action_display": "Update",
        //                         "performed_by": "TCL10095 (TCL10095)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [],
        //                         "changes_count": 0,
        //                         "operation": null,
        //                         "summary": "Updated Curreny - ID:5 - Code:GBGHELOOK - Currency Name:TAKA for GGEZ Company"
        //                     },
        //                     {
        //                         "id": "d611590f-b807-4594-a93b-af2866961a37",
        //                         "object_id": "5",
        //                         "object_display": "Curreny - ID:5 - Code:GBG - Currency Name:TAKA for GGEZ Company",
        //                         "time": "05:12:17",
        //                         "timestamp": "2025-10-22T05:12:17.044402+00:00",
        //                         "action": "UPDATE",
        //                         "action_display": "Update",
        //                         "performed_by": "TCL10095 (TCL10095)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [],
        //                         "changes_count": 0,
        //                         "operation": null,
        //                         "summary": "Updated Curreny - ID:5 - Code:GBG - Currency Name:TAKA for GGEZ Company"
        //                     },
        //                     {
        //                         "id": "77d88685-4c6e-46e9-bd92-6395c532a171",
        //                         "object_id": "5",
        //                         "object_display": "Curreny - ID:5 - Code:GBGSPSPS - Currency Name:TAKA for GGEZ Company",
        //                         "time": "05:11:16",
        //                         "timestamp": "2025-10-22T05:11:16.395053+00:00",
        //                         "action": "UPDATE",
        //                         "action_display": "Update",
        //                         "performed_by": "TCL10095 (TCL10095)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [],
        //                         "changes_count": 0,
        //                         "operation": null,
        //                         "summary": "Updated Curreny - ID:5 - Code:GBGSPSPS - Currency Name:TAKA for GGEZ Company"
        //                     },
        //                     {
        //                         "id": "f1584e6c-9ee2-48a7-bc3a-f5b44e3e189d",
        //                         "object_id": "5",
        //                         "object_display": "Company: GGEZ Company TAKA (GBG)",
        //                         "time": "04:50:15",
        //                         "timestamp": "2025-10-22T04:50:15.600773+00:00",
        //                         "action": "UPDATE",
        //                         "action_display": "Update",
        //                         "performed_by": "TCL10095 (TCL10095)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [],
        //                         "changes_count": 0,
        //                         "operation": null,
        //                         "summary": "Updated Company: GGEZ Company TAKA (GBG)"
        //                     }
        //                 ],
        //                 "25": [
        //                     {
        //                         "id": "0e97cce5-3f89-4b33-a5d4-d8282bff4582",
        //                         "object_id": "6",
        //                         "object_display": "Curreny - ID: 6 - Code: USD - Currency Name: Us Dollar for Tanvir Constructions Limited",
        //                         "time": "06:26:16",
        //                         "timestamp": "2025-10-25T06:26:16.644713+00:00",
        //                         "action": "CREATE",
        //                         "action_display": "Create",
        //                         "performed_by": "TCL10095 (TCL10095)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [],
        //                         "changes_count": 0,
        //                         "operation": null,
        //                         "summary": "Created Curreny - ID: 6 - Code: USD - Currency Name: Us Dollar for Tanvir Constructions Limited"
        //                     }
        //                 ]
        //             }
        //         },
        //         "2026": {
        //             "February": {
        //                 "15": [
        //                     {
        //                         "id": "71092a7a-4e97-42a3-9c3c-fb005305c5cd",
        //                         "object_id": "8",
        //                         "object_display": "Currency - ID: 8 - Code: SMTO - Currency Name: Samit Currency for Tanvir Constructions Limited",
        //                         "time": "06:08:17",
        //                         "timestamp": "2026-02-15T06:08:17.557409+00:00",
        //                         "action": "CREATE",
        //                         "action_display": "Create",
        //                         "performed_by": "TCL10114 (TCL10114)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [],
        //                         "changes_count": 0,
        //                         "operation": null,
        //                         "summary": "Created Currency - ID: 8 - Code: SMTO - Currency Name: Samit Currency for Tanvir Constructions Limited"
        //                     },
        //                     {
        //                         "id": "cbdf3842-e64a-421b-bf5d-d8ec5e7b799c",
        //                         "object_id": "7",
        //                         "object_display": "Currency - ID: 7 - Code: SMT - Currency Name: Sami Currency for Tanvir Constructions Limited",
        //                         "time": "06:01:02",
        //                         "timestamp": "2026-02-15T06:01:02.855504+00:00",
        //                         "action": "UPDATE",
        //                         "action_display": "Update",
        //                         "performed_by": "TCL10114 (TCL10114)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [
        //                             {
        //                                 "field": "symbol",
        //                                 "field_name": "Symbol",
        //                                 "old_value": "!",
        //                                 "new_value": "77",
        //                                 "display": "Changed Symbol from ! to 77"
        //                             }
        //                         ],
        //                         "changes_count": 1,
        //                         "operation": null,
        //                         "summary": "Updated Symbol for Currency - ID: 7 - Code: SMT - Currency Name: Sami Currency for Tanvir Constructions Limited"
        //                     },
        //                     {
        //                         "id": "090e2623-4aca-4708-9508-e1778869acaa",
        //                         "object_id": "7",
        //                         "object_display": "Currency - ID: 7 - Code: SMT - Currency Name: Sami Currency for Tanvir Constructions Limited",
        //                         "time": "06:00:08",
        //                         "timestamp": "2026-02-15T06:00:08.297773+00:00",
        //                         "action": "CREATE",
        //                         "action_display": "Create",
        //                         "performed_by": "TCL10114 (TCL10114)",
        //                         "user_type": "HRM User",
        //                         "ip_address": "127.0.0.1",
        //                         "changes_made": [],
        //                         "changes_count": 0,
        //                         "operation": null,
        //                         "summary": "Created Currency - ID: 7 - Code: SMT - Currency Name: Sami Currency for Tanvir Constructions Limited"
        //                     }
        //                 ]
        //             }
        //         }
        //     }
        // }
        // return data;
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

    const handleShowHistoryModal = ()=>{
        if(!uiPermissions.canAuditView){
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
                        {uiPermissions.canAuditView && (
                            <Button
                                variant="secondary"
                                onClick={handleShowHistoryModal}
                                disabled={submitting}
                            >
                                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                                History
                            </Button>
                        )}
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
                                            {uiPermissions.canAuditView && (
                                                <Button
                                                    variant='soft-secondary'
                                                    onClick={()=>{}}
                                                    disabled={false}
                                                    title="View Edit Hostory"
                                                >
                                                    <IconifyIcon icon="solar:history-broken" />
                                                </Button>
                                            )}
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
                modelName="Currency Configuration"
            />
        </>
    );
};

export default CurrencyTab;