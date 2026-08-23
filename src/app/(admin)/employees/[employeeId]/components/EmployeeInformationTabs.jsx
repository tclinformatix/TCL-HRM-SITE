'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardBody, Dropdown } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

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
import EmployeeDocuments from './EmployeeDocuments';

const EmployeeInformationTabs = ({
    employee,
    salaryStructureData,
    salaryStructureLoading,
    workScheduleData,
    hasSchedule,
    onRefresh,
    uiPermissions = {},
    companies = [],
    departments = [],
    designations = [],
    locations = []
}) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const tabParam = searchParams.get('tab');

    const [activeTab, setActiveTabState] = useState(tabParam || 'personal_info');

    useEffect(() => {
        if (tabParam && tabParam !== activeTab) {
            setActiveTabState(tabParam);
        }
    }, [tabParam, activeTab]);

    const setActiveTab = (tabKey) => {
        setActiveTabState(tabKey);
        const params = new URLSearchParams(searchParams.toString());
        params.set('tab', tabKey);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    };

    if (!employee) return null;

    const tabs = [
        {
            key: 'personal_info',
            label: 'Basic Info',
            icon: 'solar:user-id-broken',
            content: () => (
                <BasicInfoTab
                    employee={employee}
                    onRefresh={onRefresh}
                    uiPermissions={uiPermissions}
                    companies={companies}
                    departments={departments}
                    designations={designations}
                    locations={locations}
                />
            )
        },
        {
            key: 'nationality',
            label: 'Nationality & ID',
            icon: 'solar:global-broken',
            content: () => <NationalityTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />
        },
        {
            key: 'contact',
            label: 'Contact & Address',
            icon: 'solar:phone-broken',
            content: () => <ContactInfoTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />
        },
        {
            key: 'education_career',
            label: 'Education & Career',
            icon: 'solar:case-broken',
            content: () => (
                <div className="d-flex flex-column gap-3">
                    <EducationTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />
                    <ExperienceTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />
                </div>
            )
        },
        {
            key: 'bank',
            label: 'Bank Details',
            icon: 'solar:card-broken',
            content: () => <BankInfoTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />
        },
        {
            key: 'salary',
            label: 'Salary Structure',
            icon: 'solar:dollar-broken',
            content: () => (
                <SalaryStructureCard
                    employee={employee}
                    salaryStructureData={salaryStructureData}
                    loading={salaryStructureLoading}
                    onRefresh={onRefresh}
                    uiPermissions={uiPermissions}
                />
            )
        },
        {
            key: 'schedule',
            label: 'Work Schedule',
            icon: 'solar:clock-circle-broken',
            content: () => (
                <EmployeeWorkSchedule
                    employeeId={employee.employee_id}
                    scheduleData={workScheduleData}
                    hasSchedule={hasSchedule}
                    onRefresh={onRefresh}
                    uiPermissions={uiPermissions}
                />
            )
        },
        {
            key: 'documents',
            label: 'Documents',
            icon: 'solar:document-broken',
            content: () => <EmployeeDocuments employee={employee} />
        },
        {
            key: 'compliance_health',
            label: 'Compliance & Health',
            icon: 'solar:shield-broken',
            content: () => (
                <div className="d-flex flex-column gap-3">
                    <MedicalHistoryTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />
                    <PoliceCaseTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />
                </div>
            )
        }
    ];

    const activeTabObj = tabs.find(tab => tab.key === activeTab) || tabs[0];

    return (
        <Card className="mb-3 border shadow-sm rounded-3">
            <Card.Header className="d-flex justify-content-between align-items-center bg-transparent py-3 border-bottom border-light-subtle">
                <div className="d-flex align-items-center gap-2">
                    <div 
                        className="d-flex align-items-center justify-content-center rounded bg-primary bg-opacity-10 text-primary"
                        style={{ width: 28, height: 28 }}
                    >
                        <IconifyIcon icon={activeTabObj.icon} width={16} height={16} />
                    </div>
                    <span className="text-dark fw-bold fs-14 text-uppercase tracking-wider">{activeTabObj.label}</span>
                </div>

                {/* Tab Selector Rich Action Dropdown */}
                <RichActionDropdown
                    label={activeTabObj.label}
                    icon={activeTabObj.icon}
                    variant="soft-primary"
                    size="sm"
                    align="end"
                    menuWidth="240px"
                    items={tabs.map(tab => ({
                        label: tab.label,
                        icon: tab.icon,
                        iconVariant: activeTab === tab.key ? 'primary' : 'secondary',
                        onClick: () => setActiveTab(tab.key)
                    }))}
                />
            </Card.Header>
            <CardBody className="p-4">
                <div style={{ maxHeight: '550px', overflowY: 'auto', overflowX: 'hidden', paddingRight: '6px' }}>
                    {activeTabObj.content()}
                </div>
            </CardBody>
        </Card>
    );
};

export default EmployeeInformationTabs;