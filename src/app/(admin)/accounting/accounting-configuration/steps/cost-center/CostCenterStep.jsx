import { useState, useEffect, useMemo } from 'react';
import { Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import DataTablePanel from '../../shared/DataTablePanel';
import CostCenterModal from './CostCenterModal';
import CostCenterTypeModal from './CostCenterTypeModal';
import { costCenterApi } from '../../utils/costCenterApi';
import { toArray } from '../../shared/normalize';

const CostCenterStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState([]);
    const [types, setTypes] = useState([]);
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const [showTypes, setShowTypes] = useState(false);

    const [showDelete, setShowDelete] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    const fetchData = async () => {
        if (!companyId) return;
        try {
            setLoading(true);
            const [ccRes, typeRes] = await Promise.all([
                costCenterApi.getAll(companyId),
                costCenterApi.types.getAll(companyId).catch(() => ({ data: [] })),
            ]);
            setItems(toArray(ccRes?.data ?? ccRes?.results ?? ccRes));
            setTypes(toArray(typeRes?.data ?? typeRes?.results ?? typeRes));
        } catch (e) {
            showAlert(`Failed to load cost centers: ${e.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (uiPermissions.canView && companyId) fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uiPermissions.canView, companyId]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((c) =>
            [c.cost_center_name, c.short_name, c.cost_center_type_name].some((v) => v?.toLowerCase?.().includes(q))
        );
    }, [items, search]);

    const openCreate = () => {
        if (!uiPermissions.canCreate) return showAlert('You do not have permission to create cost centers', 'warning');
        setModalMode('create'); setSelected(null); setModalError(''); setShowModal(true);
    };
    const openEdit = (row) => {
        if (!uiPermissions.canUpdate) return showAlert('You do not have permission to update cost centers', 'warning');
        setModalMode('edit'); setSelected(row); setModalError(''); setShowModal(true);
    };

    const handleSave = async (data) => {
        try {
            setSubmitting(true); setModalError('');
            if (modalMode === 'create') {
                await costCenterApi.create(data, companyId);
                showAlert('Cost center created successfully', 'success');
            } else {
                await costCenterApi.update(selected.id, data, companyId);
                showAlert('Cost center updated successfully', 'success');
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
            await costCenterApi.delete(toDelete.id, companyId);
            showAlert('Cost center deleted', 'success');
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
 key: 'cost_center_name',
header: 'Name',
render: (r) => <strong>{r.cost_center_name}</strong> 
},
        {
 key: 'short_name',
header: 'Short',
render: (r) => r.short_name || '—' 
},
        {
            key: 'cost_center_type_name',
header: 'Type',
            render: (r) => r.cost_center_type_name ? <Badge bg="info">{r.cost_center_type_name}</Badge> : '—',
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
                searchPlaceholder="Search by name, short name or type…"
                canCreate={uiPermissions.canCreate}
                onCreate={openCreate}
                createLabel="Add Cost Center"
                emptyIcon="solar:pie-chart-2-broken"
                emptyTitle="No cost centers"
                emptySubtitle="Cost centers tag every journal line and cheque for profitability analysis."
                footerNote={`Showing ${filtered.length} of ${items.length} cost centers`}
                rightActions={
                    <AppButton variant="soft-secondary" onClick={() => setShowTypes(true)}>
                        <IconifyIcon icon="solar:tag-broken" className="" />
                        Types
                    </AppButton>
                }
            />

            <CostCenterModal
                show={showModal}
                mode={modalMode}
                costCenter={selected}
                types={types}
                companyId={companyId}
                onHide={() => setShowModal(false)}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
            />

            <CostCenterTypeModal
                show={showTypes}
                companyId={companyId}
                canEdit={uiPermissions.canCreate}
                onHide={() => setShowTypes(false)}
                onChanged={fetchData}
                showAlert={showAlert}
            />

            <DeleteConfirmModal
                show={showDelete}
                onHide={() => { setShowDelete(false); setToDelete(null); setDeleteError(''); }}
                onConfirm={confirmDelete}
                title="Delete Cost Center"
                message="Are you sure you want to delete this cost center? If it is referenced by transactions, deactivate it instead."
                itemName={toDelete ? toDelete.cost_center_name : ''}
                submitting={submitting}
                error={deleteError}
            />
        </>
    );
};

export default CostCenterStep;
