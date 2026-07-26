import React from 'react';
import { Row, Col, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const formatCurrency = (amount) => {
    if (amount === undefined || amount === null || amount === '') return '৳0.00';
    return `৳${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const SalaryAdvanceStatistics = ({ statistics }) => {
    if (!statistics || Object.keys(statistics).length === 0) return null;

    return (
        <Row className="mb-4">
            <Col md={3} sm={6} className="mb-3 mb-md-0">
                <Card className="border-0 bg-primary bg-opacity-10">
                    <CardBody className="text-center p-3">
                        <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-24 mb-2" />
                        <h4 className="mb-1 text-primary">{statistics.total_advances || 0}</h4>
                        <p className="text-muted mb-0 fs-12">Total Advances</p>
                    </CardBody>
                </Card>
            </Col>
            <Col md={3} sm={6} className="mb-3 mb-md-0">
                <Card className="border-0 bg-warning bg-opacity-10">
                    <CardBody className="text-center p-3">
                        <IconifyIcon icon="solar:clock-circle-broken" className="text-warning fs-24 mb-2" />
                        <h4 className="mb-1 text-warning">{statistics.status_breakdown?.pending || 0}</h4>
                        <p className="text-muted mb-0 fs-12">Pending Approval</p>
                    </CardBody>
                </Card>
            </Col>
            <Col md={3} sm={6} className="mb-3 mb-md-0">
                <Card className="border-0 bg-success bg-opacity-10">
                    <CardBody className="text-center p-3">
                        <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-success fs-24 mb-2" />
                        <h4 className="mb-1 text-success">{formatCurrency(statistics.financial_summary?.total_advance_amount || 0)}</h4>
                        <p className="text-muted mb-0 fs-12">Total Amount</p>
                    </CardBody>
                </Card>
            </Col>
            <Col md={3} sm={6} className="mb-3 mb-md-0">
                <Card className="border-0 bg-info bg-opacity-10">
                    <CardBody className="text-center p-3">
                        <IconifyIcon icon="solar:wallet-broken" className="text-info fs-24 mb-2" />
                        <h4 className="mb-1 text-info">{formatCurrency(statistics.financial_summary?.total_outstanding || 0)}</h4>
                        <p className="text-muted mb-0 fs-12">Outstanding</p>
                    </CardBody>
                </Card>
            </Col>
        </Row>
    );
};

export default SalaryAdvanceStatistics;
