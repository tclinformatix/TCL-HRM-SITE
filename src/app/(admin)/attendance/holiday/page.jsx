'use client';

import PageTitle from '@/components/ui/PageTitle';
import { Card, CardBody, Col, Row, Spinner } from 'react-bootstrap';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import useTabState from '@/hooks/useTabState';
import CardTabs from '@/components/ui/CardTabs';
import { useMemo } from 'react';
import useModulePermissions from '@/hooks/useModulePermissions';
import CompanyHolidayTab from '../company-holiday/CompanyHolidayTab';
import EmployeeSpecificHolidayTab from '../employee-specific-holiday/EmployeeSpecificHolidayTab';

const HolidayManagementPage = () => {
    // Parent feature level permissions
    const {
        loading: permissionsLoading,
    } = usePagePermissions('holiday', ['view']);

    // Company Holiday tab permissions
    const { can: canCompanyHoliday } = useModulePermissions('company-holiday', ['view']);
    // Employee Specific Holiday tab permissions
    const { can: canEmployeeSpecificHoliday } = useModulePermissions('employee-specific-holiday', ['view']);

    const SUB_TABS = useMemo(() => [
        {
            eventKey: 'company-holiday',
            label: 'Company Holiday',
            guideId: 'holiday.tab.company',
            icon: 'solar:calendar-broken',
            visible: canCompanyHoliday.view,
        },
        {
            eventKey: 'employee-specific-holiday',
            label: 'Employee Specific Holiday',
            guideId: 'holiday.tab.employee',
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

    const [requestedTab, setActiveTab] = useTabState('tab', defaultTab);
    // The URL or the pre-permissions default may name a tab this user cannot see;
    // fall back to the first visible one once permissions are known.
    const activeTab = SUB_TABS.find((t) => t.eventKey === requestedTab && t.visible) ? requestedTab : defaultTab;

    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Holiday Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading permissions...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="holiday" requiredAction="view">
            <>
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
            </>
        </PageAccessGuard>
    );
};

export default HolidayManagementPage;