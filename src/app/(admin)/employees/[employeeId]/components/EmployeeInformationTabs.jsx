'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardBody, Dropdown, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useFeaturePermissions } from '@/core';
import { useLayoutContext } from '@/context/useLayoutContext';

// Import subcomponents
import BasicInfoTab from './BasicInfoTab';
import ContactInfoTab from './ContactInfoTab';
import EducationTab from './EducationTab';
import ExperienceTab from './ExperienceTab';
import NationalityTab from './NationalityTab';
import BankInfoTab from './BankInfoTab';
import { guideAnchor } from '@/guidance/anchor';

// Literal strings so the guide anchor check can find them in the source.
const TAB_ANCHORS = {
    personal_info: 'employee/detail.tab.personal_info',
    nationality: 'employee/detail.tab.nationality',
    contact: 'employee/detail.tab.contact',
    education_career: 'employee/detail.tab.education_career',
    bank: 'employee/detail.tab.bank',
    salary: 'employee/detail.tab.salary',
    schedule: 'employee/detail.tab.schedule',
    compliance_health: 'employee/detail.tab.compliance_health',
    reporting: 'employee/detail.tab.reporting',
};
import MedicalHistoryTab from './MedicalHistoryTab';
import PoliceCaseTab from './PoliceCaseTab';
import SalaryStructureCard from './SalaryStructureCard';
import EmployeeWorkSchedule from './EmployeeWorkSchedule';
import ReportingTab from './ReportingTab';

const EmployeeInformationTabs = ({
    employee,
    salaryStructureData,
    salaryStructureLoading,
    sectionLoading = false,
    sectionError = null,
    onRetrySection,
    workScheduleData,
    hasSchedule,
    onRefresh,
    uiPermissions = {}
}) => {
    const router = useRouter();
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const tabParam = searchParams.get('tab');

    const { loading: tabsPermissionsLoading, can } = useFeaturePermissions('employee', ['view']);

    const canViewTabs = tabsPermissionsLoading ? true : (can.view || uiPermissions?.canView !== false);

    const tabs = [
        {
            key: 'personal_info',
            label: 'Basic Info',
            icon: 'solar:user-id-broken',
            visible: canViewTabs,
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
            visible: canViewTabs,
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
            visible: canViewTabs,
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
            visible: canViewTabs,
            content: () => (
                <div className="d-flex flex-column gap-3">
                    <EducationTab
                        employee={employee}
                        onRefresh={onRefresh}
                    />
                    <ExperienceTab
                        employee={employee}
                        onRefresh={onRefresh}
                    />
                </div>
            )
        },
        {
            key: 'bank',
            label: 'Bank Details',
            icon: 'solar:card-broken',
            visible: canViewTabs,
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
            visible: canViewTabs,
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
            visible: canViewTabs,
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
            visible: canViewTabs,
            content: () => (
                <div className="d-flex flex-column gap-3">
                    <MedicalHistoryTab
                        employee={employee}
                        onRefresh={onRefresh}
                    />
                    <PoliceCaseTab
                        employee={employee}
                        onRefresh={onRefresh}
                    />
                </div>
            )
        },
        {
            key: 'reporting',
            label: 'Reporting',
            icon: 'solar:users-group-rounded-broken',
            // Gated on `employee-hierarchy`, not `employee`: seeing someone's
            // record does not imply seeing the org structure around them. The tab
            // checks the permission itself and renders an access notice, so the
            // gate lives in one place rather than being duplicated here.
            visible: canViewTabs,
            content: () => (
                <ReportingTab employee={employee} />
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
        <div
            className="h-100 d-flex flex-column"
            {...guideAnchor('employee/detail.tabs')}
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
                    <div className="flex-shrink-0 ms-auto ms-sm-0" {...guideAnchor('employee/detail.switch-section')}>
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
                <div className="flex-grow-1" {...guideAnchor(TAB_ANCHORS[activeTab])} style={{ maxHeight: '650px', overflowY: 'auto', overflowX: 'hidden', paddingRight: '4px' }}>
                    {!activeTabObj ? (
                        <Alert variant="warning" className="mb-0">
                            You do not have permission to view any details of this employee.
                        </Alert>
                    ) : sectionLoading && activeTab !== 'reporting' ? (
                        <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted">
                            <div className="spinner-border spinner-border-sm me-2 text-primary mb-2" role="status" />
                            <span className="fs-13">Loading {activeTabObj.label}...</span>
                        </div>
                    ) : sectionError && activeTab !== 'reporting' ? (
                        <Alert variant="danger" className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-0">
                            <div>
                                <strong>Failed to load {activeTabObj.label}:</strong> {sectionError}
                            </div>
                            {typeof onRetrySection === 'function' && (
                                <AppButton
                                    size="sm"
                                    variant="outline-danger"
                                    icon="solar:refresh-broken"
                                    onClick={onRetrySection}
                                >
                                    Retry
                                </AppButton>
                            )}
                        </Alert>
                    ) : (
                        activeTabObj.content()
                    )}
                </div>
            </div>
        </div>
    );
};

export default EmployeeInformationTabs;