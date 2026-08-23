'use client';

import React, { useState } from 'react';
import { Card, CardBody } from 'react-bootstrap';
import CardTabs from '@/components/ui/CardTabs';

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

    return (
        <Card className="mb-3 border-0 shadow-sm">
            <CardTabs
                tabs={tabs.map(tab => ({
                    eventKey: tab.key,
                    label: tab.label,
                    icon: tab.icon
                }))}
                activeKey={activeTab}
                onSelect={setActiveTab}
            />
            <CardBody>
                {tabs.find(tab => tab.key === activeTab)?.content()}
            </CardBody>
        </Card>
    );
};

export default EmployeeInformationTabs;