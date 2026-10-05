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
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { safeHref } from '@/utils/safeNavigation';
import { showToast } from '@/utils/toast';

import { companyApi, getCountryName } from '../utils/companyApi';
import EditCompanyModal from '../modals/EditCompanyModal';

const FEATURE_NAME = 'company';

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
        <Col xs={12} sm={6} md={4} lg className="mb-2">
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

export default function CompanyDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const companyId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'update', 'audit-view',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [previewImage, setPreviewImage] = useState(null);
    const editModal = useModal();

    // 3. Dropdown Utils for Edit Modal
    const [utilsData, setUtilsData] = useState({
        companyTypes: [],
        statuses: [],
        companyGroups: [],
        industries: [],
    });

    const loadDetails = useCallback(async () => {
        if (!companyId) return;
        setPageLoading(true);
        try {
            const data = await companyApi.getById(companyId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load company details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [companyId]);

    const loadUtils = useCallback(async () => {
        try {
            const [staticRes, groupsRes, indRes] = await Promise.all([
                companyApi.getUtils({ static: 'true' }).catch(() => ({})),
                companyApi.getUtils({ company_group: 'true' }).catch(() => ({})),
                companyApi.getUtils({ industry: 'true' }).catch(() => ({})),
            ]);

            setUtilsData({
                companyTypes: Object.entries(staticRes?.company_type || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                })),
                statuses: Object.entries(staticRes?.status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                })),
                companyGroups: (groupsRes?.company_group?.results || []).map((grp) => ({
                    value: grp.id,
                    label: grp.name,
                })),
                industries: (indRes?.industry?.results || []).map((ind) => ({
                    value: ind.id,
                    label: ind.name,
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
            await companyApi.update(id, payload);
            showToast('Company updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update company.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'Company',
        basePath: '/business-company/company',
        historyApiFn: companyApi.getHistory,
        modelHistoryApiFn: companyApi.getModelHistory,
        recordLabel: (row) => row?.name || 'Company',
    });

    const sisterColumns = useMemo(
        () => [
            {
                key: 'name',
                label: 'Sister Company Name',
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
                            className="avatar-xs rounded bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center flex-shrink-0"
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
                title="Company Details"
                message="Loading company details..."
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

    const formattedWebsite = details?.website
        ? (details.website.startsWith('http://') || details.website.startsWith('https://') ? details.website : `https://${details.website}`)
        : null;

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                record={details}
                title={details?.name || 'Company Details'}
                guideKey="company/detail"
                guideId="company/detail.header"
                subTitle={`${details?.employee_id_prefix ? `Employee ID prefix: ${details.employee_id_prefix} | ` : ''}Registration: ${details?.registration_number || '—'}`}
                can={can}
                canUpdate={can.update}
                canDelete={false}
                showDelete={false}
                api={companyApi}
                modelName="Company"
                setIsEditing={editModal.show}
                fallbackUrl="/business-company/company"
                historyFetchData={() => companyApi.getHistory(companyId)}
            />

            <Row className="g-3">
                {/* 1. Overview Specifications Card */}
                <Col xl={12} {...guideAnchor('company/detail.overview')}>
                    <DetailsCard title="Company Overview">
                        <DetailsField label="Company Name" value={details?.name} />
                        <DetailsField label="Legal Name" value={details?.legal_name || '—'} />
                        <DetailsField label="Trading Name" value={details?.trading_name || '—'} />
                        <DetailsField label="Short Name" value={details?.short_name || '—'} fontMonospace />
                        <DetailsField label="Employee Prefix" value={details?.employee_id_prefix || '—'} fontMonospace />
                        <DetailsField label="Company Type" value={details?.company_type_display || details?.company_type || '—'} />
                        <DetailsField label="Company Group" value={details?.company_group_name || '—'} />
                        <DetailsField label="Role in Group">
                            {details?.is_parent_company ? (
                                <Badge bg="primary" className="badge-soft-primary fs-11 fw-normal">
                                    Parent / Holding Company
                                </Badge>
                            ) : details?.is_sister_concern ? (
                                <Badge bg="info" className="badge-soft-info fs-11 fw-normal">
                                    Sister Concern
                                </Badge>
                            ) : (
                                <Badge bg="secondary" className="badge-soft-secondary fs-11 fw-normal">
                                    Independent Entity
                                </Badge>
                            )}
                        </DetailsField>
                        <DetailsField label="Status">
                            <StatusBadge value={details?.status} status_display={details?.status_display} />
                        </DetailsField>
                        <DetailsField label="Registration Number" value={details?.registration_number || '—'} fontMonospace />
                        <DetailsField label="Tax ID / TIN / BIN" value={details?.tax_id || '—'} fontMonospace />
                        <DetailsField
                            label="Founded Date"
                            value={details?.founded_date ? formatDateText(details.founded_date) : '—'}
                            fontMonospace
                        />
                        <DetailsField label="Associated Industries" xl={12} lg={12} md={12} sm={12}>
                            <div className="d-flex flex-wrap gap-1.5">
                                {Array.isArray(details?.industries_names) && details.industries_names.length > 0 ? (
                                    details.industries_names.map((indName, idx) => (
                                        <Badge key={idx} bg="secondary" className="badge-soft-secondary font-monospace fs-11 fw-normal">
                                            {indName}
                                        </Badge>
                                    ))
                                ) : (
                                    <span className="text-muted fs-12">—</span>
                                )}
                            </div>
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 2. Contact & Address Card */}
                <Col xl={12} {...guideAnchor('company/detail.contact')}>
                    <DetailsCard title="Contact & Location Information">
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
                        <DetailsField label="Official Website">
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
                        <DetailsField label="Country" value={countryName || '—'} />
                        <DetailsField label="City" value={details?.city || '—'} />
                        <DetailsField label="State / Province" value={details?.state_province || '—'} />
                        <DetailsField label="Postal Code" value={details?.postal_code || '—'} fontMonospace />
                        <DetailsField label="Full Address" xl={12} lg={12} md={12} sm={12} value={fullAddressDisplay} />
                    </DetailsCard>
                </Col>

                {/* 3. Corporate Statements Card */}
                <Col xl={12} {...guideAnchor('company/detail.profile')}>
                    <DetailsCard title="Corporate Profile & Statements">
                        <DetailsField
                            label="Tagline"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                            value={details?.tag_line || 'No tagline recorded'}
                        />
                        <DetailsField
                            label="Company Description"
                            xl={12}
                            lg={12}
                            md={12}
                            sm={12}
                            value={details?.description || 'No description recorded'}
                        />
                        <DetailsField
                            label="Mission Statement"
                            xl={6}
                            lg={6}
                            md={12}
                            sm={12}
                            value={details?.mission_statement || 'No mission statement recorded'}
                        />
                        <DetailsField
                            label="Vision Statement"
                            xl={6}
                            lg={6}
                            md={12}
                            sm={12}
                            value={details?.vision_statement || 'No vision statement recorded'}
                        />
                    </DetailsCard>
                </Col>

                {/* 4. Brand & Logo Assets Card */}
                <Col xl={12} {...guideAnchor('company/detail.brand')}>
                    <DetailsCard
                        title="Brand & Visual Assets"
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
                                title="Monochrome Logo"
                                url={details?.monochrome_logo_url || details?.monochrome_logo}
                                dimensions="1080 × 1080"
                                subtitle="Single-color mark for print"
                                icon="solar:pallete-2-bold-duotone"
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

                {/* 5. Sister Companies Section */}
                {Array.isArray(details?.sister_companies) && details.sister_companies.length > 0 && (
                    <Col xl={12} {...guideAnchor('company/detail.sisters')}>
                        <SmartTableSection
                            title="Sister Companies in Group"
                            titleIcon="solar:buildings-2-broken"
                            data={details.sister_companies}
                            columns={sisterColumns}
                            showSerial={true}
                            emptyText="No sister companies associated with this company group."
                        />
                    </Col>
                )}
            </Row>

            {/* Edit Modal */}
            <EditCompanyModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                companyTypeOptions={utilsData.companyTypes}
                statusOptions={utilsData.statuses}
                companyGroupOptions={utilsData.companyGroups}
                industryOptions={utilsData.industries}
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

            {/* Global Action Modals */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
