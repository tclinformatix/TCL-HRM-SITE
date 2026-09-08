import { useState, useEffect, useMemo } from 'react';
import { Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useModal } from '@/hooks/useModalView';
import { StepHeaderActions } from '../../shared/ConfigPanel';
import StatusBadge from '@/components/ui/StatusBadge';
import SubLedgerPolicyModal from './SubLedgerPolicyModal';
import { subLedgerApi, SUBLEDGER_ENTITY_FLAGS } from '../../utils/subLedgerApi';
import { toArray } from '../../shared/normalize';

const SubLedgerPolicyStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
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
            // fetch-policies returns a plain array (not server-paginated); toArray
            // normalises a bare list, { data } or { results } alike.
            const list = toArray(await subLedgerApi.getAll(companyId, pageSize, page));
            setItems(list);
            setPagination({ currentPage: 1, totalPage: 1, totalRecords: list.length });
        } catch (e) {
            showAlert(`Failed to load sub-ledger policies: ${e.message}`, 'danger');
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

    const accountLabel = (row) => {
        if (row.account_code || row.account_name) return `${row.account_code || ''}${row.account_code ? ' — ' : ''}${row.account_name || ''}`;
        return `Account #${row.account}`;
    };

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((p) => accountLabel(p).toLowerCase().includes(q) || p.strictness?.toLowerCase().includes(q));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [items, search]);

    const openCreate = () => {
        if (!uiPermissions.canCreate) return showAlert('You do not have permission to create policies', 'warning');
        setModalMode('create'); setSelected(null); setModalError(''); setShowModal(true);
    };
    const openEdit = (row) => {
        if (!uiPermissions.canUpdate) return showAlert('You do not have permission to update policies', 'warning');
        setModalMode('edit'); setSelected(row); setModalError(''); setShowModal(true);
    };

    const handleSave = async (data) => {
        try {
            setSubmitting(true); setModalError('');
            const payload = { ...data, company: companyId };
            if (modalMode === 'create') {
                await subLedgerApi.create(payload, companyId);
                showAlert('Policy created successfully', 'success');
            } else {
                await subLedgerApi.update(selected.id, payload, companyId);
                showAlert('Policy updated successfully', 'success');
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
            await subLedgerApi.deactivate(toDelete.id, companyId);
            showAlert('Policy deactivated', 'success');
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
        { key: 'account', label: 'Control Account', render: (_, r) => <span className="fw-semibold text-dark">{accountLabel(r)}</span> },
        {
            key: 'strictness',
            label: 'Strictness',
            render: (_, r) => {
                const bg = r.strictness === 'REQUIRED' ? 'danger' : 'info';
                return (
                    <Badge className={`badge-soft-${bg} border border-${bg} border-opacity-25 px-2 py-1 fs-12 fw-medium`}>
                        {r.strictness}
                    </Badge>
                );
            },
        },
        {
            key: 'allowed',
            label: 'Allowed Tags',
            render: (_, r) => {
                const allowed = SUBLEDGER_ENTITY_FLAGS.filter((f) => r[f.key]);
                if (!allowed.length) return <span className="text-muted">—</span>;
                return (
                    <div className="d-flex gap-1 flex-wrap">
                        {allowed.map((f) => (
                            <Badge key={f.key} bg="light" className="text-dark border border-light-subtle rounded-pill px-2 fs-11 fw-normal">
                                {f.label}
                            </Badge>
                        ))}
                    </div>
                );
            },
        },
        {
            key: 'is_active',
            label: 'Status',
            render: (_, r) => <StatusBadge value={r.is_active ? 'active' : 'inactive'} />,
        },
    ];

    const actions = [
        {
            key: 'edit',
            label: 'Edit',
            icon: 'solar:pen-2-broken',
            variant: 'soft-primary',
            onClick: openEdit,
        },
        {
            key: 'delete',
            label: 'Deactivate',
            title: 'Deactivate',
            icon: 'solar:trash-bin-trash-broken',
            variant: 'soft-danger',
            visibleWhen: (r) => !!r.is_active,
            onClick: (r) => { setToDelete(r); setDeleteError(''); setShowDelete(true); },
        },
    ];

    return (
        <>
            <StepHeaderActions>
                <ModelHistoryButton show={uiPermissions.canAuditViewModel} onClick={historyModal.show} pill size="sm" />
                {uiPermissions.canCreate && (
                    <AppButton variant="soft-primary" size="sm" pill onClick={openCreate}>
                        <IconifyIcon icon="solar:plus-broken" className="me-1" />Add Policy
                    </AppButton>
                )}
            </StepHeaderActions>

            <SmartTableSection
                label="Sub-ledger Policies"
                titleIcon="solar:shield-check-broken"
                company={companyId}
                data={filtered}
                columns={columns}
                actions={actions}
                can={can}
                tableLoading={loading}
                searchText={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search by account or strictness…"
                pagination={pagination}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                emptyText="No sub-ledger policies yet. Define which control accounts must be tagged with a supplier, customer, etc."
            />

            <SubLedgerPolicyModal
                show={showModal}
                mode={modalMode}
                policy={selected}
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
                title="Deactivate Policy"
                message="Deactivate this sub-ledger policy? Existing postings are unaffected."
                itemName={toDelete ? accountLabel(toDelete) : ''}
                submitting={submitting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                onHide={historyModal.hide}
                fetchData={subLedgerApi.getModelHistory}
            />
        </>
    );
};

export default SubLedgerPolicyStep;