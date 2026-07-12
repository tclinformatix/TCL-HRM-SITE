import { useState, useEffect } from 'react';
import {
    InputGroup, Form, Col, Row, Card, CardHeader, CardBody
} from 'react-bootstrap';
import Button from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { accountingUtilityApi, fiscalPeriodApi } from '../utils/accountingConfigApi';
import FiscalPeriodModal from '../modals/FiscalPeriodModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { useFiscalPeriodTableConfig } from '../hooks/useFiscalPeriodTableConfig';
import PaginationBar from '@/components/table/PaginationBar';

const FiscalPeriodTab = ({ uiPermissions, showAlert, companyId, companyOptions = [], onCompanyChange = () => {} }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [fiscalPeriods, setFiscalPeriods] = useState([]);
    const [filteredFiscalPeriods, setFilteredFiscalPeriods] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState(''); // '', 'active', 'closed'
    const [submitting, setSubmitting] = useState(false);
    const [utilityData, setUtilityData] = useState(null);
    const [modalError, setModalError] = useState('');

    // Pagination State
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [pagination, setPagination] = useState({
 currentPage: 1,
totalPage: 1,
totalRecords: 0 
});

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
            const data = await fiscalPeriodApi.getAll(companyId, pageSize, page);
            const list = data?.results || [];
            setFiscalPeriods(list);
            setPagination({
                currentPage: data?.current_page || 1,
                totalPage: data?.total_pages || 1,
                totalRecords: data?.count || 0
            });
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
        setPage(1);
    }, [companyId]);

    useEffect(() => {
        if (uiPermissions.canView && companyId) {
            fetchFiscalPeriods();
            fetchUtilityData(companyId);
        }
    }, [uiPermissions.canView, companyId, pageSize, page]);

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
        canUpdate: uiPermissions.canUpdate,
        canDelete: uiPermissions.canDelete,
        canAuditView: uiPermissions.canAuditView,
        submitting,
        utilityData,
        handleShowModal,
        handleShowDeleteModal,
        handleShowRecordHistoryModal
    });

    const tablePermissions = {
        view: uiPermissions.canView,
        create: uiPermissions.canCreate,
        update: uiPermissions.canUpdate,
        delete: uiPermissions.canDelete,
        auditView: uiPermissions.canAuditView,
        auditViewModel: uiPermissions.canAuditViewModel,
    };

    const statusOptions = [
        {
 value: 'active',
label: 'Active' 
},
        {
 value: 'closed',
label: 'Closed' 
}
    ];

    const activeFilterCount = (filterStatus ? 1 : 0);
    const canResetFilter = filterStatus || searchTerm;

    return (
        <>
            {/* Filters and Actions */}
            <Card className="mb-3 border">
                <CardHeader className="py-2 border-bottom bg-transparent">
                    <div className="d-flex justify-content-between align-items-center">
                        <span className="fw-medium d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" />
                            Filters
                            {activeFilterCount > 0 && (
                                <span className="badge bg-primary rounded-pill">
                                    {activeFilterCount}
                                </span>
                            )}
                        </span>
                    </div>
                </CardHeader>
                <CardBody className="py-2">
                    <Row className="g-2 align-items-stretch">
                        {/* Company */}
                        <Col xs={12} sm={6} md={4} className="d-flex">
                            <UniversalSearchableDropdown
                                className="h-100 w-100 d-flex flex-column"
                                options={companyOptions}
                                value={companyId}
                                label="Company"
                                onChange={(e) => onCompanyChange(e.target.value)}
                                placeholder="Select Company"
                                showIcon={false}
                                required
                            />
                        </Col>
                        {/* Status */}
                        <Col xs={12} sm={6} md={4} className="d-flex">
                            <UniversalSearchableDropdown
                                className="h-100 w-100 d-flex flex-column"
                                options={statusOptions}
                                value={filterStatus}
                                label="Status"
                                onChange={(e) => setFilterStatus(e.target.value)}
                                placeholder="All Status"
                                showIcon={false}
                                disabled={!companyId}
                            />
                        </Col>
                    </Row>

                    <Row className="mt-2">
                        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
                            {tablePermissions.create && (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() => handleShowModal('create')}
                                    disabled={submitting || !companyId}
                                    className="d-inline-flex align-items-center gap-1"
                                    style={{ height: 38 }}
                                >
                                    <IconifyIcon icon="solar:plus-broken" className="fs-16" />
                                    Add Fiscal Period
                                </Button>
                            )}
                            <Button
                                variant="outline-secondary"
                                size="sm"
                                onClick={() => {
                                    setFilterStatus('');
                                    setSearchTerm('');
                                }}
                                disabled={!canResetFilter || !companyId}
                                style={{ height: 38 }}
                                className="d-inline-flex align-items-center"
                            >
                                <IconifyIcon icon="solar:restart-broken" className="" /> Reset
                            </Button>
                            <ModelHistoryButton
                                show={tablePermissions.auditViewModel}
                                onClick={handleShowHistoryModal}
                                disabled={submitting || !companyId}
                                style={{ height: 38 }}
                            />
                        </Col>
                    </Row>
                </CardBody>
            </Card>

            {/* Table Section */}
            <Card className="border">
                <CardHeader className="py-2 border-bottom bg-transparent">
                    <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                        <small className="text-muted">
                            {companyId && !loading && (
                                <>
                                    Showing <span className="fw-semibold text-dark">{filteredFiscalPeriods.length}</span> of{' '}
                                    <span className="fw-semibold text-dark">{pagination.totalRecords}</span> fiscal periods
                                </>
                            )}
                        </small>

                        <div style={{
 maxWidth: 320,
width: '100%' 
}}>
                            <InputGroup>
                                <InputGroup.Text className="bg-light border-end-0">
                                    <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                </InputGroup.Text>
                                <Form.Control
                                    className="border-start-0 bg-light"
                                    placeholder="Search fiscal periods..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    disabled={!companyId}
                                />
                                {searchTerm && (
                                    <Button variant="outline-secondary" onClick={() => setSearchTerm('')} disabled={!companyId}>
                                        <IconifyIcon icon="solar:close-circle-broken" />
                                    </Button>
                                )}
                            </InputGroup>
                        </div>
                    </div>
                </CardHeader>

                <CardBody className="p-0">
                    <TableView
                        data={companyId ? filteredFiscalPeriods : []}
                        columns={columns}
                        actions={actions}
                        can={tablePermissions}
                        loading={companyId && loading}
                        bordered
                        onRowClick={(record) => handleShowModal('view', record)}
                        emptyText={
                            !companyId
                                ? 'Please select a company to view fiscal periods.'
                                : searchTerm || filterStatus
                                ? 'No fiscal periods match your search criteria.'
                                : 'No fiscal periods have been configured yet.'
                        }
                        emptyAction={
                            tablePermissions.create && fiscalPeriods.length === 0 && companyId
                                ? {
                                    label: 'Add First Fiscal Period',
                                    icon: 'solar:plus-broken',
                                    variant: 'primary',
                                    onClick: () => handleShowModal('create')
                                }
                                : null
                        }
                    />
                    {companyId && !loading && pagination.totalRecords > 0 && (
                        <div className="p-3 border-top">
                            <PaginationBar
                                info={pagination}
                                onPage={setPage}
                                pageSize={pageSize}
                                onPageSizeChange={setPageSize}
                            />
                        </div>
                    )}
                </CardBody>
            </Card>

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