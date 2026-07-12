import { useState, useEffect, useMemo } from 'react';
import Button from '@/components/ui/AppButton';
import { Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DataTablePanel from '../../shared/DataTablePanel';
import AssetGLConfigModal from './AssetGLConfigModal';
import { assetGLConfigApi } from '../../utils/moduleGLApi';
import { toArray } from '../../shared/normalize';

const AssetGLConfigPanel = ({ uiPermissions, showAlert, accounts = [], onChanged }) => {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const load = async () => {
        try {
            setLoading(true);
            const res = await assetGLConfigApi.getConfigs();
            setItems(toArray(res));
        } catch (e) {
            showAlert(`Failed to load asset GL configs: ${e.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((c) => [c.category_name, c.asset_account_name].some((v) => v?.toLowerCase?.().includes(q)));
    }, [items, search]);

    const openEdit = (row) => {
        if (!uiPermissions.canUpdate) return showAlert('You do not have permission to update GL configs', 'warning');
        setSelected(row); setModalError(''); setShowModal(true);
    };

    const handleSave = async (payload) => {
        try {
            setSubmitting(true); setModalError('');
            await assetGLConfigApi.update(selected.id, payload);
            showAlert('Asset GL config updated', 'success');
            setShowModal(false);
            await load();
            onChanged?.();
        } catch (e) {
            setModalError(e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const columns = [
        {
 key: 'category_name',
header: 'Asset Category',
render: (r) => <span className="fw-medium">{r.category_name || r.category}</span> 
},
        {
 key: 'asset_account_name',
header: 'Asset Account',
render: (r) => r.asset_account_name || '—' 
},
        {
            key: 'actions',
header: 'Actions',
style: { width: 90 },
            render: (r) => (
                uiPermissions.canUpdate && (
                    <Button variant="soft-primary" size="sm" title="Edit GL accounts" onClick={() => openEdit(r)}>
                        <IconifyIcon icon="solar:pen-2-broken" />
                    </Button>
                )
            ),
        },
    ];

    return (
        <div>
            <Alert variant="info" className="m-3 mb-0 d-flex align-items-start gap-2">
                <IconifyIcon icon="solar:info-circle-broken" className="mt-1" />
                <div>GL account mappings per asset category. New categories are created in <strong>Asset Management</strong>; here you map their accounts.</div>
            </Alert>
            <DataTablePanel
                loading={loading}
                items={filtered}
                columns={columns}
                search={search}
                onSearch={setSearch}
                searchPlaceholder="Search by category or account…"
                emptyIcon="solar:buildings-3-broken"
                emptyTitle="No asset GL configs"
                emptySubtitle="Create asset categories in Asset Management, then map their GL accounts here."
                footerNote={`Showing ${filtered.length} of ${items.length} categories`}
            />
            <AssetGLConfigModal
                show={showModal}
                config={selected}
                accounts={accounts}
                onHide={() => setShowModal(false)}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
            />
        </div>
    );
};

export default AssetGLConfigPanel;
