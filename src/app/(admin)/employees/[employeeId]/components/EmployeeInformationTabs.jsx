'use client';

import React, { useState } from 'react';
import { Card, CardBody, Dropdown } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';

// Import subcomponents
import PersonalInfoTab from './PersonalInfoTab';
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
    uiPermissions = {}
}) => {
    const [activeTab, setActiveTab] = useState('personal_info');

    if (!employee) return null;

    const tabs = [
        {
            key: 'personal_info',
            label: 'Personal Details',
            icon: 'solar:user-id-broken',
            content: () => <PersonalInfoTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />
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
                <div className="d-flex flex-column gap-4">
                    <EducationTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />
                    <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />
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
                    employeeBasicId={employee.id}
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
                <div className="d-flex flex-column gap-4">
                    <MedicalHistoryTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />
                    <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />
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

                {/* Tab Selector Dropdown */}
                <Dropdown onSelect={setActiveTab} align="end">
                    <Dropdown.Toggle as={AppButton} variant="soft-primary" size="sm" className="d-flex align-items-center gap-1.5 fw-semibold px-3 py-2">
                        <IconifyIcon icon="solar:menu-dots-bold" width={16} height={16} />
                        Select Tab
                    </Dropdown.Toggle>
                    <Dropdown.Menu className="shadow border-0 py-1" style={{ zIndex: 1050, minWidth: '220px' }}>
                        {tabs.map(tab => (
                            <Dropdown.Item 
                                key={tab.key} 
                                eventKey={tab.key}
                                active={activeTab === tab.key}
                                className="fs-13 py-2 d-flex align-items-center gap-2.5"
                            >
                                <IconifyIcon 
                                    icon={tab.icon} 
                                    className={activeTab === tab.key ? 'text-white' : 'text-primary'} 
                                    width={16} 
                                    height={16} 
                                />
                                {tab.label}
                            </Dropdown.Item>
                        ))}
                    </Dropdown.Menu>
                </Dropdown>
            </Card.Header>
            <CardBody className="p-4">
                {activeTabObj.content()}
            </CardBody>
        </Card>
    );
};

export default EmployeeInformationTabs;