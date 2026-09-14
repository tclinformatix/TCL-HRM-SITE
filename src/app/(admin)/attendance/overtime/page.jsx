'use client';

import PageTitle from '@/components/ui/PageTitle';
import useTabState from '@/hooks/useTabState';
import CardTabs from '@/components/ui/CardTabs';
import { useMemo } from 'react';
import useModulePermissions from '@/hooks/useModulePermissions';
import OvertimeTypeTab from '../overtime-type/OvertimeTypeTab';
import OvertimeRecordTab from '../overtime-record/OvertimeRecordTab';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';

const OvertimeManagementPage = () => {
    // Parent feature level permissions
    const {
        can,
        loading: permissionsLoading,
    } = useModulePermissions();

    // Overtime Type tab permissions
    const { can: canOvertimeType } = useModulePermissions('overtime-type', ['view']);
    // Overtime Record tab permissions
    const { can: canOvertimeRecord } = useModulePermissions('overtime-record', ['view']);

    const SUB_TABS = useMemo(() => [
        {
            eventKey: 'overtime-type',
            label: 'Overtime Type',
            icon: 'solar:settings-broken',
            visible: canOvertimeType.view,
        },
        {
            eventKey: 'overtime-record',
            label: 'Overtime Record',
            icon: 'solar:clock-square-broken',
            visible: canOvertimeRecord.view,
        },
    ], [canOvertimeType.view, canOvertimeRecord.view]);

    // Default to overtime-type tab, or whichever is first visible
    const defaultTab = useMemo(() => {
        if (canOvertimeType.view) return 'overtime-type';
        if (canOvertimeRecord.view) return 'overtime-record';
        return 'overtime-type';
    }, [canOvertimeType.view, canOvertimeRecord.view]);

    const [activeTab, setActiveTab] = useTabState('tab', defaultTab);

    return (
        <ModuleStateGuard
            canView={can.view}
            initLoading={permissionsLoading}
            subName="Attendance"
            title="Overtime Management"
        >
            <PageTitle title="Overtime Management" />

            <div className="mb-3">
                <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
            </div>

            {activeTab === 'overtime-type' && (
                <div className="mt-3">
                    <OvertimeTypeTab isTab={true} />
                </div>
            )}

            {activeTab === 'overtime-record' && (
                <div className="mt-3">
                    <OvertimeRecordTab isTab={true} />
                </div>
            )}
        </ModuleStateGuard>
    );
};

export default OvertimeManagementPage;
