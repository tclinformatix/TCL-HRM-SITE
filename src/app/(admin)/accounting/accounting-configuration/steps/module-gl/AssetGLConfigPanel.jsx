import { useState, useEffect, useMemo, useCallback } from 'react';
import { Alert } from 'react-bootstrap';
import { IconifyIcon, SmartTableSection, handleFormError } from '@/core';
import AssetGLConfigModal from './AssetGLConfigModal';
import { assetGLConfigApi } from '../../utils/moduleGLApi';
import { toArray } from '../../shared/normalize';

const AssetGLConfigPanel = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const load = useCallback(async () => {
        if (!companyId) return;
        try {
            setLoading(true);
            const res = await assetGLConfigApi.getConfigs(companyId);
            setItems(toArray(res));
        } catch (e) {
            showAlert(`Failed to load asset GL configs: ${e.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    }, [companyId, showAlert]);

    useEffect(() => { load(); }, [load]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((c) => [c.category_name, c.asset_account_name].some((v) => v?.toLowerCase?.().includes(q)));
    }, [items, search]);

    const openEdit = (row) => {
        if (!uiPermissions.canUpdate) return showAlert('You do not have permission to update GL configs', 'warning');
        setSelected(row); setModalError(''); setShowModal(true);
    };

    const handleSave = async (payload, form) => {
        try {
            setSubmitting(true); setModalError('');
            await assetGLConfigApi.update(selected.id, payload, companyId);
            showAlert('Asset GL config updated', 'success');
            setShowModal(false);
            await load();
            onChanged?.();
        } catch (e) {
            const msg = handleFormError(e, form, {
                fallbackMessage: 'Failed to update asset GL config',
                toast: false,
            });
            setModalError(msg);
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
        { key: 'category_name', label: 'Asset Category', render: (_, r) => <span className="fw-medium">{r.category_name || r.category}</span> },
        { key: 'asset_account_name', label: 'Asset Account', render: (_, r) => r.asset_account_name || '—' },
    ];

    const actions = [
        { key: 'edit', title: 'Edit GL accounts', onClick: openEdit },
    ];

    return (
        <div className="p-3">
            <Alert variant="info" className="mb-3 d-flex align-items-start gap-2">
                <IconifyIcon icon="solar:info-circle-broken" className="mt-1" />
                <div>GL account mappings per asset category. New categories are created in <strong>Asset Management</strong>; here you map their accounts.</div>
            </Alert>
            <SmartTableSection
                label="Asset GL Configs"
                titleIcon="solar:buildings-3-broken"
                company={companyId}
                data={filtered}
                columns={columns}
                actions={actions}
                can={can}
                tableLoading={loading}
                searchText={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search by category or account…"
                pagination={{ currentPage: 1, totalPage: 1, totalRecords: filtered.length }}
                pageSize={filtered.length || 20}
                emptyText="No asset GL configs. Create asset categories in Asset Management, then map their GL accounts here."
            />
            <AssetGLConfigModal
                show={showModal}
                config={selected}
                companyId={companyId}
                onHide={() => setShowModal(false)}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
            />
        </div>
    );
};

export default AssetGLConfigPanel;
