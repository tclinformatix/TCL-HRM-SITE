import { useState, useEffect, useMemo } from 'react';
import { Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useModal } from '@/hooks/useModalView';
import TaxCodeModal from './TaxCodeModal';
import { taxCodeApi } from '../../utils/taxCodeApi';
import { toArray } from '../../shared/normalize';

const TYPE_BADGE = {
    VAT_INPUT: 'success',
    WITHHOLDING_AIT: 'warning',
    OTHER: 'secondary',
};

const TaxCodeStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Pagination State
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 });

    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const [showDelete, setShowDelete] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    const historyModal = useModal();

    const fetchData = async () => {
        if (!companyId) return;
        try {
            setLoading(true);
            const codesRes = await taxCodeApi.getAll(companyId, pageSize, page);
            const codes = codesRes?.results || [];
            setItems(toArray(codes));
            setPagination({
                currentPage: codesRes?.current_page || 1,
                totalPage: codesRes?.total_pages || 1,
                totalRecords: codesRes?.count || 0
            });
        } catch (e) {
            showAlert(`Failed to load tax codes: ${e.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setPage(1);
    }, [companyId]);

    useEffect(() => {
        if (uiPermissions.canView && companyId) fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uiPermissions.canView, companyId, pageSize, page]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((t) =>
            [t.code, t.name, t.tax_type_display, t.gl_account_name].some((v) => v?.toLowerCase?.().includes(q))
        );
    }, [items, search]);

    const openCreate = () => {
        if (!uiPermissions.canCreate) return showAlert('You do not have permission to create tax codes', 'warning');
        setModalMode('create'); setSelected(null); setModalError(''); setShowModal(true);
    };
    const openEdit = (row) => {
        if (!uiPermissions.canUpdate) return showAlert('You do not have permission to update tax codes', 'warning');
        setModalMode('edit'); setSelected(row); setModalError(''); setShowModal(true);
    };

    const handleSave = async (data) => {
        try {
            setSubmitting(true); setModalError('');
            const payload = { ...data, company: companyId };
            if (modalMode === 'create') {
                await taxCodeApi.create(payload, companyId);
                showAlert('Tax code created successfully', 'success');
            } else {
                await taxCodeApi.update(selected.id, payload, companyId);
                showAlert('Tax code updated successfully', 'success');
            }
            setShowModal(false);
            await fetchData();
            onChanged?.();
        } catch (e) {
            setModalError(e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const confirmDelete = async () => {
        try {
            setSubmitting(true); setDeleteError('');
            await taxCodeApi.delete(toDelete.id, companyId);
            showAlert('Tax code deleted', 'success');
            setShowDelete(false); setToDelete(null);
            await fetchData();
            onChanged?.();
        } catch (e) {
            setDeleteError(e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const can = {
        view: uiPermissions.canView,
        create: uiPermissions.canCreate,
        update: uiPermissions.canUpdate,
        delete: uiPermissions.canDelete,
        auditView: uiPermissions.canAuditView,
        auditViewModel: uiPermissions.canAuditViewModel,
    };

    const columns = [
        { key: 'code', label: 'Code', render: (_, r) => <Badge bg="primary">{r.code}</Badge> },
        { key: 'name', label: 'Name' },
        {
            key: 'tax_type',
            label: 'Type',
            render: (_, r) => <Badge bg={TYPE_BADGE[r.tax_type] || 'secondary'}>{r.tax_type_display || r.tax_type}</Badge>,
        },
        { key: 'rate', label: 'Rate', render: (_, r) => `${r.rate}%` },
        {
            key: 'gl_account',
            label: 'GL Account',
            render: (_, r) => r.gl_account_code ? `${r.gl_account_code} — ${r.gl_account_name || ''}` : (r.gl_account_name || '—'),
        },
        {
            key: 'is_active',
            label: 'Status',
            render: (_, r) => <Badge bg={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Active' : 'Inactive'}</Badge>,
        },
    ];

    const actions = [
        { key: 'edit', onClick: openEdit },
        { key: 'delete', onClick: (r) => { setToDelete(r); setDeleteError(''); setShowDelete(true); } },
    ];

    return (
        <>
            <SmartTableSection
                label="Tax Codes"
                titleIcon="solar:tag-price-broken"
                company={companyId}
                data={filtered}
                columns={columns}
                actions={actions}
                can={can}
                tableLoading={loading}
                searchText={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search by code, name, type or account…"
                pagination={pagination}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                emptyText="No tax codes yet. Create VAT and withholding (AIT) codes mapped to GL accounts."
                headerActions={
                    <div className="d-flex gap-2">
                        <ModelHistoryButton show={uiPermissions.canAuditViewModel} onClick={historyModal.show} size="sm" />
                        {uiPermissions.canCreate && (
                            <AppButton variant="primary" size="sm" onClick={openCreate}>
                                <IconifyIcon icon="solar:plus-broken" className="me-1" />Add Tax Code
                            </AppButton>
                        )}
                    </div>
                }
            />

            <TaxCodeModal
                show={showModal}
                mode={modalMode}
                taxCode={selected}
                companyId={companyId}
                onHide={() => setShowModal(false)}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
            />

            <DeleteConfirmModal
                show={showDelete}
                onHide={() => { setShowDelete(false); setToDelete(null); setDeleteError(''); }}
                onConfirm={confirmDelete}
                title="Delete Tax Code"
                message="Are you sure you want to delete this tax code? If it is in use, deactivate it instead."
                itemName={toDelete ? `${toDelete.code} - ${toDelete.name}` : ''}
                submitting={submitting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                onHide={historyModal.hide}
                fetchData={taxCodeApi.getModelHistory}
            />
        </>
    );
};

export default TaxCodeStep;