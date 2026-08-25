'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardBody, Dropdown, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useLayoutContext } from '@/context/useLayoutContext';

// Import subcomponents
import BasicInfoTab from './BasicInfoTab';
import ContactInfoTab from './ContactInfoTab';
import EducationTab from './EducationTab';
import ExperienceTab from './ExperienceTab';
import NationalityTab from './NationalityTab';
import BankInfoTab from './BankInfoTab';
import MedicalHistoryTab from './MedicalHistoryTab';
import PoliceCaseTab from './PoliceCaseTab';
import SalaryStructureCard from './SalaryStructureCard';
import EmployeeWorkSchedule from './EmployeeWorkSchedule';

const EmployeeInformationTabs = ({
    employee,
    salaryStructureData,
    salaryStructureLoading,
    workScheduleData,
    hasSchedule,
    onRefresh,
    uiPermissions = {}
}) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const tabParam = searchParams.get('tab');

    const { loading: tabsPermissionsLoading, hasPermission: hasTabPermission } = useBulkPagePermissions({
        'employee': ['view'],
        'employees': ['view'],
        'employee-personal-information': ['view'],
        'employee-nationality-information': ['view'],
        'employee-contact-information': ['view'],
        'employee-emergency-contact-information': ['view'],
        'employee-educational-information': ['view'],
        'employee-work-experience': ['view'],
        'employee-bank-information': ['view'],
        'employee-medical-history': ['view'],
        'employee-police-case-information': ['view'],
        'employee-work-schedule': ['view'],
        'employee-salary-structure': ['view'],
    });

    const tabs = [
        {
            key: 'personal_info',
            label: 'Basic Info',
            icon: 'solar:user-id-broken',
            visible: tabsPermissionsLoading ? true : (hasTabPermission('employee', 'view') || hasTabPermission('employees', 'view') || hasTabPermission('employee-personal-information', 'view')),
            content: () => (
                <BasicInfoTab
                    employee={employee}
                    onRefresh={onRefresh}
                />
            )
        },
        {
            key: 'nationality',
            label: 'Nationality & ID',
            icon: 'solar:global-broken',
            visible: tabsPermissionsLoading ? true : hasTabPermission('employee-nationality-information', 'view'),
            content: () => (
                <NationalityTab
                    employee={employee}
                    onRefresh={onRefresh}
                />
            )
        },
        {
            key: 'contact',
            label: 'Contact & Address',
            icon: 'solar:phone-broken',
            visible: tabsPermissionsLoading ? true : (hasTabPermission('employee-contact-information', 'view') || hasTabPermission('employee-emergency-contact-information', 'view')),
            content: () => (
                <ContactInfoTab
                    employee={employee}
                    onRefresh={onRefresh}
                />
            )
        },
        {
            key: 'education_career',
            label: 'Education & Career',
            icon: 'solar:case-broken',
            visible: tabsPermissionsLoading ? true : (hasTabPermission('employee-educational-information', 'view') || hasTabPermission('employee-work-experience', 'view')),
            content: () => (
                <div className="d-flex flex-column gap-3">
                    {hasTabPermission('employee-educational-information', 'view') && (
                        <EducationTab
                            employee={employee}
                            onRefresh={onRefresh}
                        />
                    )}
                    {hasTabPermission('employee-work-experience', 'view') && (
                        <ExperienceTab
                            employee={employee}
                            onRefresh={onRefresh}
                        />
                    )}
                </div>
            )
        },
        {
            key: 'bank',
            label: 'Bank Details',
            icon: 'solar:card-broken',
            visible: tabsPermissionsLoading ? true : hasTabPermission('employee-bank-information', 'view'),
            content: () => (
                <BankInfoTab
                    employee={employee}
                    onRefresh={onRefresh}
                />
            )
        },
        {
            key: 'salary',
            label: 'Salary Structure',
            icon: 'solar:dollar-broken',
            visible: tabsPermissionsLoading ? true : hasTabPermission('employee-salary-structure', 'view'),
            content: () => (
                <SalaryStructureCard
                    employee={employee}
                    salaryStructureData={salaryStructureData}
                    loading={salaryStructureLoading}
                    onRefresh={onRefresh}
                />
            )
        },
        {
            key: 'schedule',
            label: 'Work Schedule',
            icon: 'solar:clock-circle-broken',
            visible: tabsPermissionsLoading ? true : hasTabPermission('employee-work-schedule', 'view'),
            content: () => (
                <EmployeeWorkSchedule
                    employeeId={employee.employee_id}
                    scheduleData={workScheduleData}
                    hasSchedule={hasSchedule}
                    onRefresh={onRefresh}
                />
            )
        },
        {
            key: 'compliance_health',
            label: 'Compliance & Health',
            icon: 'solar:shield-broken',
            visible: tabsPermissionsLoading ? true : (hasTabPermission('employee-medical-history', 'view') || hasTabPermission('employee-police-case-information', 'view')),
            content: () => (
                <div className="d-flex flex-column gap-3">
                    {hasTabPermission('employee-medical-history', 'view') && (
                        <MedicalHistoryTab
                            employee={employee}
                            onRefresh={onRefresh}
                        />
                    )}
                    {hasTabPermission('employee-police-case-information', 'view') && (
                        <PoliceCaseTab
                            employee={employee}
                            onRefresh={onRefresh}
                        />
                    )}
                </div>
            )
        }
    ];

    if (!employee) return null;

    if (tabsPermissionsLoading) {
        return (
            <Card className="mb-3 border shadow-sm rounded-3">
                <CardBody className="text-center py-5">
                    <div className="spinner-border spinner-border-sm me-2 text-primary" role="status" />
                    Loading employee sections...
                </CardBody>
            </Card>
        );
    }

    const filteredTabs = tabs.filter(tab => tab.visible !== false);

    const isCurrentTabValid = filteredTabs.some(tab => tab.key === tabParam);
    const activeTab = isCurrentTabValid ? (tabParam || 'personal_info') : (filteredTabs[0]?.key || '');

    const setActiveTab = (tabKey) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('tab', tabKey);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    };

    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const activeTabObj = filteredTabs.find(tab => tab.key === activeTab);

    return (
        <div
            className="h-100 d-flex flex-column"
            style={{
                borderRadius: '8px',
                border: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
                background: isDark ? '#1e293b' : '#ffffff',
                position: 'relative'
            }}
        >
            <div
                className="d-flex align-items-center justify-content-between px-3 px-sm-4 gap-2 flex-wrap flex-sm-nowrap"
                style={{
                    paddingTop: '12px',
                    paddingBottom: '12px',
                    background: isDark ? '#1e293b' : '#fafafa',
                    borderBottom: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
                    borderTopLeftRadius: '7px',
                    borderTopRightRadius: '7px'
                }}
            >
                <div className="d-flex align-items-center min-w-0 gap-2">
                    <IconifyIcon icon={activeTabObj?.icon || 'solar:user-id-broken'} className="fs-18 text-primary" />
                    <span
                        className="text-truncate fw-bold text-dark fs-14"
                    >
                        {activeTabObj?.label || 'Information'}
                    </span>
                </div>

                {/* Tab Selector Rich Action Dropdown */}
                {filteredTabs.length > 1 && activeTabObj && (
                    <div className="flex-shrink-0 ms-auto ms-sm-0">
                        <RichActionDropdown
                            label="Switch Section"
                            icon="solar:layers-minimalistic-broken"
                            variant="soft-primary"
                            size="xs"
                            style={{
                                padding: '4px 10px',
                                fontSize: '0.78rem',
                            }}
                            align="end"
                            menuWidth="240px"
                            items={filteredTabs.map(tab => ({
                                label: tab.label,
                                icon: tab.icon,
                                active: activeTab === tab.key,
                                onClick: () => setActiveTab(tab.key)
                            }))}
                        />
                    </div>
                )}
            </div>
            <div className="p-3 p-md-4 flex-grow-1 d-flex flex-column">
                <div className="flex-grow-1" style={{ maxHeight: '650px', overflowY: 'auto', overflowX: 'hidden', paddingRight: '4px' }}>
                    {activeTabObj ? activeTabObj.content() : (
                        <Alert variant="warning" className="mb-0">
                            You do not have permission to view any details of this employee.
                        </Alert>
                    )}
                </div>
            </div>
        </div>
    );
};

export default EmployeeInformationTabs;