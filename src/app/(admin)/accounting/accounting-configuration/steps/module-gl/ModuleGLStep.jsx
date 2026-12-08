import { useState, useEffect } from 'react';
import { Nav, Spinner } from 'react-bootstrap';
import { IconifyIcon } from '@/core';
import { voucherTypeApi } from '../../../voucher-type-management/utils/voucherTypeApi';
import { toArray } from '../../shared/normalize';
import ProcurementConfigPanel from './ProcurementConfigPanel';
import TreasuryConfigForm from './TreasuryConfigForm';
import AssetGLConfigPanel from './AssetGLConfigPanel';

const SUB_TABS = [
    { key: 'procurement', label: 'Procurement', icon: 'solar:cart-large-broken' },
    { key: 'treasury', label: 'Treasury', icon: 'solar:wallet-money-broken' },
    { key: 'assets', label: 'Assets', icon: 'solar:buildings-3-broken' },
];

const ModuleGLStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [active, setActive] = useState('procurement');
    const [journals, setJournals] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let alive = true;
        if (!companyId) {
            setJournals([]);
            setLoading(false);
            return () => { alive = false; };
        }
        (async () => {
            setLoading(true);
            const jrnls = await voucherTypeApi.get({ company_id: companyId }).catch(() => []);
            if (!alive) return;
            setJournals(toArray(jrnls?.results ?? jrnls));
            setLoading(false);
        })();
        return () => { alive = false; };
    }, [companyId]);

    const shared = { uiPermissions, showAlert, companyId, onChanged };

    return (
        <>
            <Nav variant="tabs" className="px-3 pt-2">
                {SUB_TABS.map((t) => (
                    <Nav.Item key={t.key}>
                        <Nav.Link active={active === t.key} onClick={() => setActive(t.key)} className="cursor-pointer">
                            <IconifyIcon icon={t.icon} className="" />{t.label}
                        </Nav.Link>
                    </Nav.Item>
                ))}
            </Nav>

            {loading ? (
                <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>
            ) : (
                <>
                    {active === 'procurement' && <ProcurementConfigPanel {...shared} />}
                    {active === 'treasury' && <TreasuryConfigForm {...shared} journals={journals} />}
                    {active === 'assets' && <AssetGLConfigPanel {...shared} />}
                </>
            )}
        </>
    );
};

export default ModuleGLStep;
