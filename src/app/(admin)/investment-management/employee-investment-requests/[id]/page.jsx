'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import AppButton from '@/components/ui/AppButton';
import DocumentDownloadButton from '@/components/ui/DocumentDownloadButton';
import InfoAlert from '@/components/ui/InfoAlert';
import SignatoryCard, { hasSignatoryData } from '@/components/signatory/SignatoryCard';

import { employeeInvestmentRequestApi } from '../utils/employeeInvestmentRequestApi';
import EditEmployeeInvestmentRequestModal from '../modals/EditEmployeeInvestmentRequestModal';

const FEATURE_NAME = 'employee-investment-request';

export default function MyInvestmentRequestDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'update', 'cancel', 'submit',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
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
        try {
            const data = await employeeInvestmentRequestApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load investment request details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    const loadUtils = useCallback(async () => {
        try {
            const res = await employeeInvestmentRequestApi.getUtils({ static: 'true' }).catch(() => ({}));
            const investmentTypeOptions = Object.entries(res?.investment_type || {}).map(([val, lbl]) => ({
                value: val,
                label: lbl,
            }));
            setStaticUtils({ investmentTypeOptions });
        } catch (_) { }
    }, []);

    useEffect(() => {
        loadDetails();
        loadUtils();
    }, [loadDetails, loadUtils]);

    // Normalized record for DetailsPageHeader and action auto-calculation
    const normalizedRecord = useMemo(() => {
        if (!details) return null;
        return {
            ...details,
            name: `${details.investment_type_display || details.investment_type || 'Investment'} (${details.fiscal_year || '—'})`,
            status: details.declaration_status,
            status_display: details.declaration_status_display,
        };
    }, [details]);

    // 4. Update Handler
    const handleUpdate = async (formData) => {
        setSubmitting(true);
        try {
            await employeeInvestmentRequestApi.update(recordId, formData);
            showToast('Investment request updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update investment request.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Investment Management"
                title="Investment Request Details"
                message="Loading investment details..."
            />
        );
    }

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                record={normalizedRecord}
                title="My Investment Request"
                subTitle={`Fiscal Year: ${details?.fiscal_year || '—'} | Declared: ${details?.declaration_date ? formatDateText(details.declaration_date) : '—'}`}
                can={can}
                api={employeeInvestmentRequestApi}
                modelName="Investment Request"
                isHrm={true}
                enableWorkflow={true}
                onWorkflowSuccess={loadDetails}
                setIsEditing={editModal.show}
                showDelete={false}
                fallbackUrl="/investment-management/employee-investment-requests"
                asDropdown={true}
            />

            <Row className="g-3">
                {/* 1. Investment Overview & Financial Terms Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Investment Overview & Terms"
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

                {/* 2. Employee Information Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Employee Information"
                        titleIcon="solar:user-id-broken"
                    >
                        <DetailsField
                            label="Employee ID"
                            value={details?.employee_details?.employee_id || '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Employee Name"
                            value={details?.employee_details?.employee_full_name || '—'}
                        />
                        <DetailsField
                            label="Department"
                            value={details?.employee_details?.employee_department_name || '—'}
                        />
                        <DetailsField
                            label="Designation"
                            value={details?.employee_details?.employee_designation_name || '—'}
                        />
                        <DetailsField label="Employment Status">
                            <StatusBadge value={details?.employee_details?.employee_status || 'Active'} />
                        </DetailsField>
                        <DetailsField
                            label="Declaration Origin"
                            value={details?.created_by_hr ? 'Declared by HR' : 'Employee Self-Service'}
                        />
                    </DetailsCard>
                </Col>

                {/* 3. Description & Supporting Document Card */}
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
                                    fileName={`investment_doc_${details?.fiscal_year || 'request'}_${details?.id || 'file'}`}
                                    label="Download Supporting Document"
                                />
                            ) : (
                                <InfoAlert
                                    variant="secondary"
                                    icon="solar:file-remove-broken"
                                    className="mb-0 py-2 px-3 border border-secondary-subtle"
                                >
                                    <span className="fs-12 text-muted">
                                        No supporting document attached to this investment request.
                                    </span>
                                </InfoAlert>
                            )}
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 4. Signatory Layers & Audit Trail (if present) */}
                {hasSignatoryData(details?.signatory_details) && (
                    <Col xl={12}>
                        <SignatoryCard
                            signatory_details={details.signatory_details}
                            signatory_history={details.signatory_history}
                            status={details.declaration_status}
                            isHrm={true}
                        />
                    </Col>
                )}
            </Row>

            {/* Edit Investment Modal */}
            <EditEmployeeInvestmentRequestModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                investmentTypeOptions={staticUtils.investmentTypeOptions}
                fiscalYearOptions={fiscalYearOptions}
                submitting={submitting}
            />
        </PageAccessGuard>
    );
}
