'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, Col, Row, Badge, Modal } from 'react-bootstrap';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import SmartTableSection from '@/components/table/SmartTableSection';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { guideAnchor } from '@/guidance/anchor';
import formatDateText from '@/utils/formatDateText';
import { safeHref } from '@/utils/safeNavigation';
import { showToast } from '@/utils/toast';

import { companyGroupApi, getCountryName } from '../utils/companyGroupApi';
import EditCompanyGroupModal from '../modals/EditCompanyGroupModal';

const FEATURE_NAME = 'company-group';

const LogoAssetCard = ({
    title,
    url,
    dimensions,
    subtitle,
    icon = 'solar:gallery-wide-broken',
    onViewImage,
}) => {
    const isUploaded = Boolean(url);

    return (
        <Col xs={12} sm={6} md={3} className="mb-2">
            <div
                className="card h-100 border shadow-none transition-all position-relative overflow-hidden group"
                style={{
                    borderRadius: '12px',
                    borderColor: 'var(--bs-border-color-translucent)',
                    background: isUploaded
                        ? 'linear-gradient(180deg, rgba(var(--bs-primary-rgb), 0.03) 0%, rgba(var(--bs-body-bg-rgb), 0.6) 100%)'
                        : 'var(--bs-tertiary-bg-subtle, rgba(0,0,0,0.02))',
                }}
            >
                <div className="card-body p-3 d-flex flex-column justify-content-between">
                    {/* Header */}
                    <div className="mb-2">
                        <div className="d-flex align-items-start justify-content-between gap-1">
                            <span className="fs-12 fw-bold text-body text-truncate" title={title}>
                                 {title}
                            </span>
                            {dimensions && (
                                 <span
                                     className="badge font-monospace fs-10 fw-medium px-2 py-0.5 rounded-pill"
                                     style={{
                                         backgroundColor: 'var(--bs-secondary-bg)',
                                         color: 'var(--bs-secondary-color)',
                                         border: '1px solid var(--bs-border-color)',
                                         letterSpacing: '0.2px',
                                     }}
                                 >
                                     {dimensions}
                                 </span>
                            )}
                        </div>
                        {subtitle && (
                            <div className="fs-11 text-muted text-truncate mt-0.5" title={subtitle}>
                                {subtitle}
                            </div>
                        )}
                    </div>

                    {/* Preview Box */}
                    <div
                        className="rounded-3 border d-flex align-items-center justify-content-center p-2 position-relative overflow-hidden my-2"
                        style={{
                            height: 120,
                            backgroundColor: 'var(--bs-tertiary-bg, rgba(255, 255, 255, 0.03))',
                            borderColor: isUploaded ? 'var(--bs-border-color)' : 'var(--bs-border-color-translucent)',
                            backgroundImage: isUploaded
                                ? 'radial-gradient(var(--bs-border-color, rgba(255,255,255,0.15)) 1px, transparent 1px)'
                                : 'none',
                            backgroundSize: '8px 8px',
                            cursor: isUploaded ? 'pointer' : 'default',
                        }}
                        onClick={() => {
                            if (isUploaded && onViewImage) {
                                onViewImage({ url, title });
                            }
                        }}
                    >
                        {isUploaded ? (
                            <>
                                <Image
                                    src={url}
                                    alt={title}
                                    width={160}
                                    height={90}
                                    className="object-fit-contain w-100 h-100 position-relative"
                                    style={{ zIndex: 1 }}
                                    unoptimized
                                />
                                <div
                                    className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white transition-all"
                                    style={{
                                        backgroundColor: 'rgba(15, 23, 42, 0.72)',
                                        backdropFilter: 'blur(3px)',
                                        opacity: 0,
                                        zIndex: 2,
                                        transition: 'opacity 0.2s ease',
                                    }}
                                    onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                                    onMouseLeave={(e) => (e.currentTarget.style.opacity = '0')}
                                >
                                    <div className="bg-primary rounded-circle p-2 d-flex align-items-center justify-content-center shadow mb-1">
                                        <IconifyIcon icon="solar:maximize-square-minimalistic-bold" className="fs-16 text-white" />
                                    </div>
                                    <span className="fs-11 fw-semibold tracking-wide">View Full Size</span>
                                </div>
                            </>
                        ) : (
                            <div className="text-center py-2">
                                <div
                                    className="rounded-circle d-inline-flex align-items-center justify-content-center mb-1.5"
                                    style={{
                                        width: 38,
                                        height: 38,
                                        backgroundColor: 'rgba(var(--bs-secondary-rgb), 0.08)',
                                    }}
                                >
                                    <IconifyIcon icon={icon} className="fs-20 text-muted opacity-75" />
                                </div>
                                <div className="fs-11 text-muted fw-medium">No asset uploaded</div>
                            </div>
                        )}
                    </div>

                    {/* Footer / Status */}
                    <div className="d-flex align-items-center justify-content-between pt-2 mt-auto border-top border-light-subtle">
                        {isUploaded ? (
                            <span className="badge bg-success-subtle text-success border border-success-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill d-inline-flex align-items-center gap-1">
                                <span className="rounded-circle bg-success" style={{ width: 6, height: 6 }} />
                                Active Asset
                            </span>
                        ) : (
                            <>
                                <span className="badge bg-secondary-subtle text-muted border border-secondary-subtle fs-11 fw-normal px-2 py-0.5 rounded-pill">
                                    Not Set
                                </span>
                                <span className="fs-11 text-muted opacity-50">—</span>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </Col>
    );
};

export default function CompanyGroupDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const groupId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'update', 'delete', 'audit-view',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [previewImage, setPreviewImage] = useState(null);
    const editModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!groupId) return;
        setPageLoading(true);
        try {
            const data = await companyGroupApi.getById(groupId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load company group details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [groupId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const handleUpdateCompanyGroup = async (id, payload) => {
        setSubmitting(true);
        try {
            await companyGroupApi.update(id, payload);
            showToast('Company group updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update company group.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 3. Record Actions
    const recordActions = useRecordActions({
        modelName: 'Company Group',
        basePath: '/business-company/company-group',
        deleteApiFn: companyGroupApi.delete,
        historyApiFn: companyGroupApi.getHistory,
        modelHistoryApiFn: companyGroupApi.getModelHistory,
        recordLabel: (row) => row?.name || 'Company Group',
        onDeleteSuccess: () => {
            router.push('/business-company/company-group');
        },
    });

    // 4. Affiliated Companies Sub-Table Configuration
    const companyColumns = useMemo(
        () => [
            {
                key: 'name',
                label: 'Company Name',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <div
                        className="d-flex align-items-center gap-2 cursor-pointer group"
                        role="button"
                        tabIndex={0}
                        onClick={() => row?.id && router.push(`/business-company/company/${row.id}`)}
                    >
                        <div
                            className="avatar-xs rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center text-primary flex-shrink-0"
                            style={{ width: 28, height: 28 }}
                        >
                            <IconifyIcon icon="solar:buildings-2-broken" className="fs-15" />
                        </div>
                        <span className="fw-semibold text-body fs-13 text-primary-hover">
                            {value || row?.name || '—'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'actions',
                label: 'Action',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (_, row) => (
                    <AppButton
                        variant="soft-primary"
                        size="sm"
                        className="d-inline-flex align-items-center gap-1"
                        onClick={() => row?.id && router.push(`/business-company/company/${row.id}`)}
                    >
                        <span>View Company</span>
                        <IconifyIcon icon="solar:arrow-right-linear" className="fs-13" />
                    </AppButton>
                ),
            },
        ],
        [router]
    );

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Business & Company"
                title="Company Group Details"
                message="Loading company group details..."
            />
        );
    }

    const countryName = getCountryName(details?.headquarters_country);
    const headquartersDisplay = [details?.headquarters_city, countryName !== '—' ? countryName : null]
        .filter(Boolean)
        .join(', ') || '—';

    const formattedWebsite = details?.website
        ? (details.website.startsWith('http://') || details.website.startsWith('https://') ? details.website : `https://${details.website}`)
        : null;

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                record={details}
                title={details?.name || 'Company Group'}
                guideKey="company-group/detail"
                guideId="company-group/detail.header"
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={companyGroupApi}
                modelName="Company Group"
                setIsEditing={editModal.show}
                fallbackUrl="/business-company/company-group"
                showDelete={can.delete}
                onDeleteSuccess={() => router.push('/business-company/company-group')}
                historyFetchData={() => companyGroupApi.getHistory(groupId)}
            />

            <Row className="g-3">
                {/* Overview Specifications Card */}
                <Col xl={12} {...guideAnchor('company-group/detail.overview')}>
                    <DetailsCard title="Company Group Overview">
                        <DetailsField label="Group Name" value={details?.name} />
                        <DetailsField label="Headquarters">
                            <span className="d-flex align-items-center gap-1">
                                <IconifyIcon icon="solar:map-point-broken" className="fs-14 text-muted flex-shrink-0" />
                                <span>{headquartersDisplay}</span>
                            </span>
                        </DetailsField>
                        <DetailsField
                            label="Founded Date"
                            value={details?.founded_date ? formatDateText(details.founded_date) : '—'}
                            fontMonospace
                        />
                        <DetailsField label="Website">
                            {formattedWebsite ? (
                                <a
                                    href={safeHref(formattedWebsite)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary d-inline-flex align-items-center gap-1 text-decoration-none"
                                >
                                    <span>{details.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                                    <IconifyIcon icon="solar:arrow-right-up-linear" className="fs-12" />
                                </a>
                            ) : (
                                '—'
                            )}
                        </DetailsField>
                        <DetailsField
                            label="Description"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                            value={details?.description || 'No description provided'}
                        />
                    </DetailsCard>
                </Col>

                {/* Brand & Logo Assets Card */}
                <Col xl={12} {...guideAnchor('company-group/detail.brand')}>
                    <DetailsCard
                        title="Brand & Logo Assets"
                        titleIcon="solar:gallery-wide-broken"
                    >
                        <Row className="g-3 w-100">
                            <LogoAssetCard
                                title="Main Logo"
                                url={details?.logo_url || details?.logo}
                                dimensions="1080 × 1080"
                                subtitle="Primary corporate logo"
                                icon="solar:gallery-wide-broken"
                                onViewImage={setPreviewImage}
                            />
                            <LogoAssetCard
                                title="Big Logo / Banner"
                                url={details?.big_logo_url || details?.big_logo}
                                dimensions="2048 × 2048"
                                subtitle="High-res widescreen banner"
                                icon="solar:tv-bold-duotone"
                                onViewImage={setPreviewImage}
                            />
                            <LogoAssetCard
                                title="Small Logo / Icon"
                                url={details?.small_logo_url || details?.small_logo}
                                dimensions="180 × 180"
                                subtitle="Square thumbnail & icon"
                                icon="solar:widget-2-bold-duotone"
                                onViewImage={setPreviewImage}
                            />
                            <LogoAssetCard
                                title="Favicon"
                                url={details?.favicon_url || details?.favicon}
                                dimensions="32 × 32 (.ico)"
                                subtitle="Browser tab shortcut icon"
                                icon="solar:global-bold-duotone"
                                onViewImage={setPreviewImage}
                            />
                        </Row>
                    </DetailsCard>
                </Col>

                {/* Affiliated Companies Section */}
                <Col xl={12} {...guideAnchor('company-group/detail.companies')}>
                    <SmartTableSection
                        title="Affiliated Companies"
                        titleIcon="solar:buildings-2-broken"
                        data={details?.companies || []}
                        columns={companyColumns}
                        showSerial={true}
                        emptyText="No affiliated companies associated with this company group."
                        hideSubHeader={false}
                    />
                </Col>
            </Row>

            {/* Edit Modal */}
            <EditCompanyGroupModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdateCompanyGroup}
                record={details}
                submitting={submitting}
            />

            {/* Image Preview Modal */}
            <Modal
                show={Boolean(previewImage)}
                onHide={() => setPreviewImage(null)}
                centered
                size="lg"
            >
                <Modal.Header closeButton className="border-0 pb-1">
                    <Modal.Title className="fs-15 fw-semibold d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:gallery-wide-broken" className="text-primary fs-18" />
                        <span>{previewImage?.title || 'Asset Preview'}</span>
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-3 text-center d-flex align-items-center justify-content-center bg-body-tertiary rounded-bottom" style={{ minHeight: '300px' }}>
                    {previewImage?.url && (
                        <Image
                            src={previewImage.url}
                            alt={previewImage.title || 'Preview'}
                            width={800}
                            height={600}
                            className="img-fluid rounded object-fit-contain"
                            style={{ maxHeight: '70vh', width: 'auto' }}
                            unoptimized
                        />
                    )}
                </Modal.Body>
            </Modal>

            {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
