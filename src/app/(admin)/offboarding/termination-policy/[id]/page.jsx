'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge, Col, Row } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';
import { showToast } from '@/utils/toast';

import { terminationPolicyApi } from '../utils/terminationPolicyApi';
import EditTerminationPolicyModal from '../modals/EditTerminationPolicyModal';

const FEATURE_NAME = 'company-termination-policy-settings';

export default function TerminationPolicyDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        try {
            const data = await terminationPolicyApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load termination policy details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const handleUpdate = async (id, payload) => {
        setSubmitting(true);
        try {
            await terminationPolicyApi.update(id, payload);
            showToast('Termination policy updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update termination policy.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Offboarding"
                title="Termination Policy Details"
                message="Loading termination policy details..."
            />
        );
    }

    const terminationCount = Number(details?.termination_count) || 0;

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Termination Policy Details" />

            {/* Standard Details Page Header with Smart Navigation, Actions Dropdown (Edit, Delete, Audit History) */}
            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.notice_period_name,
                }}
                title={details?.notice_period_name || 'Termination Policy'}
                subTitle={`Company: ${details?.company_name || '—'} | Policy ID: #${details?.id || '—'}`}
                can={can}
                api={terminationPolicyApi}
                modelName="Termination Policy"
                setIsEditing={editModal.show}
                fallbackUrl="/offboarding/termination-policy"
                onDeleteSuccess={() => {
                    router.push('/offboarding/termination-policy');
                }}
                historyFetchData={() => terminationPolicyApi.getHistory(recordId)}
            />

            <Row className="g-3">
                {/* Policy Specifications Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Policy Specifications"
                        titleIcon="solar:shield-check-broken"
                    >
                        <DetailsField
                            label="Notice Period Name"
                            value={details?.notice_period_name}
                        />

                        <DetailsField label="Notice Period">
                            <span className="badge bg-light text-primary border font-monospace fs-12 px-2 py-1">
                                <IconifyIcon icon="solar:clock-circle-bold-duotone" className="me-1 fs-13 align-middle" />
                                {details?.notice_period_days !== null && details?.notice_period_days !== undefined
                                    ? `${details.notice_period_days} Days`
                                    : '—'}
                            </span>
                        </DetailsField>

                        <DetailsField
                            label="Company"
                            value={details?.company_name}
                        />

                        <DetailsField label="Linked Terminations">
                            <Badge
                                bg={terminationCount > 0 ? 'info' : 'secondary'}
                                className="bg-opacity-10 text-dark border px-2 py-1 fs-12 fw-medium"
                            >
                                <IconifyIcon
                                    icon="solar:users-group-rounded-bold-duotone"
                                    className="me-1 fs-13 align-middle text-primary"
                                />
                                {terminationCount} {terminationCount === 1 ? 'Record' : 'Records'}
                            </Badge>
                        </DetailsField>

                        <DetailsField
                            label="Created At"
                            value={details?.created_at ? formatDateText(details.created_at) : '—'}
                            fontMonospace
                        />

                        <DetailsField
                            label="Last Updated At"
                            value={details?.updated_at ? formatDateText(details.updated_at) : '—'}
                            fontMonospace
                        />

                        <DetailsField
                            label="Description"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                        >
                            {details?.description ? (
                                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }} className="text-body fs-13">
                                    {details.description}
                                </div>
                            ) : (
                                <span className="text-muted fs-12">No description provided.</span>
                            )}
                        </DetailsField>
                    </DetailsCard>
                </Col>
            </Row>

            {/* Edit Policy Modal (Triggered via Actions menu in Header) */}
            <EditTerminationPolicyModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submitting}
            />
        </PageAccessGuard>
    );
}
