'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Badge, Table, Card, CardHeader, CardBody } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import LoadingComponent from '@/components/ui/LoadingComponent';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import { showToast } from '@/utils/toast';
import formatDateText from '@/utils/formatDateText';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';
import EditSignatoryLayerModal from '../modals/EditSignatoryLayerModal';

const FEATURE_NAME = 'leave-signatory-layers';

const SignatoryLayerDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const companyId = searchParams.get('company_id') || searchParams.get('company');

    const id = params?.id;
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
    ]);

    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const editModal = useModal();

    const fetchLayerDetails = useCallback(async () => {
        if (!id) return;
        setPageLoading(true);
        try {
            const data = await signatoryLayerApi.getById(id);
            setDetails(data);
        } catch (error) {
            console.error('Failed to load signatory layer details:', error);
            showToast(error.message || 'Failed to load signatory layer details', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchLayerDetails();
    }, [fetchLayerDetails]);

    const locationId = searchParams.get('location_id');
    const policyId = searchParams.get('policy_id');

    const handleBack = () => {
        const resolvedCompId = details?.company_id || details?.company?.id || companyId;
        const resolvedLocId = details?.signatory_location?.id || details?.signatory_location || locationId;
        const resolvedPolId = details?.company_leave_policy?.id || details?.company_leave_policy || policyId;

        const urlParams = new URLSearchParams();
        if (resolvedLocId) {
            urlParams.set('tab', 'signatory_layers');
            urlParams.set('location_id', resolvedLocId);
        } else if (resolvedCompId) {
            urlParams.set('tab', 'location');
        }
        if (resolvedCompId) urlParams.set('company_id', resolvedCompId);
        if (resolvedPolId) urlParams.set('policy_id', resolvedPolId);

        const query = urlParams.toString() ? `?${urlParams.toString()}` : '';
        router.push(`/leave-management/signatory-layers${query}`);
    };

    const handleUpdateLayer = async (layerId, payload) => {
        setSubmitting(true);
        try {
            await signatoryLayerApi.update(layerId || id, payload);
            showToast('Signatory layer updated successfully', 'success');
            editModal.hide();
            fetchLayerDetails();
        } catch (error) {
            console.error('Failed to update signatory layer:', error);
            showToast(error.message || 'Failed to update signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Leave Management"
                title="Signatory Layer Details"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading Layer Details...'}
            />
        );
    }

    const headerTitle = details?.company_leave_policy?.leave_type
        ? `${details.company_leave_policy.leave_type} — Layer ${details.signatory_layer}`
        : `Signatory Layer Details (#${details?.id || id})`;

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title={headerTitle} />

            {details && (
                <>
                    <DetailsPageHeader
                        record={{
                            ...details,
                            name: headerTitle,
                        }}
                        can={can}
                        api={signatoryLayerApi}
                        modelName="Signatory Layer"
                        title={headerTitle}
                        subTitle={details?.signatory_location?.name || ''}
                        setIsEditing={editModal.show}
                        onBack={handleBack}
                        onDeleteSuccess={handleBack}
                        deleteItemName={`Layer ${details.signatory_layer} (${details.company_leave_policy?.leave_type || ''})`}
                        historyFetchData={() => signatoryLayerApi.getHistory(id)}
                    />

                    <Row className="g-3">
                        {/* 1. General Layer Configuration Card */}
                        <Col xl={12}>
                            <DetailsCard title="Signatory Layer Configuration">
                                <DetailsField
                                    label="Leave Policy"
                                    value={details.company_leave_policy?.leave_type}
                                    xl={3}
                                    lg={3}
                                    md={6}
                                    sm={12}
                                />
                                <DetailsField label="Signatory Layer" xl={3} lg={3} md={6} sm={12}>
                                    <Badge
                                        bg="primary"
                                        className="bg-opacity-10 text-primary border border-primary border-opacity-25 px-2.5 py-1.5 fw-semibold fs-12"
                                    >
                                        Layer {details.signatory_layer}
                                    </Badge>
                                </DetailsField>
                                <DetailsField
                                    label="Signatory Location"
                                    value={details.signatory_location?.name}
                                    xl={3}
                                    lg={3}
                                    md={6}
                                    sm={12}
                                />
                                <DetailsField
                                    label="Signatory Department"
                                    value={details.signatory_department?.name || 'All Departments / Unassigned'}
                                    xl={3}
                                    lg={3}
                                    md={6}
                                    sm={12}
                                />
                                <DetailsField label="Total Signatories" xl={3} lg={3} md={6} sm={12}>
                                    <Badge
                                        bg="info"
                                        className="bg-opacity-10 text-info border border-info border-opacity-25 px-2.5 py-1.5 fw-medium fs-12 d-inline-flex align-items-center gap-1"
                                    >
                                        <IconifyIcon
                                            icon="solar:users-group-two-rounded-broken"
                                            className="fs-14"
                                        />
                                        <span>
                                            {details.signatories?.length || 0}{' '}
                                            {details.signatories?.length === 1
                                                ? 'Signatory'
                                                : 'Signatories'}
                                        </span>
                                    </Badge>
                                </DetailsField>
                                <DetailsField
                                    label="Created At"
                                    value={details.created_at ? formatDateText(details.created_at) : '—'}
                                    xl={3}
                                    lg={3}
                                    md={6}
                                    sm={12}
                                />
                                {details.updated_at && (
                                    <DetailsField
                                        label="Last Updated At"
                                        value={formatDateText(details.updated_at)}
                                        xl={3}
                                        lg={3}
                                        md={6}
                                        sm={12}
                                    />
                                )}
                            </DetailsCard>
                        </Col>

                        {/* 2. Assigned Signatories Table Card */}
                        <Col xl={12}>
                            <Card className="border">
                                <CardHeader className="py-2.5 d-flex align-items-center justify-content-between border-bottom">
                                    <div className="d-flex align-items-center gap-2">
                                        <IconifyIcon
                                            icon="solar:users-group-rounded-broken"
                                            className="text-primary fs-18"
                                        />
                                        <span className="fw-semibold text-dark fs-14">
                                            Assigned Signatories
                                        </span>
                                        <Badge bg="primary" pill className="fs-11">
                                            {details.signatories?.length || 0}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardBody className="p-0">
                                    {(!details.signatories || details.signatories.length === 0) ? (
                                        <div className="text-center py-5 text-muted">
                                            <IconifyIcon
                                                icon="solar:user-cross-broken"
                                                className="fs-32 mb-2 text-secondary"
                                            />
                                            <div>No signatories assigned to this layer.</div>
                                        </div>
                                    ) : (
                                        <div className="table-responsive">
                                            <Table hover className="align-middle mb-0 text-nowrap">
                                                <thead className="table-light">
                                                    <tr>
                                                        <th style={{ width: '45px' }} className="text-center">#</th>
                                                        <th>Employee ID</th>
                                                        <th>Full Name</th>
                                                        <th>Designation</th>
                                                        <th>Department</th>
                                                        <th>Working Location</th>
                                                        <th className="text-center">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {details.signatories.map((sig, idx) => (
                                                        <tr key={sig.employee_id || idx}>
                                                            <td className="text-center text-muted fs-12">
                                                                {idx + 1}
                                                            </td>
                                                            <td>
                                                                <span className="badge bg-light text-dark font-monospace border px-2 py-1 fs-12">
                                                                    {sig.employee_id || '—'}
                                                                </span>
                                                            </td>
                                                            <td className="fw-medium text-dark">
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <div className="avatar-xs bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center fw-semibold fs-12">
                                                                        {(sig.name || sig.employee_id || 'E').charAt(0).toUpperCase()}
                                                                    </div>
                                                                    <span>{sig.name || '—'}</span>
                                                                </div>
                                                            </td>
                                                            <td className="text-secondary fs-13">
                                                                {sig.designation || '—'}
                                                            </td>
                                                            <td className="text-secondary fs-13">
                                                                {sig.department || '—'}
                                                            </td>
                                                            <td className="text-secondary fs-13">
                                                                {sig.working_location || '—'}
                                                            </td>
                                                            <td className="text-center">
                                                                <StatusBadge
                                                                    value={sig.status === 'Active' || sig.status === true}
                                                                    status_display={sig.status || 'Active'}
                                                                    variant={sig.status === 'Inactive' ? 'secondary' : 'success'}
                                                                />
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>

                    {/* Edit Modal */}
                    <EditSignatoryLayerModal
                        show={editModal.open}
                        onHide={editModal.hide}
                        onSubmit={handleUpdateLayer}
                        record={details}
                        companyId={details?.company_id || details?.company?.id || companyId}
                        submitting={submitting}
                    />
                </>
            )}
        </PageAccessGuard>
    );
};

export default SignatoryLayerDetailsPage;
