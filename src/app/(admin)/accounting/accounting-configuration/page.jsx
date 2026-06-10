'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import LoadingComponent from '@/components/LoadingComponent';
import { showToast } from '@/utils/toast';
import { useState, useEffect, useMemo } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import useOpt from '@/hooks/useOpt';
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

    const { loading: permissionsLoading, hasPermission, isSuperUser } = useBulkPagePermissions({
        'accounting-configuration': ['view', 'audit-view-model', 'audit-view', 'create', 'update', 'delete']
    });

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('accounting-configuration', 'view'),
        canAuditViewModel: hasPermission('accounting-configuration', 'audit-view-model'),
        canAuditView: hasPermission('accounting-configuration', 'audit-view'),
        canCreate: hasPermission('accounting-configuration', 'create'),
        canUpdate: hasPermission('accounting-configuration', 'update'),
        canDelete: hasPermission('accounting-configuration', 'delete'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || searchParams.get('company_id') || '');
    const [loadingUtils, setLoadingUtils] = useState(true);

    const activeStepKey = searchParams.get('step');
    const activeStep = activeStepKey ? getStepByKey(activeStepKey) : null;

    const { statuses, loading: statusLoading, refresh, doneCount, totalRequired } =
        useSetupStatus(selectedCompany);

    const companyOptions = useOpt(companies, 'id', 'company_name');

    const showAlert = (message, type) => {
        showToast(message, type === 'danger' ? 'danger' : type === 'warning' ? 'warning' : 'success');
    };

    // Sync searchParams -> state (autofill)
    useEffect(() => {
        const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
        if (urlCompanyId && urlCompanyId !== selectedCompany) {
            setSelectedCompany(urlCompanyId);
        }
    }, [searchParams, selectedCompany]);

    // Sync state -> searchParams
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (selectedCompany) {
            params.set('company', selectedCompany);
        } else {
            params.delete('company');
        }
        const currentParams = new URLSearchParams(window.location.search);
        if (params.toString() !== currentParams.toString()) {
            router.replace(`${pathname}?${params.toString()}`);
        }
    }, [selectedCompany, pathname, router]);

    const updateQuery = (mutate) => {
        const params = new URLSearchParams(searchParams.toString());
        mutate(params);
        router.replace(`${pathname}?${params.toString()}`);
    };

    const fetchUtilities = async () => {
        try {
            setLoadingUtils(true);
            const data = await accountingUtilityApi.getUtils();
            const companyList = data.companies || [];
            setCompanies(companyList);

            const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
            const hasUrlCompany = companyList.some(c => c.id.toString() === urlCompanyId?.toString());

            if (urlCompanyId && hasUrlCompany) {
                setSelectedCompany(urlCompanyId);
            } else if (companyList.length > 0) {
                const firstCompanyId = companyList[0].id.toString();
                setSelectedCompany(firstCompanyId);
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
    if (permissionsLoading) {
        return <LoadingComponent pageTitle="Accounting Configuration" pageSubName="Accounting" message="Checking permissions..." />;
    }

    if (loadingUtils) {
        return <LoadingComponent pageTitle="Accounting Configuration" pageSubName="Accounting" message="Loading companies..." />;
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

            {/* Company selector */}
            {!activeStep && (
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
                                <UniversalSearchableDropdown
                                    name="company"
                                    options={companyOptions}
                                    value={selectedCompany}
                                    onChange={(e) => handleCompanyChange(e.target.value)}
                                    placeholder="Select a Company"
                                    showIcon={false}
                                />
                            </Col>
                        </Row>
                    </CardBody>
                </Card>
            )}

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
                        companyOptions={companyOptions}
                        onCompanyChange={handleCompanyChange}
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
