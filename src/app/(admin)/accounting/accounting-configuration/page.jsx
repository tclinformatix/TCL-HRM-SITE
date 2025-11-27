'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Card, CardBody, CardHeader, Col, Row, Alert, Nav, Spinner
} from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

// Import tab components
import AccountingConfigTab from './components/AccountingConfigTab';
import CurrencyTab from './components/CurrencyTab';
import FxRateTab from './components/FxRateTab';
import FiscalYearTab from './components/FiscalYearTab';
import FiscalPeriodTab from './components/FiscalPeriodTab';

const AccountingConfigPage = () => {
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        isSuperUser
    } = usePagePermissions('accounting-configuration', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // State Management
    const [activeTab, setActiveTab] = useState('config');
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper function to show alerts
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    // Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Accounting" title="Accounting Configuration" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Checking permissions...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="accounting-configuration" requiredAction="view">
            <>
                <PageTitle subName="Accounting" title="Accounting Configuration" />

                {/* Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <Nav variant="tabs">
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'config'}
                                            onClick={() => setActiveTab('config')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:settings-broken" className="me-1" />
                                            Configuration
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'currency'}
                                            onClick={() => setActiveTab('currency')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:dollar-broken" className="me-1" />
                                            Currency
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'fxrate'}
                                            onClick={() => setActiveTab('fxrate')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:card-transfer-broken" className="me-1" />
                                            FX Rates
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'fiscalyear'}
                                            onClick={() => setActiveTab('fiscalyear')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                            Fiscal Year
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'fiscalperiod'}
                                            onClick={() => setActiveTab('fiscalperiod')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:calendar-date-broken" className="me-1" />
                                            Fiscal Period
                                        </Nav.Link>
                                    </Nav.Item>
                                </Nav>
                            </CardHeader>

                            <CardBody className="p-0">
                                {/* Render active tab */}
                                {activeTab === 'config' && (
                                    <AccountingConfigTab 
                                        uiPermissions={uiPermissions} 
                                        showAlert={showAlert} 
                                    />
                                )}
                                {activeTab === 'currency' && (
                                    <CurrencyTab 
                                        uiPermissions={uiPermissions} 
                                        showAlert={showAlert} 
                                    />
                                )}
                                {activeTab === 'fxrate' && (
                                    <FxRateTab 
                                        uiPermissions={uiPermissions} 
                                        showAlert={showAlert} 
                                    />
                                )}
                                {activeTab === 'fiscalyear' && (
                                    <FiscalYearTab 
                                        uiPermissions={uiPermissions} 
                                        showAlert={showAlert} 
                                    />
                                )}
                                {activeTab === 'fiscalperiod' && (
                                    <FiscalPeriodTab 
                                        uiPermissions={uiPermissions} 
                                        showAlert={showAlert} 
                                    />
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    );
};

export default AccountingConfigPage;