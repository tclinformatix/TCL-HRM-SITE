'use client';

import React from 'react';
import { Card, CardBody } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const SalaryAdvanceReportSelectionModal = ({
    show,
    onHide,
    selectedCompany = '',
    companies = [],
    onSelectReportType,
}) => {
    const companyName = companies.find((c) => c && c.id && c.id.toString() === selectedCompany?.toString())?.name || 'Selected Company';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Select Salary Advance Report Type"
            size="lg"
            showSubmit={false}
            cancelLabel="Close"
            centered={true}
        >
            <div className="d-flex align-items-center gap-3 p-3 bg-light rounded-3 mb-4 border border-opacity-10">
                <div className="avatar-md bg-soft-primary text-primary rounded-circle d-flex align-items-center justify-content-center p-2 flex-shrink-0" style={{ width: '56px', height: '56px' }}>
                    <IconifyIcon icon="solar:buildings-broken" className="fs-32" />
                </div>
                <div className="text-start">
                    <h5 className="fw-bold mb-1 text-dark">{companyName}</h5>
                    <div className="d-flex flex-wrap gap-2 align-items-center">
                        <span className="badge bg-soft-secondary text-secondary fw-semibold fs-11">Company ID: {selectedCompany}</span>
                    </div>
                </div>
            </div>

            <div className="text-center mb-3">
                <p className="text-muted small">Choose the type of salary advance report you want to export</p>
            </div>

            <div className="row g-3 justify-content-center">
                {/* Company-wise Report Card */}
                <div className="col-md-4">
                    <Card
                        className="h-100 cursor-pointer border-2 hover-card border-light shadow-sm"
                        onClick={() => onSelectReportType('company')}
                        style={{ 
                            cursor: 'pointer', 
                            transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.classList.remove('border-light');
                            e.currentTarget.classList.add('border-primary');
                            e.currentTarget.style.transform = 'translateY(-4px)';
                            e.currentTarget.style.boxShadow = '0 8px 24px rgba(13, 110, 253, 0.12)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.classList.remove('border-primary');
                            e.currentTarget.classList.add('border-light');
                            e.currentTarget.style.transform = 'none';
                            e.currentTarget.style.boxShadow = 'none';
                        }}
                    >
                        <CardBody className="text-center p-3 d-flex flex-column align-items-center">
                            <div className="avatar-md bg-soft-primary text-primary rounded-circle d-flex align-items-center justify-content-center mb-3" style={{ width: '50px', height: '50px' }}>
                                <IconifyIcon icon="solar:buildings-broken" className="fs-24" />
                            </div>
                            <h6 className="mb-2 fw-bold text-dark">Company-wise Report</h6>
                            <p className="text-muted small mb-0 flex-grow-1 text-center" style={{ fontSize: '11px', lineHeight: '1.4' }}>
                                Export salary advance details for the entire company.
                            </p>
                        </CardBody>
                    </Card>
                </div>

                {/* Pay-period-wise Card */}
                <div className="col-md-4">
                    <Card
                        className="h-100 cursor-pointer border-2 hover-card border-light shadow-sm"
                        onClick={() => onSelectReportType('pay-period')}
                        style={{ 
                            cursor: 'pointer', 
                            transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.classList.remove('border-light');
                            e.currentTarget.classList.add('border-success');
                            e.currentTarget.style.transform = 'translateY(-4px)';
                            e.currentTarget.style.boxShadow = '0 8px 24px rgba(25, 135, 84, 0.12)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.classList.remove('border-success');
                            e.currentTarget.classList.add('border-light');
                            e.currentTarget.style.transform = 'none';
                            e.currentTarget.style.boxShadow = 'none';
                        }}
                    >
                        <CardBody className="text-center p-3 d-flex flex-column align-items-center">
                            <div className="avatar-md bg-soft-success text-success rounded-circle d-flex align-items-center justify-content-center mb-3" style={{ width: '50px', height: '50px' }}>
                                <IconifyIcon icon="solar:calendar-broken" className="fs-24" />
                            </div>
                            <h6 className="mb-2 fw-bold text-dark">Pay-period-wise</h6>
                            <p className="text-muted small mb-0 flex-grow-1 text-center" style={{ fontSize: '11px', lineHeight: '1.4' }}>
                                Export salary advance reports filtered by a specific payroll period.
                            </p>
                        </CardBody>
                    </Card>
                </div>

                {/* Employee-wise Card */}
                <div className="col-md-4">
                    <Card
                        className="h-100 cursor-pointer border-2 hover-card border-light shadow-sm"
                        onClick={() => onSelectReportType('employee')}
                        style={{ 
                            cursor: 'pointer', 
                            transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.classList.remove('border-light');
                            e.currentTarget.classList.add('border-warning');
                            e.currentTarget.style.transform = 'translateY(-4px)';
                            e.currentTarget.style.boxShadow = '0 8px 24px rgba(255, 193, 7, 0.12)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.classList.remove('border-warning');
                            e.currentTarget.classList.add('border-light');
                            e.currentTarget.style.transform = 'none';
                            e.currentTarget.style.boxShadow = 'none';
                        }}
                    >
                        <CardBody className="text-center p-3 d-flex flex-column align-items-center">
                            <div className="avatar-md bg-soft-warning text-warning rounded-circle d-flex align-items-center justify-content-center mb-3" style={{ width: '50px', height: '50px' }}>
                                <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-24" />
                            </div>
                            <h6 className="mb-2 fw-bold text-dark">Employee-wise</h6>
                            <p className="text-muted small mb-0 flex-grow-1 text-center" style={{ fontSize: '11px', lineHeight: '1.4' }}>
                                Export salary advance history and repayment breakdown for a single employee.
                            </p>
                        </CardBody>
                    </Card>
                </div>
            </div>
        </AppModal>
    );
};

export default SalaryAdvanceReportSelectionModal;
