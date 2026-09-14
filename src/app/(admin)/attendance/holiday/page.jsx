'use client';

import PageTitle from '@/components/ui/PageTitle';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import useTabState from '@/hooks/useTabState';
import CardTabs from '@/components/ui/CardTabs';
import { useMemo } from 'react';
import useModulePermissions from '@/hooks/useModulePermissions';
import CompanyHolidayTab from '../company-holiday/CompanyHolidayTab';
import EmployeeSpecificHolidayTab from '../employee-specific-holiday/EmployeeSpecificHolidayTab';

const HolidayManagementPage = () => {
    // Parent feature level permissions
    const {
        can,
        loading: permissionsLoading,
    } = useModulePermissions();

    // Company Holiday tab permissions
    const { can: canCompanyHoliday } = useModulePermissions('company-holiday', ['view']);
    // Employee Specific Holiday tab permissions
    const { can: canEmployeeSpecificHoliday } = useModulePermissions('employee-specific-holiday', ['view']);

    const SUB_TABS = useMemo(() => [
        {
            eventKey: 'company-holiday',
            label: 'Company Holiday',
            icon: 'solar:calendar-broken',
            visible: canCompanyHoliday.view,
        },
        {
            eventKey: 'employee-specific-holiday',
            label: 'Employee Specific Holiday',
            icon: 'solar:user-broken',
            visible: canEmployeeSpecificHoliday.view,
        },
    ], [canCompanyHoliday.view, canEmployeeSpecificHoliday.view]);

    // Default to company-holiday tab, or whichever is first visible
    const defaultTab = useMemo(() => {
        if (canCompanyHoliday.view) return 'company-holiday';
        if (canEmployeeSpecificHoliday.view) return 'employee-specific-holiday';
        return 'company-holiday';
    }, [canCompanyHoliday.view, canEmployeeSpecificHoliday.view]);

    const [activeTab, setActiveTab] = useTabState('tab', defaultTab);

    return (
        <ModuleStateGuard
            canView={can.view}
            initLoading={permissionsLoading}
            title="Holiday Management"
            subName="Attendance"
        >
            <PageTitle title="Holiday Management" />

            <div className="mb-3">
                <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
            </div>

            {activeTab === 'company-holiday' && (
                <div className="mt-3">
                    <CompanyHolidayTab isTab={true} />
                </div>
            )}

            {activeTab === 'employee-specific-holiday' && (
                <div className="mt-3">
                    <EmployeeSpecificHolidayTab isTab={true} />
                </div>
            )}
        </ModuleStateGuard>
    );
};

export default HolidayManagementPage;