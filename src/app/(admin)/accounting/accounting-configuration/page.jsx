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
import useUrlFilter from '@/hooks/useUrlFilter';
import PageAccessGuard from '@/components/PageAccessGuard';

import { accountingUtilityApi } from './utils/accountingConfigApi';
import { useSetupStatus } from './hooks/useSetupStatus';
import { getStepByKey, STEPS } from './config/steps';
import SetupOverview from './components/SetupOverview';
import ConfigPanel from './shared/ConfigPanel';

const AccountingConfigPage = () => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    const activeStepKey = searchParams.get('step');
    const activeStep = activeStepKey ? getStepByKey(activeStepKey) : null;

    const featuresConfig = useMemo(() => {
        const config = {
            'accounting-configuration': ['view', 'audit-view-model', 'audit-view', 'create', 'update', 'delete']
        };
        STEPS.forEach(step => {
            const feat = step.permissionFeature;
            if (feat) {
                if (!config[feat]) {
                    config[feat] = [];
                }
                ['view', 'audit-view-model', 'audit-view', 'create', 'update', 'delete'].forEach(act => {
                    if (!config[feat].includes(act)) {
                        config[feat].push(act);
                    }
                });
            }
        });
        return config;
    }, []);

    const { loading: permissionsLoading, hasPermission, isSuperUser } = useBulkPagePermissions(featuresConfig);

    const activeFeature = activeStep?.permissionFeature || 'accounting-configuration';

    const uiPermissions = useMemo(() => ({
        canView: hasPermission(activeFeature, 'view'),
        canAuditViewModel: hasPermission(activeFeature, 'audit-view-model'),
        canAuditView: hasPermission(activeFeature, 'audit-view'),
        canCreate: hasPermission(activeFeature, 'create'),
        canUpdate: hasPermission(activeFeature, 'update'),
        canDelete: hasPermission(activeFeature, 'delete'),
        isSuperUser,
    }), [hasPermission, activeFeature, isSuperUser]);

    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || searchParams.get('company_id') || '');
    const [loadingUtils, setLoadingUtils] = useState(true);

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
        const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
        if (urlCompanyId !== selectedCompany) {
            if (selectedCompany) {
                patchUrl('company', selectedCompany);
            } else {
                patchUrl({}, ['company', 'company_id']);
            }
        }
    }, [selectedCompany, searchParams, patchUrl]);

    const fetchUtilities = async () => {
        try {
            setLoadingUtils(true);
            const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
            const data = await accountingUtilityApi.getUtils(urlCompanyId);
            const companyList = data.companies || [];
            setCompanies(companyList);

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
        patchUrl({ company: value }, ['step']);
    };

    const handleOpenStep = (step) => {
        if (step.external && step.href) {
            const q = selectedCompany ? `?company=${selectedCompany}` : '';
            router.push(`${step.href}${q}`);
            return;
        }
        patchUrl('step', step.key);
    };

    const handleBackToOverview = () => {
        patchUrl({}, ['step']);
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
                    {statuses[activeStep.key]?.status === 'permission-denied' ? (
                        <Card className="border-danger-subtle bg-danger-subtle bg-opacity-10 mb-4 shadow-sm">
                            <CardBody className="text-center py-5">
                                <IconifyIcon icon="solar:lock-keyhole-bold" className="fs-48 text-danger mb-3" />
                                <h5 className="text-danger fw-semibold">Access Denied</h5>
                                <p className="text-muted mx-auto mb-0" style={{ maxWidth: '480px' }}>
                                    {statuses[activeStep.key]?.summary || 'You do not have permission to view this section.'}
                                </p>
                            </CardBody>
                        </Card>
                    ) : (
                        <activeStep.Component
                            uiPermissions={uiPermissions}
                            showAlert={showAlert}
                            companyId={selectedCompany}
                            companyOptions={companyOptions}
                            onCompanyChange={handleCompanyChange}
                            onChanged={refresh}
                        />
                    )}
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
