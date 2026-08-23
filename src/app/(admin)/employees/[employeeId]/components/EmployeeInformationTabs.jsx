'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardBody, Dropdown, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useBulkPagePermissions } from '@/hooks/usePermissions';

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
        'employee-personal-information': ['view'],
        'employee-nationality-information': ['view'],
        'employee-contact-information': ['view'],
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
            visible: tabsPermissionsLoading ? true : hasTabPermission('employee-personal-information', 'view'),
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
            visible: tabsPermissionsLoading ? true : hasTabPermission('employee-contact-information', 'view'),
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

    const activeTabObj = filteredTabs.find(tab => tab.key === activeTab);

    return (
        <Card className="mb-3 border shadow-sm rounded-3">
            <Card.Header className="d-flex justify-content-between align-items-center bg-transparent py-3 border-bottom border-light-subtle">
                <div className="d-flex align-items-center gap-2">
                    <div 
                        className="d-flex align-items-center justify-content-center rounded bg-primary bg-opacity-10 text-primary"
                        style={{ width: 28, height: 28 }}
                    >
                        <IconifyIcon icon={activeTabObj?.icon || 'solar:user-id-broken'} width={16} height={16} />
                    </div>
                    <span className="text-dark fw-bold fs-14 text-uppercase tracking-wider">{activeTabObj?.label || 'Information'}</span>
                </div>

                {/* Tab Selector Rich Action Dropdown */}
                {filteredTabs.length > 1 && activeTabObj && (
                    <RichActionDropdown
                        label={`Section: ${activeTabObj.label}`}
                        icon={activeTabObj.icon}
                        variant="soft-primary"
                        size="sm"
                        align="end"
                        menuWidth="240px"
                        items={filteredTabs.map(tab => ({
                            label: tab.label,
                            icon: tab.icon,
                            iconVariant: activeTab === tab.key ? 'primary' : 'secondary',
                            onClick: () => setActiveTab(tab.key)
                        }))}
                    />
                )}
            </Card.Header>
            <CardBody className="p-4">
                <div style={{ maxHeight: '550px', overflowY: 'auto', overflowX: 'hidden', paddingRight: '6px' }}>
                    {activeTabObj ? activeTabObj.content() : (
                        <Alert variant="warning" className="mb-0">
                            You do not have permission to view any details of this employee.
                        </Alert>
                    )}
                </div>
            </CardBody>
        </Card>
    );
};

export default EmployeeInformationTabs;