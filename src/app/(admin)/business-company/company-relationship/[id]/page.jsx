'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { Card, Col, Row, Badge, Table, Alert, Spinner } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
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
import AppButton from '@/components/ui/AppButton';
import formatDateText from '@/utils/formatDateText';
import { showToast } from '@/utils/toast';

import { companyRelationshipApi, getRelationshipTypeConfig } from '../utils/companyRelationshipApi';
import EditCompanyRelationshipModal from '../modals/EditCompanyRelationshipModal';

const FEATURE_NAME = 'company-relationship';

export default function CompanyRelationshipDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const relationshipId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    // Corporate Hierarchy State
    const [fromHierarchy, setFromHierarchy] = useState(null);
    const [toHierarchy, setToHierarchy] = useState(null);
    const [loadingHierarchy, setLoadingHierarchy] = useState(false);

    const loadDetails = useCallback(async () => {
        if (!relationshipId) return;
        setPageLoading(true);
        try {
            const data = await companyRelationshipApi.getById(relationshipId);
            setDetails(data);

            if (data?.from_company && data?.to_company) {
                setLoadingHierarchy(true);
                Promise.all([
                    companyRelationshipApi.getHierarchy(data.from_company).catch(() => null),
                    companyRelationshipApi.getHierarchy(data.to_company).catch(() => null),
                ])
                    .then(([fromH, toH]) => {
                        setFromHierarchy(fromH);
                        setToHierarchy(toH);
                    })
                    .finally(() => setLoadingHierarchy(false));
            }
        } catch (err) {
            showToast(err.message || 'Failed to load company relationship details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [relationshipId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const handleUpdate = async (id, payload) => {
        setSubmitting(true);
        try {
            await companyRelationshipApi.update(id, payload);
            showToast('Company relationship updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update company relationship.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'Company Relationship',
        basePath: '/business-company/company-relationship',
        deleteApiFn: companyRelationshipApi.delete,
        historyApiFn: companyRelationshipApi.getHistory,
        modelHistoryApiFn: companyRelationshipApi.getModelHistory,
        recordLabel: (row) => `${row?.from_company_name || 'Company'} → ${row?.to_company_name || 'Company'}`,
        onDeleteSuccess: () => {
            router.push('/business-company/company-relationship');
        },
    });

    const relConfig = useMemo(() => {
        if (!details) return null;
        return getRelationshipTypeConfig(details.relationship_type);
    }, [details]);

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Business & Company"
                title="Company Relationship Details"
                message="Loading relationship details..."
            />
        );
    }

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                title={`${details.from_company_name || 'Source Company'} → ${details.to_company_name || 'Target Company'}`}
                subTitle={`Corporate Relationship: ${details.relationship_type_display || relConfig?.label || details.relationship_type || ''}`}
                customStatus={details.is_active ? 'Active' : 'Inactive'}
                record={details}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={companyRelationshipApi}
                modelName="Company Relationship"
                setIsEditing={editModal.show}
                guideKey="company-relationship/detail"
                guideId="company-relationship/detail.header"
                fallbackUrl="/business-company/company-relationship"
                showDelete={can.delete}
                onDeleteSuccess={() => router.push('/business-company/company-relationship')}
                historyFetchData={() => companyRelationshipApi.getHistory(relationshipId)}
            />

            <Row className="g-3">
                {/* 1. Corporate Relationship Flow Hero Card */}
                <Col xl={12} {...guideAnchor('company-relationship/detail.flow')}>
                    <Card className="border shadow-none overflow-hidden mb-0">
                        <Card.Header className="bg-body-tertiary border-bottom py-2.5 px-3.5 d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:link-round-angle-bold-duotone" className="text-primary fs-18" />
                                <span className="fw-semibold text-body-emphasis fs-13 text-uppercase tracking-wider">
                                    Inter-Company Relationship Mapping
                                </span>
                            </div>
                            <StatusBadge value={details.is_active ? 'Active' : 'Inactive'} />
                        </Card.Header>

                        <Card.Body className="p-3.5">
                            <Row className="g-3 align-items-stretch">
                                {/* Source Entity Card */}
                                <Col lg={4} md={5} xs={12}>
                                    <div className="p-3 rounded-3 border bg-body-tertiary h-100 d-flex flex-column justify-content-between">
                                        <div>
                                            <div className="d-flex align-items-center justify-content-between mb-2">
                                                <span className="badge bg-primary-subtle text-primary border border-primary-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill">
                                                    Source Company (From)
                                                </span>
                                                {details.from_company_short_name && (
                                                    <span className="badge bg-secondary-subtle text-secondary font-monospace fs-11">
                                                        {details.from_company_short_name}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="d-flex align-items-center gap-3 mt-3">
                                                <div
                                                    className="rounded-3 bg-primary-subtle text-primary d-flex align-items-center justify-content-center flex-shrink-0"
                                                    style={{ width: '46px', height: '46px' }}
                                                >
                                                    <IconifyIcon icon="solar:buildings-3-bold-duotone" className="fs-24" />
                                                </div>
                                                <div className="flex-grow-1 min-w-0">
                                                    <Link
                                                        href={`/business-company/company/${details.from_company}`}
                                                        className="fw-bold fs-15 text-body-emphasis text-primary-hover text-decoration-none d-block text-truncate"
                                                        title={details.from_company_name}
                                                    >
                                                        {details.from_company_name}
                                                    </Link>
                                                    <span className="text-muted fs-11 d-flex align-items-center gap-1 mt-0.5">
                                                        <IconifyIcon icon="solar:link-linear" className="fs-12 text-primary" /> Holding / Originating Entity
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </Col>

                                {/* Central Connection Bridge */}
                                <Col lg={4} md={2} xs={12} className="d-flex flex-column justify-content-center align-items-center text-center py-2">
                                    <div className="w-100 d-flex flex-column align-items-center justify-content-center gap-2">
                                        <div className="d-flex align-items-center justify-content-center gap-2 w-100">
                                            <div className="flex-grow-1 border-top border-secondary-subtle d-none d-lg-block"></div>
                                            <Badge
                                                bg={`${relConfig?.variant || 'primary'}-subtle`}
                                                className={`text-${relConfig?.variant || 'primary'} border border-${relConfig?.variant || 'primary'}-subtle fs-12 px-3 py-1.5 shadow-sm d-inline-flex align-items-center gap-1.5 rounded-pill fw-semibold`}
                                            >
                                                <IconifyIcon icon={relConfig?.icon || 'solar:link-broken'} className="fs-15" />
                                                {details.relationship_type_display || relConfig?.label || details.relationship_type}
                                            </Badge>
                                            <div className="flex-grow-1 border-top border-secondary-subtle d-none d-lg-block"></div>
                                        </div>

                                        <div className="d-flex flex-wrap align-items-center justify-content-center gap-1.5 fs-11">
                                            {details.ownership_percentage !== null && details.ownership_percentage !== undefined && (
                                                <span className="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace px-2.5 py-0.5 rounded-pill">
                                                    {Number(details.ownership_percentage).toFixed(2)}% Stake
                                                </span>
                                            )}
                                            {details.start_date && (
                                                <span className="badge bg-secondary-subtle text-body border font-monospace px-2 py-0.5 rounded-pill">
                                                    Effective: {formatDateText(details.start_date)}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </Col>

                                {/* Target Entity Card */}
                                <Col lg={4} md={5} xs={12}>
                                    <div className="p-3 rounded-3 border bg-body-tertiary h-100 d-flex flex-column justify-content-between">
                                        <div>
                                            <div className="d-flex align-items-center justify-content-between mb-2">
                                                <span className="badge bg-info-subtle text-info border border-info-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill">
                                                    Target Company (To)
                                                </span>
                                                {details.to_company_short_name && (
                                                    <span className="badge bg-secondary-subtle text-secondary font-monospace fs-11">
                                                        {details.to_company_short_name}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="d-flex align-items-center gap-3 mt-3">
                                                <div
                                                    className="rounded-3 bg-info-subtle text-info d-flex align-items-center justify-content-center flex-shrink-0"
                                                    style={{ width: '46px', height: '46px' }}
                                                >
                                                    <IconifyIcon icon="solar:buildings-2-bold-duotone" className="fs-24" />
                                                </div>
                                                <div className="flex-grow-1 min-w-0">
                                                    <Link
                                                        href={`/business-company/company/${details.to_company}`}
                                                        className="fw-bold fs-15 text-body-emphasis text-primary-hover text-decoration-none d-block text-truncate"
                                                        title={details.to_company_name}
                                                    >
                                                        {details.to_company_name}
                                                    </Link>
                                                    <span className="text-muted fs-11 d-flex align-items-center gap-1 mt-0.5">
                                                        <IconifyIcon icon="solar:link-linear" className="fs-12 text-info" /> Target / Associated Entity
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>
                </Col>

                {/* 2. Relationship Specifications Card */}
                <Col xl={12} {...guideAnchor('company-relationship/detail.specs')}>
                    <DetailsCard title="Relationship Specifications">
                        <DetailsField label="Source Company">
                            <Link href={`/business-company/company/${details.from_company}`} className="text-primary text-decoration-none fw-semibold">
                                {details.from_company_name}
                            </Link>
                        </DetailsField>
                        <DetailsField label="Target Company">
                            <Link href={`/business-company/company/${details.to_company}`} className="text-primary text-decoration-none fw-semibold">
                                {details.to_company_name}
                            </Link>
                        </DetailsField>
                        <DetailsField label="Relationship Type">
                            <Badge
                                bg={`${relConfig?.variant || 'primary'}-subtle`}
                                className={`text-${relConfig?.variant || 'primary'} border border-${relConfig?.variant || 'primary'}-subtle fs-12 px-2.5 py-1`}
                            >
                                {details.relationship_type_display || relConfig?.label || details.relationship_type}
                            </Badge>
                        </DetailsField>
                        <DetailsField label="Ownership Percentage">
                            {details.ownership_percentage !== null && details.ownership_percentage !== undefined ? (
                                <span className="font-monospace fs-13 fw-semibold text-dark">
                                    {Number(details.ownership_percentage).toFixed(2)}%
                                    {Number(details.ownership_percentage) > 50 && (
                                        <Badge bg="primary-subtle" className="text-primary border border-primary-subtle ms-2 fs-11">
                                            Majority Ownership
                                        </Badge>
                                    )}
                                </span>
                            ) : (
                                '—'
                            )}
                        </DetailsField>
                        <DetailsField
                            label="Start Date"
                            value={details.start_date ? formatDateText(details.start_date) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="End Date"
                            value={details.end_date ? formatDateText(details.end_date) : 'Ongoing (No Expiry)'}
                            fontMonospace
                        />
                        <DetailsField label="Validity Status">
                            {details.is_active ? (
                                <span className="badge bg-success-subtle text-success border border-success-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill d-inline-flex align-items-center gap-1">
                                    <span className="rounded-circle bg-success" style={{ width: 6, height: 6 }} />
                                    Active Relationship
                                </span>
                            ) : (
                                <span className="badge bg-danger-subtle text-danger border border-danger-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill d-inline-flex align-items-center gap-1">
                                    <span className="rounded-circle bg-danger" style={{ width: 6, height: 6 }} />
                                    Expired Relationship
                                </span>
                            )}
                        </DetailsField>
                        <DetailsField
                            label="Notes / Terms"
                            xl={12} lg={12} md={12} sm={12}
                            value={details.description || 'No additional notes provided.'}
                        />
                        <DetailsField
                            label="Created At"
                            value={details.created_at ? formatDateText(details.created_at) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Last Updated"
                            value={details.updated_at ? formatDateText(details.updated_at) : '—'}
                            fontMonospace
                        />
                    </DetailsCard>
                </Col>

                {/* 3. Corporate Hierarchy & Inter-Company Network */}
                <Col xl={12} {...guideAnchor('company-relationship/detail.network')}>
                    <Card className="border shadow-none mb-0">
                        <Card.Header className="bg-body-tertiary border-bottom d-flex align-items-center justify-content-between py-2.5 px-3.5">
                            <div className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:branching-paths-down-bold-duotone" className="text-primary fs-18" />
                                <span className="fw-semibold text-body-emphasis fs-14">Corporate Hierarchy & Related Network</span>
                            </div>
                            {loadingHierarchy && <Spinner animation="border" size="sm" variant="primary" />}
                        </Card.Header>
                        <Card.Body className="p-3.5">
                            <Row className="g-3">
                                {/* Source Company Network */}
                                <Col md={6}>
                                    <div className="p-3 rounded-3 border bg-body-tertiary h-100">
                                        <div className="fw-bold fs-13 text-body-emphasis mb-2.5 d-flex align-items-center gap-1.5">
                                            <IconifyIcon icon="solar:buildings-2-bold" className="text-primary fs-16" />
                                            {details.from_company_name} Network
                                        </div>

                                        {fromHierarchy ? (
                                            <div className="d-flex flex-column gap-2.5 fs-12">
                                                <div>
                                                    <span className="text-muted d-block mb-1">Parent Holdings:</span>
                                                    {(fromHierarchy.parent_companies || []).length === 0 ? (
                                                        <span className="text-muted fst-italic">None (Top-level Entity)</span>
                                                    ) : (
                                                        <div className="d-flex flex-wrap gap-1">
                                                            {fromHierarchy.parent_companies.map((p, idx) => (
                                                                <Badge key={idx} bg="secondary-subtle" className="text-body border font-monospace">
                                                                    {p.name} {p.ownership_percentage ? `(${p.ownership_percentage}%)` : ''}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                <div>
                                                    <span className="text-muted d-block mb-1">Subsidiaries:</span>
                                                    {(fromHierarchy.subsidiaries || []).length === 0 ? (
                                                        <span className="text-muted fst-italic">None</span>
                                                    ) : (
                                                        <div className="d-flex flex-wrap gap-1">
                                                            {fromHierarchy.subsidiaries.map((s, idx) => (
                                                                <Badge key={idx} bg="primary-subtle" className="text-primary border border-primary-subtle font-monospace">
                                                                    {s.name} {s.ownership_percentage ? `(${s.ownership_percentage}%)` : ''}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                <div>
                                                    <span className="text-muted d-block mb-1">Sister Concerns:</span>
                                                    {(fromHierarchy.sister_concerns || []).length === 0 ? (
                                                        <span className="text-muted fst-italic">None</span>
                                                    ) : (
                                                        <div className="d-flex flex-wrap gap-1">
                                                            {fromHierarchy.sister_concerns.map((sc, idx) => (
                                                                <Badge key={idx} bg="info-subtle" className="text-info border border-info-subtle font-monospace">
                                                                    {sc.name}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="text-muted fs-12">Hierarchy data unavailable</span>
                                        )}
                                    </div>
                                </Col>

                                {/* Target Company Network */}
                                <Col md={6}>
                                    <div className="p-3 rounded-3 border bg-body-tertiary h-100">
                                        <div className="fw-bold fs-13 text-body-emphasis mb-2.5 d-flex align-items-center gap-1.5">
                                            <IconifyIcon icon="solar:buildings-2-bold" className="text-primary fs-16" />
                                            {details.to_company_name} Network
                                        </div>

                                        {toHierarchy ? (
                                            <div className="d-flex flex-column gap-2.5 fs-12">
                                                <div>
                                                    <span className="text-muted d-block mb-1">Parent Holdings:</span>
                                                    {(toHierarchy.parent_companies || []).length === 0 ? (
                                                        <span className="text-muted fst-italic">None</span>
                                                    ) : (
                                                        <div className="d-flex flex-wrap gap-1">
                                                            {toHierarchy.parent_companies.map((p, idx) => (
                                                                <Badge key={idx} bg="secondary-subtle" className="text-body border font-monospace">
                                                                    {p.name} {p.ownership_percentage ? `(${p.ownership_percentage}%)` : ''}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                <div>
                                                    <span className="text-muted d-block mb-1">Subsidiaries:</span>
                                                    {(toHierarchy.subsidiaries || []).length === 0 ? (
                                                        <span className="text-muted fst-italic">None</span>
                                                    ) : (
                                                        <div className="d-flex flex-wrap gap-1">
                                                            {toHierarchy.subsidiaries.map((s, idx) => (
                                                                <Badge key={idx} bg="primary-subtle" className="text-primary border border-primary-subtle font-monospace">
                                                                    {s.name} {s.ownership_percentage ? `(${s.ownership_percentage}%)` : ''}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                <div>
                                                    <span className="text-muted d-block mb-1">Sister Concerns:</span>
                                                    {(toHierarchy.sister_concerns || []).length === 0 ? (
                                                        <span className="text-muted fst-italic">None</span>
                                                    ) : (
                                                        <div className="d-flex flex-wrap gap-1">
                                                            {toHierarchy.sister_concerns.map((sc, idx) => (
                                                                <Badge key={idx} bg="info-subtle" className="text-info border border-info-subtle font-monospace">
                                                                    {sc.name}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="text-muted fs-12">Hierarchy data unavailable</span>
                                        )}
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Edit Modal */}
            <EditCompanyRelationshipModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submitting}
            />

            {/* Global Action Modals */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
