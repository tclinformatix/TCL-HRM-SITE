'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, Col, Row, Badge } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import { guideAnchor } from '@/guidance/anchor';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { showToast } from '@/utils/toast';

import { companyLocationApi, getCountryName } from '../utils/companyLocationApi';
import EditCompanyLocationModal from '../modals/EditCompanyLocationModal';

const FEATURE_NAME = 'company-location';

export default function CompanyLocationDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const locationId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'update', 'delete', 'audit-view',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    // 3. Dropdown Utils for Edit Modal
    const [utilsData, setUtilsData] = useState({
        companies: [],
        locationTypes: [],
    });

    const loadDetails = useCallback(async () => {
        if (!locationId) return;
        setPageLoading(true);
        try {
            const data = await companyLocationApi.getById(locationId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load company location details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [locationId]);

    const loadUtils = useCallback(async () => {
        try {
            const staticRes = await companyLocationApi.getUtils({ static: 'true' }).catch(() => ({}));
            setUtilsData({
                companies: staticRes?.companies || [],
                locationTypes: Object.entries(staticRes?.location_type || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                })),
            });
        } catch (_) {}
    }, []);

    useEffect(() => {
        loadDetails();
        loadUtils();
    }, [loadDetails, loadUtils]);

    const handleUpdate = async (id, payload) => {
        setSubmitting(true);
        try {
            await companyLocationApi.update(id, payload);
            showToast('Company location updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update company location.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'Company Location',
        basePath: '/business-company/company-location',
        deleteApiFn: companyLocationApi.delete,
        historyApiFn: companyLocationApi.getHistory,
        modelHistoryApiFn: companyLocationApi.getModelHistory,
        recordLabel: (row) => row?.name || 'Company Location',
        onDeleteSuccess: () => {
            router.push('/business-company/company-location');
        },
    });

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Business & Company"
                title="Company Location Details"
                message="Loading company location details..."
            />
        );
    }

    const countryName = getCountryName(details?.country);
    const fullAddressDisplay = details?.full_address || [
        details?.address_line1,
        details?.address_line2,
        details?.city,
        details?.state_province,
        details?.postal_code,
        countryName !== '—' ? countryName : null,
    ].filter(Boolean).join(', ') || '—';

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                record={details}
                title={details?.name || 'Company Location'}
                guideKey="company-location/detail"
                guideId="company-location/detail.header"
                subTitle={`Company: ${details?.company_name || '—'}${details?.location_code ? ` | Code: ${details.location_code}` : ''}`}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={companyLocationApi}
                modelName="Company Location"
                setIsEditing={editModal.show}
                fallbackUrl="/business-company/company-location"
                showDelete={can.delete}
                onDeleteSuccess={() => router.push('/business-company/company-location')}
                historyFetchData={() => companyLocationApi.getHistory(locationId)}
            />

            <Row className="g-3">
                {/* 1. Location Overview Card */}
                <Col xl={12} {...guideAnchor('company-location/detail.overview')}>
                    <DetailsCard title="Location Overview">
                        <DetailsField label="Location Name" value={details?.name} />
                        <DetailsField label="Location Code" value={details?.location_code || '—'} fontMonospace />
                        <DetailsField label="Short Name" value={details?.short_name || '—'} fontMonospace />
                        <DetailsField label="Location Type">
                            {details?.location_type_display || details?.location_type ? (
                                <Badge bg="info" className="badge-soft-info fs-11 fw-normal px-2 py-0.5">
                                    {details.location_type_display || details.location_type}
                                </Badge>
                            ) : (
                                '—'
                            )}
                        </DetailsField>
                        <DetailsField label="Location ID Prefix" value={details?.location_id_prefix || '—'} fontMonospace />
                        <DetailsField label="Affiliated Company" value={details?.company_name || '—'} />
                        <DetailsField label="Status">
                            {details?.is_active ? (
                                <span className="badge bg-success-subtle text-success border border-success-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill d-inline-flex align-items-center gap-1">
                                    <span className="rounded-circle bg-success" style={{ width: 6, height: 6 }} />
                                    Active
                                </span>
                            ) : (
                                <span className="badge bg-danger-subtle text-danger border border-danger-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill d-inline-flex align-items-center gap-1">
                                    <span className="rounded-circle bg-danger" style={{ width: 6, height: 6 }} />
                                    Inactive
                                </span>
                            )}
                        </DetailsField>
                        <DetailsField
                            label="Opening Date"
                            value={details?.opening_date ? formatDateText(details.opening_date) : '—'}
                            fontMonospace
                        />
                    </DetailsCard>
                </Col>

                {/* 2. Address & Contact Information Card */}
                <Col xl={12} {...guideAnchor('company-location/detail.address')}>
                    <DetailsCard title="Address & Contact Information">
                        <DetailsField label="Email Address">
                            {details?.email ? (
                                <a href={`mailto:${details.email}`} className="text-primary text-decoration-none">
                                    {details.email}
                                </a>
                            ) : (
                                '—'
                            )}
                        </DetailsField>
                        <DetailsField label="Phone Number">
                            {details?.phone ? (
                                <a href={`tel:${details.phone}`} className="text-primary text-decoration-none">
                                    {details.phone}
                                </a>
                            ) : (
                                '—'
                            )}
                        </DetailsField>
                        <DetailsField label="Country" value={countryName || '—'} />
                        <DetailsField label="City" value={details?.city || '—'} />
                        <DetailsField label="State / Province" value={details?.state_province || '—'} />
                        <DetailsField label="Postal Code" value={details?.postal_code || '—'} fontMonospace />
                        <DetailsField label="Address Line 1" xl={12} lg={12} md={12} sm={12} value={details?.address_line1 || '—'} />
                        {details?.address_line2 && (
                            <DetailsField label="Address Line 2" xl={12} lg={12} md={12} sm={12} value={details.address_line2} />
                        )}
                        <DetailsField label="Full Address" xl={12} lg={12} md={12} sm={12} value={fullAddressDisplay} />
                    </DetailsCard>
                </Col>

                {/* 3. System & Audit Information Card */}
                <Col xl={12} {...guideAnchor('company-location/detail.audit')}>
                    <DetailsCard title="System & Audit Information">
                        <DetailsField
                            label="Created At"
                            value={details?.created_at ? formatDateText(details.created_at) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Last Updated"
                            value={details?.updated_at ? formatDateText(details.updated_at) : '—'}
                            fontMonospace
                        />
                    </DetailsCard>
                </Col>
            </Row>

            {/* Edit Modal */}
            <EditCompanyLocationModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                companies={utilsData.companies}
                locationTypeOptions={utilsData.locationTypes}
                submitting={submitting}
            />

            {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
