import { useState, useEffect, useMemo } from 'react';
import { Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import DataTablePanel from '../../shared/DataTablePanel';
import SubLedgerPolicyModal from './SubLedgerPolicyModal';
import { subLedgerApi, SUBLEDGER_ENTITY_FLAGS } from '../../utils/subLedgerApi';
import { toArray } from '../../shared/normalize';
import { accountApi } from '../../../chart-of-accounts/utils/accountApi';

const SubLedgerPolicyStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Pagination State
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [pagination, setPagination] = useState({
 currentPage: 1,
totalPage: 1,
totalRecords: 0 
});

    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const [showDelete, setShowDelete] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    const fetchData = async () => {
        if (!companyId) return;
        try {
            setLoading(true);
            const [policiesRes, accsRes] = await Promise.all([
                subLedgerApi.getAll(companyId, pageSize, page),
                accountApi.getAll(companyId).catch(() => []),
            ]);
            const policies = policiesRes?.results || [];
            setItems(toArray(policies));
            setPagination({
                currentPage: policiesRes?.current_page || 1,
                totalPage: policiesRes?.total_pages || 1,
                totalRecords: policiesRes?.count || 0
            });
            setAccounts(toArray(accsRes).filter((a) => a.is_active !== false));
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
        const a = accounts.find((x) => String(x.id) === String(row.account));
        return a ? `${a.code || ''}${a.code ? ' — ' : ''}${a.name}` : `Account #${row.account}`;
    };

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((p) => accountLabel(p).toLowerCase().includes(q) || p.strictness?.toLowerCase().includes(q));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [items, search, accounts]);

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
            const payload = {
 ...data,
company: companyId 
};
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

    const columns = [
        {
 key: 'account',
header: 'Control Account',
render: (r) => <span className="fw-medium">{accountLabel(r)}</span> 
},
        {
            key: 'strictness',
header: 'Strictness',
            render: (r) => <Badge bg={r.strictness === 'REQUIRED' ? 'danger' : 'info'}>{r.strictness}</Badge>,
        },
        {
            key: 'allowed',
header: 'Allowed Tags',
            render: (r) => {
                const allowed = SUBLEDGER_ENTITY_FLAGS.filter((f) => r[f.key]);
                if (!allowed.length) return <span className="text-muted">—</span>;
                return (
                    <div className="d-flex gap-1 flex-wrap">
                        {allowed.map((f) => <Badge key={f.key} bg="light" text="dark">{f.label}</Badge>)}
                    </div>
                );
            },
        },
        {
            key: 'is_active',
header: 'Status',
            render: (r) => <Badge bg={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Active' : 'Inactive'}</Badge>,
        },
        {
            key: 'actions',
header: 'Actions',
style: { width: 110 },
            render: (r) => (
                <div className="d-flex gap-1">
                    {uiPermissions.canUpdate && (
                        <AppButton variant="soft-primary" size="sm" title="Edit" onClick={() => openEdit(r)}>
                            <IconifyIcon icon="solar:pen-2-broken" />
                        </AppButton>
                    )}
                    {uiPermissions.canDelete && r.is_active && (
                        <AppButton variant="soft-danger" size="sm" title="Deactivate"
                            onClick={() => { setToDelete(r); setDeleteError(''); setShowDelete(true); }}>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                        </AppButton>
                    )}
                </div>
            ),
        },
    ];

    return (
        <>
            <DataTablePanel
                loading={loading}
                items={filtered}
                columns={columns}
                search={search}
                onSearch={setSearch}
                searchPlaceholder="Search by account or strictness…"
                canCreate={uiPermissions.canCreate}
                onCreate={openCreate}
                createLabel="Add Policy"
                emptyIcon="solar:shield-check-broken"
                emptyTitle="No sub-ledger policies"
                emptySubtitle="Define which control accounts must be tagged with a supplier, customer, etc."
                footerNote={`Showing ${filtered.length} of ${pagination.totalRecords} policies`}
                pagination={pagination}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
            />

            <SubLedgerPolicyModal
                show={showModal}
                mode={modalMode}
                policy={selected}
                accounts={accounts}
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
        </>
    );
};

export default SubLedgerPolicyStep;