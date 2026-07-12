import { useState, useEffect } from 'react';
import { Nav, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { accountApi } from '../../../chart-of-accounts/utils/accountApi';
import { voucherTypeApi } from '../../../voucher-type-management/utils/voucherTypeApi';
import { toArray } from '../../shared/normalize';
import ProcurementConfigForm from './ProcurementConfigForm';
import TreasuryConfigForm from './TreasuryConfigForm';
import AssetGLConfigPanel from './AssetGLConfigPanel';

const SUB_TABS = [
    {
 key: 'procurement',
label: 'Procurement',
icon: 'solar:cart-large-broken' 
},
    {
 key: 'treasury',
label: 'Treasury',
icon: 'solar:wallet-money-broken' 
},
    {
 key: 'assets',
label: 'Assets',
icon: 'solar:buildings-3-broken' 
},
];

const ModuleGLStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [active, setActive] = useState('procurement');
    const [accounts, setAccounts] = useState([]);
    const [journals, setJournals] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let alive = true;
        (async () => {
            setLoading(true);
            const [accs, jrnls] = await Promise.all([
                accountApi.getAll(companyId).catch(() => []),
                voucherTypeApi.getAll(companyId).catch(() => []),
            ]);
            if (!alive) return;
            setAccounts(toArray(accs).filter((a) => a.is_active !== false));
            setJournals(toArray(jrnls));
            setLoading(false);
        })();
        return () => { alive = false; };
    }, [companyId]);

    const shared = {
 uiPermissions,
showAlert,
companyId,
accounts,
journals,
onChanged 
};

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
                    {active === 'procurement' && <ProcurementConfigForm {...shared} />}
                    {active === 'treasury' && <TreasuryConfigForm {...shared} />}
                    {active === 'assets' && <AssetGLConfigPanel {...shared} />}
                </>
            )}
        </>
    );
};

export default ModuleGLStep;
