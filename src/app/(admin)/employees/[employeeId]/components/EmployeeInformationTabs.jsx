'use client';

import React, { useState } from 'react';
import { Card, CardBody } from 'react-bootstrap';
import CardTabs from '@/components/ui/CardTabs';

// Import tab subcomponents
import PersonalInfoTab from './PersonalInfoTab';
import ContactInfoTab from './ContactInfoTab';
import EducationTab from './EducationTab';
import ExperienceTab from './ExperienceTab';
import NationalityTab from './NationalityTab';
import BankInfoTab from './BankInfoTab';
import MedicalHistoryTab from './MedicalHistoryTab';
import PoliceCaseTab from './PoliceCaseTab';

const EmployeeInformationTabs = ({ employee, onRefresh, uiPermissions = {} }) => {
    const [activeTab, setActiveTab] = useState('personal');

    if (!employee) return null;

    const tabs = [
        { key: 'personal', label: 'Personal Info', icon: 'solar:user-broken', content: () => <PersonalInfoTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />, available: !!employee.personal_information },
        { key: 'contact', label: 'Contact Info', icon: 'solar:phone-broken', content: () => <ContactInfoTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />, available: !!employee.contact_information },
        { key: 'education', label: 'Education', icon: 'solar:book-broken', content: () => <EducationTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />, available: !!employee.educational_information },
        { key: 'experience', label: 'Experience', icon: 'solar:case-broken', content: () => <ExperienceTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />, available: !!employee.work_experience },
        { key: 'nationality', label: 'Nationality', icon: 'solar:flag-broken', content: () => <NationalityTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />, available: !!employee.nationality_information },
        { key: 'bank', label: 'Bank Info', icon: 'solar:card-broken', content: () => <BankInfoTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />, available: !!employee.bank_information },
        { key: 'medical', label: 'Medical History', icon: 'solar:medical-kit-broken', content: () => <MedicalHistoryTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />, available: !!employee.medical_history },
        { key: 'police_case', label: 'Police Case', icon: 'solar:shield-broken', content: () => <PoliceCaseTab employee={employee} onRefresh={onRefresh} uiPermissions={uiPermissions} />, available: !!employee.police_case_information }
    ];

    return (
        <Card className="mb-3">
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