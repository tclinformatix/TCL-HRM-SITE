'use client';

import React from 'react';
import { Card, CardBody, Col, Row, ProgressBar } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const EmployeeStatsCards = ({ employee, completionStats }) => {
    if (!employee) return null;

    const calculateYearsOfService = () => {
        if (!employee.employee_joining_date) return 0;
        const joiningDate = new Date(employee.employee_joining_date);
        const today = new Date();
        let years = today.getFullYear() - joiningDate.getFullYear();
        const monthsDiff = today.getMonth() - joiningDate.getMonth();
        const daysDiff = today.getDate() - joiningDate.getDate();
        if (monthsDiff < 0 || (monthsDiff === 0 && daysDiff < 0)) {
            years--;
        }
        return Math.max(0, years);
    };

    const calculateMonthsOfService = () => {
        if (!employee.employee_joining_date) return 0;
        const joiningDate = new Date(employee.employee_joining_date);
        const today = new Date();
        const yearsDiff = today.getFullYear() - joiningDate.getFullYear();
        const monthsDiff = today.getMonth() - joiningDate.getMonth();
        const daysDiff = today.getDate() - joiningDate.getDate();
        let totalMonths = yearsDiff * 12 + monthsDiff;
        if (daysDiff < 0) {
            totalMonths--;
        }
        return Math.max(0, totalMonths);
    };

    const calculateDocumentsCount = () => {
        let count = 0;
        if (employee.educational_information) {
            const eduInfo = employee.educational_information;
            [
                'employee_psc_certificate',
                'employee_jsc_certificate',
                'employee_ssc_certificate',
                'employee_hsc_certificate',
                'employee_diploma_certificate',
                'employee_bachelor_certificate',
                'employee_master_certificate',
                'employee_phd_certificate'
            ].forEach(cert => {
                if (eduInfo[cert]) count++;
            });
        }
        if (employee.nationality_information) {
            const natInfo = employee.nationality_information;
            [
                'employee_national_id_scanned_copy',
                'employee_passport_scanned_copy',
                'employee_other_nationality_document'
            ].forEach(doc => {
                if (natInfo[doc]) count++;
            });
        }
        if (employee.work_experience?.employee_previous_organization_experience_certificate) {
            count++;
        }
        return count;
    };

    const yearsOfService = calculateYearsOfService();
    const monthsOfService = calculateMonthsOfService();
    const documentsCount = calculateDocumentsCount();
    const profileCompletion = completionStats?.completionPercentage || 0;

    const getServiceDisplay = () => {
        if (yearsOfService >= 1) {
            return `${yearsOfService} Year${yearsOfService !== 1 ? 's' : ''}`;
        }
        return `${monthsOfService} Month${monthsOfService !== 1 ? 's' : ''}`;
    };

    const stats = [
        {
            title: 'Years of Service',
            label: 'Experience',
            value: getServiceDisplay(),
            subtitle: employee.employee_joining_date ? `Joined: ${new Date(employee.employee_joining_date).toLocaleDateString()}` : 'No joining date set',
            icon: 'solar:calendar-broken',
            theme: 'primary'
        },
        {
            title: 'Profile Completion',
            label: 'Completion Progress',
            value: `${profileCompletion}%`,
            subtitle: profileCompletion >= 80 ? 'Profile Complete' : 'Profile Incomplete',
            icon: 'solar:user-check-broken',
            progress: profileCompletion,
            theme: 'success'
        },
        {
            title: 'Uploaded Documents',
            label: 'Active Verification Docs',
            value: `${documentsCount} File${documentsCount !== 1 ? 's' : ''}`,
            subtitle: documentsCount > 0 ? 'Verified and active' : 'No uploads found',
            icon: 'solar:documents-broken',
            theme: 'warning'
        }
    ];

    return (
        <Row className="mb-4">
            {stats.map((stat, idx) => (
                <Col lg={4} key={idx}>
                    <Card className="border shadow-sm h-100 rounded-3 mb-0">
                        <CardBody className="p-3">
                            <div className="d-flex align-items-center justify-content-between mb-3">
                                <div>
                                    <span className="text-muted fs-11 fw-bold text-uppercase tracking-wider">{stat.label}</span>
                                    <h4 className="mb-0 fw-bold mt-1 text-dark fs-20">{stat.value}</h4>
                                </div>
                                <div className="avatar rounded-circle flex-centered" style={{ width: 42, height: 42, backgroundColor: stat.theme === 'primary' ? 'rgba(59, 130, 246, 0.1)' : stat.theme === 'success' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(234, 179, 8, 0.1)' }}>
                                    <IconifyIcon icon={stat.icon} width={22} height={22} className={`text-${stat.theme}`} />
                                </div>
                            </div>

                            {stat.progress !== undefined ? (
                                <ProgressBar
                                    style={{ height: 6 }}
                                    variant="success"
                                    className="mb-2"
                                    now={stat.progress}
                                />
                            ) : (
                                <div style={{ height: 6 }} className="mb-2" />
                            )}

                            <div className="d-flex justify-content-between align-items-center">
                                <small className="text-muted fs-11">{stat.title}</small>
                                <span className={`badge bg-${stat.theme} bg-opacity-10 text-${stat.theme} fs-10 px-2 py-0.5 rounded`}>
                                    {stat.subtitle}
                                </span>
                            </div>
                        </CardBody>
                    </Card>
                </Col>
            ))}
        </Row>
    );
};

export default EmployeeStatsCards;