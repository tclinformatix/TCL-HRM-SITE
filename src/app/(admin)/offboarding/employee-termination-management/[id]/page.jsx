'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row, Badge } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import AppButton from '@/components/ui/AppButton';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import { getDownloadFilename, saveBlob } from '@/utils/downloadBlob';

import { terminationApi } from '../utils/terminationApi';
import EditTerminationModal from '../modals/EditTerminationModal';
import { exitDateFor } from '@/utils/dhakaDate';

const FEATURE_NAME = 'employee-termination-management';

export default function TerminationDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const editModal = useModal();

    // 3. Dropdown Options for Edit Modal
    const [staticUtils, setStaticUtils] = useState({
        terminationTypeOptions: [],
        terminationReasonOptions: [],
        initiatedByOptions: [],
    });

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        try {
            const data = await terminationApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load termination details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    const loadUtils = useCallback(async () => {
        try {
            const res = await terminationApi.getUtils({ static: 'true' }).catch(() => ({}));
            const terminationTypeOptions = Object.entries(res?.termination_type || {}).map(([val, lbl]) => ({
                value: val,
                label: lbl,
            }));
            const terminationReasonOptions = Object.entries(res?.termination_reason || {}).map(([val, lbl]) => ({
                value: val,
                label: lbl,
            }));
            const initiatedByOptions = Object.entries(res?.initiated_by || {}).map(([val, lbl]) => ({
                value: val,
                label: lbl,
            }));
            setStaticUtils({
                terminationTypeOptions,
                terminationReasonOptions,
                initiatedByOptions,
            });
        } catch (_) {}
    }, []);

    useEffect(() => {
        loadDetails();
        loadUtils();
    }, [loadDetails, loadUtils]);

    // 4. Download Handler
    const handleDownloadDocument = async (fileUrl, defaultName) => {
        if (!fileUrl) return;
        setDownloading(true);
        try {
            const res = await fetch(fileUrl);
            if (!res.ok) throw new Error('Failed to fetch file');
            const blob = await res.blob();
            const filename = getDownloadFilename(res, defaultName) || defaultName;
            saveBlob(blob, filename);
            showToast('Document downloaded successfully.', 'success');
        } catch (err) {
            const link = document.createElement('a');
            link.href = fileUrl;
            link.download = defaultName || fileUrl.split('/').pop()?.split('?')[0] || 'document.pdf';
            document.body.appendChild(link);
            link.click();
            link.remove();
        } finally {
            setDownloading(false);
        }
    };

    // 5. Update Handler
    const handleUpdate = async (id, formData) => {
        setSubmitting(true);
        try {
            await terminationApi.update(id, formData);
            showToast('Termination record updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update termination record.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'Termination Record',
        basePath: '/offboarding/employee-termination-management',
        historyApiFn: terminationApi.getHistory,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name || row?.employee_details?.name || 'Termination Record',
    });

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Offboarding"
                title="Termination Details"
                message="Loading termination details..."
            />
        );
    }

    const employee = details?.employee_details || {};
    const fullName = employee?.employee_full_name || employee?.name || 'Employee';
    const employeeId = employee?.employee_id || '';

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            {/* Standard Details Page Header: History-aware Back, Workflow (Submit, Cancel), Actions (Edit, Delete, History) */}
            <DetailsPageHeader
                record={details}
                title={`${fullName} - Termination`}
                subTitle={`ID: ${employeeId || '—'} | Initiated: ${details?.initiation_date ? formatDateText(details.initiation_date) : '—'}`}
                can={can}
                api={terminationApi}
                modelName="Termination Record"
                isHrm={true}
                enableWorkflow={true}
                onWorkflowSuccess={loadDetails}
                setIsEditing={editModal.show}
                fallbackUrl="/offboarding/employee-termination-management"
                onDeleteSuccess={() => {
                    router.push('/offboarding/employee-termination-management');
                }}
                historyFetchData={() => terminationApi.getHistory(recordId)}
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
                        <DetailsField
                            label="Department"
                            value={employee?.employee_department_name || employee?.department || '—'}
                        />
                        <DetailsField
                            label="Designation"
                            value={employee?.employee_designation_name || employee?.designation || '—'}
                        />
                        <DetailsField label="Employee Status">
                            <Badge bg="info" className="badge-soft-info fs-11 fw-medium px-2 py-0.5 rounded-pill">
                                {employee?.employee_status || 'Active'}
                            </Badge>
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 2. Termination Terms & Timeline Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Termination Terms & Timeline"
                        titleIcon="solar:calendar-date-broken"
                    >
                        <DetailsField label="Status">
                            <StatusBadge value={details?.status_display || details?.status} />
                        </DetailsField>
                        <DetailsField
                            label="Termination Type"
                            value={details?.termination_type_display || details?.termination_type || '—'}
                        />
                        <DetailsField
                            label="Termination Reason"
                            value={details?.termination_reason_display || details?.termination_reason || '—'}
                        />
                        <DetailsField
                            label="Initiated By"
                            value={details?.initiated_by_display || details?.initiated_by || '—'}
                        />
                        <DetailsField
                            label="Initiated By User"
                            value={details?.initiated_by_user || '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Initiation Date"
                            value={details?.initiation_date ? formatDateText(details.initiation_date) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Notice Period Policy"
                            value={details?.notice_period_type_display || 'Standard'}
                        />
                        <DetailsField
                            label="Standard Notice Period"
                            value={
                                details?.standard_notice_period_days !== null &&
                                details?.standard_notice_period_days !== undefined
                                    ? `${details.standard_notice_period_days} Days`
                                    : '—'
                            }
                            fontMonospace
                        />
                        <DetailsField
                            label="Actual Notice Period"
                            value={
                                details?.actual_notice_period_days !== null &&
                                details?.actual_notice_period_days !== undefined
                                    ? `${details.actual_notice_period_days} Days`
                                    : '—'
                            }
                            fontMonospace
                        />
                        <DetailsField
                            label="Notice Start Date"
                            value={
                                details?.notice_period_start_date
                                    ? formatDateText(details.notice_period_start_date)
                                    : '—'
                            }
                            fontMonospace
                        />
                        <DetailsField
                            label="Last Working Day"
                            value={details?.last_working_day ? formatDateText(details.last_working_day) : 'To be determined'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Becomes Terminated On"
                            value={details?.last_working_day ? formatDateText(exitDateFor(details.last_working_day)) : 'To be determined'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Effective Date"
                            value={details?.effective_date ? formatDateText(details.effective_date) : 'To be determined'}
                            fontMonospace
                        />
                    </DetailsCard>
                </Col>

                {/* 3. Financial & Settlement Details Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Financial & Agreement Overview"
                        titleIcon="solar:wallet-money-broken"
                    >
                        <DetailsField
                            label="Payment in Lieu Amount"
                            value={details?.payment_in_lieu_amount ? formatCurrency(details.payment_in_lieu_amount) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Settlement Amount"
                            value={details?.settlement_amount ? formatCurrency(details.settlement_amount) : '—'}
                            fontMonospace
                        />
                        <DetailsField label="Mutual Agreement">
                            <Badge
                                bg={details?.employee_agreement ? 'success' : 'secondary'}
                                className={`badge-soft-${details?.employee_agreement ? 'success' : 'secondary'} fs-11 fw-medium px-2 py-0.5 rounded-pill`}
                            >
                                {details?.employee_agreement ? 'Acknowledged' : 'Pending Acknowledgment'}
                            </Badge>
                        </DetailsField>
                        <DetailsField
                            label="Agreement Date"
                            value={details?.employee_agreement_date ? formatDateText(details.employee_agreement_date) : '—'}
                            fontMonospace
                        />
                    </DetailsCard>
                </Col>

                {/* 4. Reason Statement, Comments & Attached Documents Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Statement, Comments & Documents"
                        titleIcon="solar:document-text-broken"
                    >
                        <DetailsField label="Reason Details" xl={12} lg={12} md={12} sm={12}>
                            {details?.reason_details ? (
                                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }} className="text-body fs-13">
                                    {details.reason_details}
                                </div>
                            ) : (
                                <span className="text-muted fs-12">No detailed statement provided.</span>
                            )}
                        </DetailsField>

                        <DetailsField label="Employee Comments" xl={12} lg={12} md={12} sm={12}>
                            {details?.employee_comments ? (
                                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }} className="text-body fs-13">
                                    {details.employee_comments}
                                </div>
                            ) : (
                                <span className="text-muted fs-12">No employee remarks provided.</span>
                            )}
                        </DetailsField>

                        <DetailsField label="Termination Letter" xl={6} lg={6} md={12}>
                            {details?.termination_letter ? (
                                <AppButton
                                    variant="soft-primary"
                                    size="sm"
                                    icon="solar:file-download-broken"
                                    loading={downloading}
                                    disabled={downloading}
                                    onClick={() =>
                                        handleDownloadDocument(
                                            details.termination_letter,
                                            `termination_letter_${employeeId || 'doc'}.pdf`
                                        )
                                    }
                                >
                                    Download Termination Letter
                                </AppButton>
                            ) : (
                                <span className="text-muted fs-12">No letter attached</span>
                            )}
                        </DetailsField>

                        <DetailsField label="Supporting Documents" xl={6} lg={6} md={12}>
                            {details?.supporting_documents ? (
                                <AppButton
                                    variant="soft-secondary"
                                    size="sm"
                                    icon="solar:document-add-broken"
                                    loading={downloading}
                                    disabled={downloading}
                                    onClick={() =>
                                        handleDownloadDocument(
                                            details.supporting_documents,
                                            `supporting_docs_${employeeId || 'doc'}.pdf`
                                        )
                                    }
                                >
                                    Download Supporting Documents
                                </AppButton>
                            ) : (
                                <span className="text-muted fs-12">No documents attached</span>
                            )}
                        </DetailsField>
                    </DetailsCard>
                </Col>
            </Row>

            {/* Edit Modal (Active exclusively on Details Page) */}
            <EditTerminationModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                terminationTypeOptions={staticUtils.terminationTypeOptions}
                terminationReasonOptions={staticUtils.terminationReasonOptions}
                initiatedByOptions={staticUtils.initiatedByOptions}
                submitting={submitting}
            />

            {/* Global Record History Modals */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
