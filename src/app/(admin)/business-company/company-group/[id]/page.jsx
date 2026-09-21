'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, Col, Row, Badge } from 'react-bootstrap';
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
import formatDateText from '@/utils/formatDateText';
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
}) => {
    const isUploaded = Boolean(url);

    return (
        <Col xs={12} sm={6} lg={3}>
            <div className="border border-light-subtle rounded-3 p-3 bg-light bg-opacity-25 h-100 d-flex flex-column justify-content-between transition-all shadow-none">
                {/* Header: Title & Dimension */}
                <div>
                    <div className="d-flex align-items-center justify-content-between gap-1 mb-1">
                        <span className="fs-12 fw-semibold text-dark text-truncate" title={title}>
                            {title}
                        </span>
                        {dimensions && (
                            <Badge
                                bg="secondary"
                                className="badge-soft-secondary font-monospace fs-10 fw-normal px-1.5 py-0.5 border"
                            >
                                {dimensions}
                            </Badge>
                        )}
                    </div>
                    {subtitle && <div className="fs-11 text-muted mb-2 text-truncate" title={subtitle}>{subtitle}</div>}
                </div>

                {/* Preview Frame */}
                <div
                    className={`rounded-2 border d-flex align-items-center justify-content-center p-2 my-2 position-relative overflow-hidden ${
                        isUploaded
                            ? 'bg-body border-light-subtle shadow-sm'
                            : 'bg-body-tertiary bg-opacity-50 border-dashed border-secondary-subtle'
                    }`}
                    style={{ minHeight: 100, maxHeight: 115 }}
                >
                    {isUploaded ? (
                        <Image
                            src={url}
                            alt={title}
                            width={140}
                            height={80}
                            className="object-fit-contain w-100 h-100"
                            unoptimized
                        />
                    ) : (
                        <div className="text-muted d-flex flex-column align-items-center justify-content-center py-2">
                            <IconifyIcon icon={icon} className="fs-22 text-secondary opacity-50 mb-1" />
                            <span className="fs-11 text-muted">Not uploaded</span>
                        </div>
                    )}
                </div>

                {/* Footer: Action & Status */}
                <div className="d-flex align-items-center justify-content-between pt-2 border-top border-light-subtle mt-1">
                    {isUploaded ? (
                        <>
                            <Badge bg="success" className="badge-soft-success fs-10 fw-normal">
                                Available
                            </Badge>
                            <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="fs-11 text-primary text-decoration-none d-inline-flex align-items-center gap-1"
                            >
                                <span>View Full</span>
                                <IconifyIcon icon="solar:arrow-right-up-linear" className="fs-12" />
                            </a>
                        </>
                    ) : (
                        <>
                            <Badge bg="secondary" className="badge-soft-secondary fs-10 fw-normal">
                                Missing
                            </Badge>
                            <span className="fs-11 text-muted">—</span>
                        </>
                    )}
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

    const handleBack = () => {
        router.push('/business-company/company-group');
    };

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
                    <div className="d-flex align-items-center gap-2">
                        <div
                            className="avatar-xs rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center text-primary flex-shrink-0"
                            style={{ width: 28, height: 28 }}
                        >
                            <IconifyIcon icon="solar:buildings-2-broken" className="fs-15" />
                        </div>
                        <span className="fw-semibold text-dark fs-13">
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
                        onClick={() => router.push(`/business-company/company`)}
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
            <PageTitle title="Company Group Details" />

            <DetailsPageHeader
                record={details}
                can={can}
                api={companyGroupApi}
                modelName="Company Group"
                setIsEditing={editModal.show}
                onBack={handleBack}
                showDelete={can.delete}
                onDeleteSuccess={() => router.push('/business-company/company-group')}
                historyFetchData={() => companyGroupApi.getHistory(groupId)}
            />

            <Row className="g-3">
                {/* Overview Specifications Card */}
                <Col xl={12}>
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
                                    href={formattedWebsite}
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
                <Col xl={12}>
                    <DetailsCard title="Brand & Logo Assets">
                        <Row className="g-3 w-100">
                            <LogoAssetCard
                                title="Main Logo"
                                url={details?.logo_url || details?.logo}
                                dimensions="1080 × 1080"
                                subtitle="Primary corporate logo"
                                icon="solar:gallery-wide-broken"
                            />
                            <LogoAssetCard
                                title="Big Logo / Banner"
                                url={details?.big_logo_url || details?.big_logo}
                                dimensions="2048 × 2048"
                                subtitle="High-res widescreen banner"
                                icon="solar:tv-bold-duotone"
                            />
                            <LogoAssetCard
                                title="Small Logo / Icon"
                                url={details?.small_logo_url || details?.small_logo}
                                dimensions="180 × 180"
                                subtitle="Square thumbnail & icon"
                                icon="solar:widget-2-bold-duotone"
                            />
                            <LogoAssetCard
                                title="Favicon"
                                url={details?.favicon_url || details?.favicon}
                                dimensions="32 × 32 (.ico)"
                                subtitle="Browser tab shortcut icon"
                                icon="solar:global-bold-duotone"
                            />
                        </Row>
                    </DetailsCard>
                </Col>

                {/* Affiliated Companies Section */}
                <Col xl={12}>
                    <SmartTableSection
                        title="Affiliated Companies"
                        titleIcon="solar:buildings-2-broken"
                        data={details?.companies || []}
                        columns={companyColumns}
                        searchPlaceholder="Search companies..."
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

            {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
