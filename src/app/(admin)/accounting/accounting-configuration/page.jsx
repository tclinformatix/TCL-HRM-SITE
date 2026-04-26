'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Card, CardBody, CardHeader, Col, Row, Alert, Nav, Spinner, Form
} from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { accountingUtilityApi } from './utils/accountingConfigApi';

// Import tab components
import AccountingConfigTab from './components/AccountingConfigTab';
import CurrencyTab from './components/CurrencyTab';
import FxRateTab from './components/FxRateTab';
import FiscalYearTab from './components/FiscalYearTab';
import FiscalPeriodTab from './components/FiscalPeriodTab';

const AccountingConfigPage = () => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        isSuperUser
    } = usePagePermissions('accounting-configuration', ['view', 'audit-view-model', 'audit-view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canAuditViewModel: hasPermission('audit-view-model'),
        canAuditView: hasPermission('audit-view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // State Management
    const [activeTab, setActiveTab] = useState('config');
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [loadingUtils, setLoadingUtils] = useState(true);

    // Helper function to show alerts
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    // Fetch utility data (companies)
    const fetchUtilities = async () => {
        try {
            setLoadingUtils(true);
            const data = await accountingUtilityApi.getUtils();
            setCompanies(data.companies || []);

            // URL as source of truth
            const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');

            if (urlCompanyId) {
                setSelectedCompany(urlCompanyId);
            } else if (data.companies && data.companies.length > 0) {
                const firstCompanyId = data.companies[0].id.toString();
                setSelectedCompany(firstCompanyId);

                // Sync URL
                const params = new URLSearchParams(searchParams.toString());
                params.set('company', firstCompanyId);
                router.replace(`${pathname}?${params.toString()}`);
            }
        } catch (error) {
            showAlert(`Failed to load companies: ${error.message}`, 'danger');
        } finally {
            setLoadingUtils(false);
        }
    };

    useEffect(() => {
        if (uiPermissions.canView) {
            fetchUtilities();
        }
    }, [uiPermissions.canView]);

    // Permission loading check
    if (permissionsLoading || loadingUtils) {
        return (
            <>
                <PageTitle subName="Accounting" title="Accounting Configuration" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">
                                    {permissionsLoading ? 'Checking permissions...' : 'Loading companies...'}
                                </p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    // No companies available
    if (companies.length === 0) {
        return (
            <PageAccessGuard featureName="accounting-configuration" requiredAction="view">
                <>
                    <PageTitle subName="Accounting" title="Accounting Configuration" />
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Companies Available</h5>
                                    <p className="text-muted">
                                        Please create a company first to configure accounting settings.
                                    </p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </>
            </PageAccessGuard>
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

                {/* Company Selector */}
                <Row className="mb-3">
                    <Col xl={12}>
                        <Card>
                            <CardBody>
                                <Row className="align-items-center">
                                    <Col md={3}>
                                        <label className="form-label fw-semibold mb-0">
                                            <IconifyIcon icon="solar:buildings-2-broken" className="me-2" />
                                            Select Company
                                        </label>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Select
                                            value={selectedCompany}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                setSelectedCompany(value);

                                                // Sync URL
                                                const params = new URLSearchParams(searchParams.toString());
                                                if (value) params.set('company', value);
                                                else params.delete('company');
                                                router.replace(`${pathname}?${params.toString()}`);
                                            }}
                                            className="form-select-lg"
                                        >
                                            <option value="">-- Select a Company --</option>
                                            {companies.map((company) => (
                                                <option key={company.id} value={company.id}>
                                                    {company.company_name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Main Content */}
                {selectedCompany ? (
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
                                            companyId={selectedCompany}
                                        />
                                    )}
                                    {activeTab === 'currency' && (
                                        <CurrencyTab
                                            uiPermissions={uiPermissions}
                                            showAlert={showAlert}
                                            companyId={selectedCompany}
                                        />
                                    )}
                                    {activeTab === 'fxrate' && (
                                        <FxRateTab
                                            uiPermissions={uiPermissions}
                                            showAlert={showAlert}
                                            companyId={selectedCompany}
                                        />
                                    )}
                                    {activeTab === 'fiscalyear' && (
                                        <FiscalYearTab
                                            uiPermissions={uiPermissions}
                                            showAlert={showAlert}
                                            companyId={selectedCompany}
                                        />
                                    )}
                                    {activeTab === 'fiscalperiod' && (
                                        <FiscalPeriodTab
                                            uiPermissions={uiPermissions}
                                            showAlert={showAlert}
                                            companyId={selectedCompany}
                                        />
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                ) : (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">Please Select a Company</h5>
                                    <p className="text-muted">
                                        Select a company from the dropdown above to view and manage accounting configurations.
                                    </p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}
            </>
        </PageAccessGuard>
    );
};

export default AccountingConfigPage;