'use client';

import { useMemo } from 'react';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import CardTabs from '@/components/ui/CardTabs';
import useTabState from '@/hooks/useTabState';
import useModulePermissions from '@/hooks/useModulePermissions';

import { GeneralPayrollSettingsTab } from './GeneralPayrollSettingsTab';
import { AttendancePayRulesTab } from './AttendancePayRulesTab';

/**
 * Payroll settings, in two tabs.
 *
 * **General** is the page that used to live here, moved out verbatim into
 * `GeneralPayrollSettingsTab` — one row per company: frequency, pay period, tax,
 * overtime and the late-penalty fields.
 *
 * **Attendance Pay Rules** is what a day of each attendance status is worth. It is a
 * collection rather than a single row, so it gets a table of its own rather than
 * another settings card.
 *
 * Both tabs are gated on the same `payroll-settings` feature, matching the backend,
 * which nests the rule endpoints under `payroll-settings/` and reuses that permission.
 * So no new menu entry and no new permission feature is needed for either.
 *
 * The company-wide late rule appears in both places on purpose: the backend keeps
 * `PayrollSettings.late_*` and that rule in step in both directions, so an existing
 * settings page that has never heard of rules still writes the rule the calculation
 * reads.
 */
const PayrollSettingsPage = () => {
    const FEATURE_NAME = 'payroll-settings';
    const { can } = useModulePermissions(FEATURE_NAME, ['view']);

    const SUB_TABS = useMemo(
        () => [
            {
                eventKey: 'general',
                label: 'General',
                icon: 'solar:settings-broken',
                visible: can.view,
            },
            {
                eventKey: 'attendance-rules',
                label: 'Attendance Pay Rules',
                icon: 'solar:calendar-mark-broken',
                visible: can.view,
            },
        ],
        [can.view]
    );

    const [activeTab, setActiveTab] = useTabState('tab', 'general');

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <>
                <PageTitle title="Payroll Settings" />

                <div className="mb-3">
                    <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
                </div>

                {activeTab === 'general' && (
                    <div className="mt-3">
                        <GeneralPayrollSettingsTab isTab={true} />
                    </div>
                )}

                {activeTab === 'attendance-rules' && (
                    <div className="mt-3">
                        <AttendancePayRulesTab isTab={true} />
                    </div>
                )}
            </>
        </PageAccessGuard>
    );
};

export default PayrollSettingsPage;
