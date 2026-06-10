'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, Col, Row, Alert, Spinner, Form } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

import { accountingUtilityApi } from './utils/accountingConfigApi';
import { useSetupStatus } from './hooks/useSetupStatus';
import { getStepByKey } from './config/steps';
import SetupOverview from './components/SetupOverview';
import ConfigPanel from './shared/ConfigPanel';

const AccountingConfigPage = () => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
        'accounting-configuration',
        ['view', 'audit-view-model', 'audit-view', 'create', 'update', 'delete']
    );

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canAuditViewModel: hasPermission('audit-view-model'),
        canAuditView: hasPermission('audit-view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [loadingUtils, setLoadingUtils] = useState(true);

    const activeStepKey = searchParams.get('step');
    const activeStep = activeStepKey ? getStepByKey(activeStepKey) : null;

    const { statuses, loading: statusLoading, refresh, doneCount, totalRequired } =
        useSetupStatus(selectedCompany);

    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const updateQuery = (mutate) => {
        const params = new URLSearchParams(searchParams.toString());
        mutate(params);
        router.replace(`${pathname}?${params.toString()}`);
    };

    const fetchUtilities = async () => {
        try {
            setLoadingUtils(true);
            const data = await accountingUtilityApi.getUtils();
            setCompanies(data.companies || []);

            const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
            if (urlCompanyId) {
                setSelectedCompany(urlCompanyId);
            } else if (data.companies && data.companies.length > 0) {
                const firstCompanyId = data.companies[0].id.toString();
                setSelectedCompany(firstCompanyId);
                updateQuery((p) => p.set('company', firstCompanyId));
            }
        } catch (error) {
            showAlert(`Failed to load companies: ${error.message}`, 'danger');
        } finally {
            setLoadingUtils(false);
        }
    };

    useEffect(() => {
        if (uiPermissions.canView) fetchUtilities();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uiPermissions.canView]);

    // A deep-link to an external (standalone-module) step should open that module,
    // not try to render it inside the hub.
    useEffect(() => {
        if (activeStep?.external && activeStep.href) {
            const q = selectedCompany ? `?company=${selectedCompany}` : '';
            router.replace(`${activeStep.href}${q}`);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeStepKey, selectedCompany]);

    const handleCompanyChange = (value) => {
        setSelectedCompany(value);
        updateQuery((p) => {
            if (value) p.set('company', value); else p.delete('company');
            p.delete('step'); // reset to overview when switching company
        });
    };

    const handleOpenStep = (step) => {
        if (step.external && step.href) {
            const q = selectedCompany ? `?company=${selectedCompany}` : '';
            router.push(`${step.href}${q}`);
            return;
        }
        updateQuery((p) => p.set('step', step.key));
    };

    const handleBackToOverview = () => {
        updateQuery((p) => p.delete('step'));
        refresh();
    };

    // ---------- loading / guards ----------
    if (permissionsLoading || loadingUtils) {
        return (
            <>
                <PageTitle subName="Accounting" title="Accounting Configuration" />
                <Row><Col xl={12}><Card><CardBody className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-2">{permissionsLoading ? 'Checking permissions…' : 'Loading companies…'}</p>
                </CardBody></Card></Col></Row>
            </>
        );
    }

    if (companies.length === 0) {
        return (
            <PageAccessGuard featureName="accounting-configuration" requiredAction="view">
                <PageTitle subName="Accounting" title="Accounting Configuration" />
                <Row><Col xl={12}><Card><CardBody className="text-center py-5">
                    <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No Companies Available</h5>
                    <p className="text-muted">Please create a company first to configure accounting settings.</p>
                </CardBody></Card></Col></Row>
            </PageAccessGuard>
        );
    }

    return (
        <PageAccessGuard featureName="accounting-configuration" requiredAction="view">
            <PageTitle subName="Accounting" title="Accounting Configuration" />

            {alert.show && (
                <Row><Col xl={12}>
                    <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                        {alert.message}
                    </Alert>
                </Col></Row>
            )}

            {/* Company selector */}
            <Card className="mb-3 shadow-sm">
                <CardBody className="py-3">
                    <Row className="align-items-center g-2">
                        <Col md="auto">
                            <label className="form-label fw-semibold mb-0">
                                <IconifyIcon icon="solar:buildings-2-broken" className="me-2" />
                                Company
                            </label>
                        </Col>
                        <Col md={5}>
                            <Form.Select value={selectedCompany} onChange={(e) => handleCompanyChange(e.target.value)}>
                                <option value="">-- Select a Company --</option>
                                {companies.map((c) => (
                                    <option key={c.id} value={c.id}>{c.company_name}</option>
                                ))}
                            </Form.Select>
                        </Col>
                    </Row>
                </CardBody>
            </Card>

            {!selectedCompany ? (
                <Card><CardBody className="text-center py-5">
                    <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">Please Select a Company</h5>
                    <p className="text-muted">Choose a company above to begin accounting setup.</p>
                </CardBody></Card>
            ) : activeStep && activeStep.Component ? (
                <ConfigPanel step={activeStep} state={statuses[activeStep.key]} onBack={handleBackToOverview}>
                    <activeStep.Component
                        uiPermissions={uiPermissions}
                        showAlert={showAlert}
                        companyId={selectedCompany}
                        onChanged={refresh}
                    />
                </ConfigPanel>
            ) : (
                <SetupOverview
                    statuses={statuses}
                    loading={statusLoading}
                    doneCount={doneCount}
                    totalRequired={totalRequired}
                    onOpen={handleOpenStep}
                />
            )}
        </PageAccessGuard>
    );
};

export default AccountingConfigPage;
