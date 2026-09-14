'use client';

import PageTitle from '@/components/ui/PageTitle';
import { Card, CardBody, Col, Row, Spinner } from 'react-bootstrap';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import useTabState from '@/hooks/useTabState';
import CardTabs from '@/components/ui/CardTabs';
import { useMemo } from 'react';
import useModulePermissions from '@/hooks/useModulePermissions';
import { TaxSummaryTab } from '../tax-summary/TaxSummaryTab';
import { TaxBracketsTab } from '../tax-brackets/TaxBracketsTab';
import { ManualTaxTab } from '../manual-tax/ManualTaxTab';

const TaxManagementPage = () => {
    // Permissions for the general tax-management page access
    const { can, canView, loading: permissionsLoading } = useModulePermissions();

    // Tax Summary tab permissions
    const { can: canTaxSummary } = useModulePermissions('tax-summary', ['view']);
    // Tax Brackets tab permissions
    const { can: canBrackets } = useModulePermissions('tax-brackets', ['view']);
    // Manual Tax tab permissions
    const { can: canManualTax } = useModulePermissions('manual-tax', ['view']);

    const SUB_TABS = useMemo(() => [
        {
            eventKey: 'tax-summary',
            label: 'Tax Summary',
            icon: 'solar:pie-chart-broken',
            visible: canTaxSummary.view,
        },
        {
            eventKey: 'tax-brackets',
            label: 'Tax Brackets',
            icon: 'solar:list-broken',
            visible: canBrackets.view,
        },
        {
            eventKey: 'manual-tax',
            label: 'Manual Tax',
            icon: 'solar:banknote-broken',
            visible: canManualTax.view,
        },
    ], [canTaxSummary.view, canBrackets.view, canManualTax.view]);

    const [activeTab, setActiveTab] = useTabState('tab', 'tax-summary');

    return (
        <ModuleStateGuard
            canView={can.view}
            initLoading={permissionsLoading}
            title="Tax Management"
            subName="Payroll"
        >
            <PageTitle title="Tax Management" />

            <div className="mb-3">
                <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
            </div>

            {activeTab === 'tax-summary' && (
                <div className="mt-3">
                    <TaxSummaryTab isTab={true} />
                </div>
            )}

            {activeTab === 'tax-brackets' && (
                <div className="mt-3">
                    <TaxBracketsTab isTab={true} />
                </div>
            )}

            {activeTab === 'manual-tax' && (
                <div className="mt-3">
                    <ManualTaxTab isTab={true} />
                </div>
            )}
        </ModuleStateGuard>
    );
};

export default TaxManagementPage;