'use client';

import PageTitle from '@/components/ui/PageTitle';
import { Card, CardBody, Col, Row, Spinner } from 'react-bootstrap';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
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
        loading: permissionsLoading,
    } = usePagePermissions('overtime', ['view']);

    // Overtime Type tab permissions
    const { can: canOvertimeType } = useModulePermissions('overtime-type', ['view']);
    // Overtime Record tab permissions
    const { can: canOvertimeRecord } = useModulePermissions('overtime-record', ['view']);

    const SUB_TABS = useMemo(() => [
        {
            eventKey: 'overtime-type',
            label: 'Overtime Type',
            guideId: 'overtime.tab.type',
            icon: 'solar:settings-broken',
            visible: canOvertimeType.view,
        },
        {
            eventKey: 'overtime-record',
            label: 'Overtime Record',
            guideId: 'overtime.tab.record',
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

    const [requestedTab, setActiveTab] = useTabState('tab', defaultTab);
    // The URL or the pre-permissions default may name a tab this user cannot see;
    // fall back to the first visible one once permissions are known.
    const activeTab = SUB_TABS.find((t) => t.eventKey === requestedTab && t.visible) ? requestedTab : defaultTab;

    return (
        <PageAccessGuard featureName="overtime" requiredAction="view">
            <ModuleStateGuard
                initLoading={permissionsLoading}
                subName="Attendance"
                title="Overtime Management"
                message="Checking Permissions..."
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
        </PageAccessGuard>
    );
};

export default OvertimeManagementPage;
