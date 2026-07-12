import { useState, useEffect, useMemo } from 'react';
import { Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import DataTablePanel from '../../shared/DataTablePanel';
import TaxCodeModal from './TaxCodeModal';
import { taxCodeApi } from '../../utils/taxCodeApi';
import { toArray } from '../../shared/normalize';
import { accountApi } from '../../../chart-of-accounts/utils/accountApi';

const TYPE_BADGE = {
    VAT_INPUT: 'success',
    WITHHOLDING_AIT: 'warning',
    OTHER: 'secondary',
};

const TaxCodeStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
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
            const [codesRes, accs] = await Promise.all([
                taxCodeApi.getAll(companyId, pageSize, page),
                accountApi.getAll(companyId).catch(() => []),
            ]);
            const codes = codesRes?.results || [];
            setItems(toArray(codes));
            setPagination({
                currentPage: codesRes?.current_page || 1,
                totalPage: codesRes?.total_pages || 1,
                totalRecords: codesRes?.count || 0
            });
            setAccounts(toArray(accs).filter((a) => a.is_active !== false));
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
            const payload = {
 ...data,
company: companyId 
};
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

    const columns = [
        {
 key: 'code',
header: 'Code',
render: (r) => <Badge bg="primary">{r.code}</Badge> 
},
        {
 key: 'name',
header: 'Name' 
},
        {
            key: 'tax_type',
header: 'Type',
            render: (r) => <Badge bg={TYPE_BADGE[r.tax_type] || 'secondary'}>{r.tax_type_display || r.tax_type}</Badge>,
        },
        {
 key: 'rate',
header: 'Rate',
render: (r) => `${r.rate}%` 
},
        {
            key: 'gl_account',
header: 'GL Account',
            render: (r) => r.gl_account_code ? `${r.gl_account_code} — ${r.gl_account_name || ''}` : (r.gl_account_name || '—'),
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
                    {uiPermissions.canDelete && (
                        <AppButton variant="soft-danger" size="sm" title="Delete"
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
                searchPlaceholder="Search by code, name, type or account…"
                canCreate={uiPermissions.canCreate}
                onCreate={openCreate}
                createLabel="Add Tax Code"
                emptyIcon="solar:tag-price-broken"
                emptyTitle="No tax codes"
                emptySubtitle="Create VAT and withholding (AIT) codes mapped to GL accounts."
                footerNote={`Showing ${filtered.length} of ${pagination.totalRecords} tax codes`}
                pagination={pagination}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
            />

            <TaxCodeModal
                show={showModal}
                mode={modalMode}
                taxCode={selected}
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
                title="Delete Tax Code"
                message="Are you sure you want to delete this tax code? If it is in use, deactivate it instead."
                itemName={toDelete ? `${toDelete.code} - ${toDelete.name}` : ''}
                submitting={submitting}
                error={deleteError}
            />
        </>
    );
};

export default TaxCodeStep;