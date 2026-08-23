'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardBody, Dropdown, Alert } from 'react-bootstrap';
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
    subPermissions = {}
}) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const tabParam = searchParams.get('tab');

    // Default empty maps to prevent crashes if subPermissions is undefined/partially filled
    const safeSubPerms = {
        personalInfo: subPermissions?.personalInfo || { canView: true, canUpdate: true },
        contactInfo: subPermissions?.contactInfo || { canView: true, canUpdate: true },
        educationalInfo: subPermissions?.educationalInfo || { canView: true, canCreate: true, canUpdate: true, canDelete: true },
        workExperience: subPermissions?.workExperience || { canView: true, canCreate: true, canUpdate: true, canDelete: true },
        nationalityInfo: subPermissions?.nationalityInfo || { canView: true, canUpdate: true },
        medicalHistory: subPermissions?.medicalHistory || { canView: true, canCreate: true, canUpdate: true, canDelete: true },
        policeCase: subPermissions?.policeCase || { canView: true, canCreate: true, canUpdate: true, canDelete: true },
        bankInfo: subPermissions?.bankInfo || { canView: true, canCreate: true, canUpdate: true, canDelete: true },
        workSchedule: subPermissions?.workSchedule || { canView: true, canCreate: true, canUpdate: true, canDelete: true },
        salaryStructure: subPermissions?.salaryStructure || { canView: true, canCreate: true, canUpdate: true, canDelete: true }
    };

    const tabs = [
        {
            key: 'personal_info',
            label: 'Basic Info',
            icon: 'solar:user-id-broken',
            visible: safeSubPerms.personalInfo.canView,
            content: () => (
                <BasicInfoTab
                    employee={employee}
                    onRefresh={onRefresh}
                    uiPermissions={{
                        ...uiPermissions,
                        canUpdate: safeSubPerms.personalInfo.canUpdate,
                        canAuditView: safeSubPerms.personalInfo.canAuditView,
                        canAuditViewModel: safeSubPerms.personalInfo.canAuditViewModel
                    }}
                />
            )
        },
        {
            key: 'nationality',
            label: 'Nationality & ID',
            icon: 'solar:global-broken',
            visible: safeSubPerms.nationalityInfo.canView,
            content: () => (
                <NationalityTab
                    employee={employee}
                    onRefresh={onRefresh}
                    uiPermissions={{
                        ...uiPermissions,
                        canUpdate: safeSubPerms.nationalityInfo.canUpdate,
                        canAuditView: safeSubPerms.nationalityInfo.canAuditView,
                        canAuditViewModel: safeSubPerms.nationalityInfo.canAuditViewModel
                    }}
                />
            )
        },
        {
            key: 'contact',
            label: 'Contact & Address',
            icon: 'solar:phone-broken',
            visible: safeSubPerms.contactInfo.canView,
            content: () => (
                <ContactInfoTab
                    employee={employee}
                    onRefresh={onRefresh}
                    uiPermissions={{
                        ...uiPermissions,
                        canUpdate: safeSubPerms.contactInfo.canUpdate,
                        canAuditView: safeSubPerms.contactInfo.canAuditView,
                        canAuditViewModel: safeSubPerms.contactInfo.canAuditViewModel
                    }}
                />
            )
        },
        {
            key: 'education_career',
            label: 'Education & Career',
            icon: 'solar:case-broken',
            visible: safeSubPerms.educationalInfo.canView || safeSubPerms.workExperience.canView,
            content: () => (
                <div className="d-flex flex-column gap-3">
                    {safeSubPerms.educationalInfo.canView && (
                        <EducationTab
                            employee={employee}
                            onRefresh={onRefresh}
                            uiPermissions={{
                                ...uiPermissions,
                                canView: safeSubPerms.educationalInfo.canView,
                                canCreate: safeSubPerms.educationalInfo.canCreate,
                                canUpdate: safeSubPerms.educationalInfo.canUpdate,
                                canDelete: safeSubPerms.educationalInfo.canDelete,
                                canAuditView: safeSubPerms.educationalInfo.canAuditView,
                                canAuditViewModel: safeSubPerms.educationalInfo.canAuditViewModel
                            }}
                        />
                    )}
                    {safeSubPerms.workExperience.canView && (
                        <ExperienceTab
                            employee={employee}
                            onRefresh={onRefresh}
                            uiPermissions={{
                                ...uiPermissions,
                                canView: safeSubPerms.workExperience.canView,
                                canCreate: safeSubPerms.workExperience.canCreate,
                                canUpdate: safeSubPerms.workExperience.canUpdate,
                                canDelete: safeSubPerms.workExperience.canDelete,
                                canAuditView: safeSubPerms.workExperience.canAuditView,
                                canAuditViewModel: safeSubPerms.workExperience.canAuditViewModel
                            }}
                        />
                    )}
                </div>
            )
        },
        {
            key: 'bank',
            label: 'Bank Details',
            icon: 'solar:card-broken',
            visible: safeSubPerms.bankInfo.canView,
            content: () => (
                <BankInfoTab
                    employee={employee}
                    onRefresh={onRefresh}
                    uiPermissions={{
                        ...uiPermissions,
                        canView: safeSubPerms.bankInfo.canView,
                        canCreate: safeSubPerms.bankInfo.canCreate,
                        canUpdate: safeSubPerms.bankInfo.canUpdate,
                        canDelete: safeSubPerms.bankInfo.canDelete
                    }}
                />
            )
        },
        {
            key: 'salary',
            label: 'Salary Structure',
            icon: 'solar:dollar-broken',
            visible: safeSubPerms.salaryStructure.canView,
            content: () => (
                <SalaryStructureCard
                    employee={employee}
                    salaryStructureData={salaryStructureData}
                    loading={salaryStructureLoading}
                    onRefresh={onRefresh}
                    uiPermissions={{
                        ...uiPermissions,
                        canView: safeSubPerms.salaryStructure.canView,
                        canCreate: safeSubPerms.salaryStructure.canCreate,
                        canUpdate: safeSubPerms.salaryStructure.canUpdate,
                        canDelete: safeSubPerms.salaryStructure.canDelete
                    }}
                />
            )
        },
        {
            key: 'schedule',
            label: 'Work Schedule',
            icon: 'solar:clock-circle-broken',
            visible: safeSubPerms.workSchedule.canView,
            content: () => (
                <EmployeeWorkSchedule
                    employeeId={employee.employee_id}
                    scheduleData={workScheduleData}
                    hasSchedule={hasSchedule}
                    onRefresh={onRefresh}
                    uiPermissions={{
                        ...uiPermissions,
                        canView: safeSubPerms.workSchedule.canView,
                        canCreate: safeSubPerms.workSchedule.canCreate,
                        canUpdate: safeSubPerms.workSchedule.canUpdate,
                        canDelete: safeSubPerms.workSchedule.canDelete
                    }}
                />
            )
        },
        {
            key: 'documents',
            label: 'Documents',
            icon: 'solar:document-broken',
            visible: true,
            content: () => <EmployeeDocuments employee={employee} />
        },
        {
            key: 'compliance_health',
            label: 'Compliance & Health',
            icon: 'solar:shield-broken',
            visible: safeSubPerms.medicalHistory.canView || safeSubPerms.policeCase.canView,
            content: () => (
                <div className="d-flex flex-column gap-3">
                    {safeSubPerms.medicalHistory.canView && (
                        <MedicalHistoryTab
                            employee={employee}
                            onRefresh={onRefresh}
                            uiPermissions={{
                                ...uiPermissions,
                                canView: safeSubPerms.medicalHistory.canView,
                                canCreate: safeSubPerms.medicalHistory.canCreate,
                                canUpdate: safeSubPerms.medicalHistory.canUpdate,
                                canDelete: safeSubPerms.medicalHistory.canDelete
                            }}
                        />
                    )}
                    {safeSubPerms.policeCase.canView && (
                        <PoliceCaseTab
                            employee={employee}
                            onRefresh={onRefresh}
                            uiPermissions={{
                                ...uiPermissions,
                                canView: safeSubPerms.policeCase.canView,
                                canCreate: safeSubPerms.policeCase.canCreate,
                                canUpdate: safeSubPerms.policeCase.canUpdate,
                                canDelete: safeSubPerms.policeCase.canDelete
                            }}
                        />
                    )}
                </div>
            )
        }
    ];

    const filteredTabs = tabs.filter(tab => tab.visible !== false);

    const isCurrentTabValid = filteredTabs.some(tab => tab.key === tabParam);
    const activeTab = isCurrentTabValid ? (tabParam || 'personal_info') : (filteredTabs[0]?.key || '');

    const setActiveTab = (tabKey) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('tab', tabKey);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    };

    if (!employee) return null;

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
                        <Alert variant="warning">
                            You do not have permission to view any details of this employee.
                        </Alert>
                    )}
                </div>
            </CardBody>
        </Card>
    );
};

export default EmployeeInformationTabs;