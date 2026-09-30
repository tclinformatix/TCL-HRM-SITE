'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row, Badge } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DocumentDownloadButton from '@/components/ui/DocumentDownloadButton';
import InfoAlert from '@/components/ui/InfoAlert';

import { employeeInvestmentManagementApi } from '../utils/employeeInvestmentManagementApi';
import EditEmployeeInvestmentManagementModal from '../modals/EditEmployeeInvestmentManagementModal';

const FEATURE_NAME = 'employee-investment-management';

export default function EmployeeInvestmentManagementDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const recordId = params?.id;
    const companyQuery = searchParams.get('company') || searchParams.get('company_id') || '';

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'cancel', 'submit', 'audit-view',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    // 3. Dropdown Options for Edit Modal
    const [staticUtils, setStaticUtils] = useState({
        investmentTypeOptions: [],
    });

    const fiscalYearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        return Array.from({ length: 7 }, (_, i) => {
            const year = String(currentYear - 3 + i);
            return { value: year, label: year };
        });
    }, []);

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        setFetchError(null);
        try {
            const queryParams = companyQuery ? { company_id: companyQuery } : {};
            const data = await employeeInvestmentManagementApi.getById(recordId, queryParams);
            setDetails(data);
        } catch (err) {
            setFetchError(err.message || 'Failed to load investment details.');
            showToast(err.message || 'Failed to load investment details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId, companyQuery]);

    const loadUtils = useCallback(async () => {
        try {
            const res = await employeeInvestmentManagementApi.getUtils({ static: 'true' }).catch(() => ({}));
            const investmentTypeOptions = Object.entries(res?.investment_type || {}).map(([val, lbl]) => ({
                value: val,
                label: lbl,
            }));
            setStaticUtils({ investmentTypeOptions });
        } catch (_) {}
    }, []);

    useEffect(() => {
        loadDetails();
        loadUtils();
    }, [loadDetails, loadUtils]);

    // Normalized record for DetailsPageHeader to auto-resolve action visibility (edit, cancel, submit)
    const normalizedRecord = useMemo(() => {
        if (!details) return null;
        const empName = details.employee_details?.employee_full_name || details.employee_details?.name || 'Employee';
        const typeName = details.investment_type_display || details.investment_type || 'Investment';
        return {
            ...details,
            name: `${empName} - ${typeName}`,
            status: details.declaration_status,
            status_display: details.declaration_status_display,
            can_edit: details.can_edit,
            can_cancel: details.can_cancel,
            can_submit: details.can_submit,
        };
    }, [details]);

    // 4. Update Handler
    const handleUpdate = async (formData) => {
        setSubmitting(true);
        try {
            await employeeInvestmentManagementApi.update(recordId, formData);
            showToast('Investment record updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update investment record.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'Employee Investment',
        basePath: '/investment-management/employee-investment-management',
        historyApiFn: employeeInvestmentManagementApi.getHistory,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name
                ? `${row.employee_details.employee_full_name} (${row.investment_type_display || row.investment_type || 'Investment'})`
                : 'Employee Investment',
    });

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Investment Management"
                title="Investment Details"
                message="Loading investment details..."
            />
        );
    }

    if (fetchError || !details) {
        return (
            <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
                <div className="card my-3">
                    <div className="card-body text-center py-5">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="text-warning mb-3" style={{ fontSize: '48px' }} />
                        <h5>Investment Record Not Found</h5>
                        <p className="text-muted">{fetchError || 'The requested investment record could not be loaded.'}</p>
                        <AppButton variant="primary" onClick={() => router.push('/investment-management/employee-investment-management')}>
                            Back to Investment List
                        </AppButton>
                    </div>
                </div>
            </PageAccessGuard>
        );
    }

    const employee = details?.employee_details || {};
    const fullName = employee?.employee_full_name || employee?.name || 'Employee';
    const employeeId = employee?.employee_id || '';

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                record={normalizedRecord}
                title={`${fullName} - Investment Details`}
                subTitle={`Fiscal Year: ${details?.fiscal_year || '—'} | Declared: ${details?.declaration_date ? formatDateText(details.declaration_date) : '—'}`}
                can={can}
                api={employeeInvestmentManagementApi}
                modelName="Employee Investment"
                isHrm={true}
                enableWorkflow={true}
                onWorkflowSuccess={loadDetails}
                setIsEditing={editModal.show}
                showDelete={false}
                fallbackUrl="/investment-management/employee-investment-management"
                asDropdown={true}
                showSignatory={true}
                historyFetchData={() => employeeInvestmentManagementApi.getHistory(recordId)}
            />

            <Row className="g-3">
                {/* 1. Employee Profile Summary Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Employee Profile"
                        titleIcon="solar:user-id-broken"
                    >
                        <DetailsField label="Full Name" value={fullName} />
                        <DetailsField label="Employee ID" value={employeeId} fontMonospace />
                        <DetailsField label="Department" value={employee?.employee_department_name || employee?.department || '—'} />
                        <DetailsField label="Designation" value={employee?.employee_designation_name || employee?.designation || '—'} />
                        <DetailsField label="Employment Status">
                            <Badge bg="info" className="badge-soft-info fs-11 fw-medium px-2 py-0.5 rounded-pill">
                                {employee?.employee_status || 'Active'}
                            </Badge>
                        </DetailsField>
                        <DetailsField
                            label="Declaration Origin"
                            value={details?.created_by_hr ? 'Declared by HR' : 'Employee Self-Service'}
                        />
                    </DetailsCard>
                </Col>

                {/* 2. Investment Overview & Financial Terms Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Investment Overview & Financial Terms"
                        titleIcon="solar:wallet-money-broken"
                    >
                        <DetailsField label="Declaration Status">
                            <StatusBadge value={details?.declaration_status_display || details?.declaration_status} />
                        </DetailsField>
                        <DetailsField
                            label="Investment Type"
                            value={details?.investment_type_display || details?.investment_type || '—'}
                        />
                        <DetailsField
                            label="Fiscal Year"
                            value={details?.fiscal_year || '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Investment Amount"
                            value={details?.investment_amount ? formatCurrency(details.investment_amount) : '—'}
                            fontMonospace
                            fwSemibold
                        />
                        <DetailsField
                            label="Investment Date"
                            value={details?.investment_date ? formatDateText(details.investment_date) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Maturity Date"
                            value={details?.maturity_date ? formatDateText(details.maturity_date) : 'Not Specified'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Declaration Date"
                            value={details?.declaration_date ? formatDateText(details.declaration_date) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Days to Maturity"
                            value={details?.days_to_maturity !== null && details?.days_to_maturity !== undefined ? `${details.days_to_maturity} Days` : '—'}
                            fontMonospace
                        />
                        <DetailsField label="Maturity Status">
                            {details?.is_matured ? (
                                <span className="badge bg-success-subtle text-success fs-12">Matured</span>
                            ) : (
                                <span className="badge bg-primary-subtle text-primary fs-12">Active</span>
                            )}
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 3. Statement & Supporting Document Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Statement & Supporting Documentation"
                        titleIcon="solar:document-text-broken"
                    >
                        <DetailsField
                            label="Investment Description"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                        >
                            {details?.investment_description ? (
                                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }} className="text-body fs-13">
                                    {details.investment_description}
                                </div>
                            ) : (
                                <span className="text-muted fs-12">No description provided.</span>
                            )}
                        </DetailsField>

                        <DetailsField
                            label="Supporting Document"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                        >
                            {details?.investment_document ? (
                                <DocumentDownloadButton
                                    fileUrl={details.investment_document}
                                    fileName={`investment_doc_${employeeId || 'emp'}_${details?.fiscal_year || 'year'}_${details?.id || 'file'}`}
                                    label="Download Supporting Document"
                                />
                            ) : (
                                <InfoAlert
                                    variant="secondary"
                                    icon="solar:file-remove-broken"
                                    className="mb-0 py-2 px-3 border border-secondary-subtle"
                                >
                                    <span className="fs-12 text-muted">
                                        No supporting document attached to this investment declaration.
                                    </span>
                                </InfoAlert>
                            )}
                        </DetailsField>
                    </DetailsCard>
                </Col>
            </Row>

            {/* Edit Investment Modal */}
            <EditEmployeeInvestmentManagementModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                investmentTypeOptions={staticUtils.investmentTypeOptions}
                fiscalYearOptions={fiscalYearOptions}
                submitting={submitting}
            />

            {/* Global Record History Modals */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
