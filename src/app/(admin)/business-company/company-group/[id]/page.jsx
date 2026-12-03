'use client';

import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import SmartTableSection from '@/components/table/SmartTableSection';
import AppButton from '@/components/ui/AppButton';
import { guideAnchor } from '@/guidance/anchor';
import { safeHref } from '@/utils/safeNavigation';
import {
  IconifyIcon,
  formatDateText,
  useCrudDetails,
  ModuleActionModals,
} from '@/core';
import {
  BrandAssetsGalleryCard,
  GROUP_BRAND_ASSET_SPECS,
} from '@/components/business-company/BrandAssets';

import { COMPANY_GROUP_CONFIG } from '../config/module.config';
import { companyGroupApi, getCountryName } from '../utils/companyGroupApi';
import EditCompanyGroupModal from '../modals/EditCompanyGroupModal';

export default function CompanyGroupDetailsPage() {
  const router = useRouter();

  const {
    id,
    record: details,
    isLoading,
    can,
    reload,
    editModal,
    recordActions,
    title,
  } = useCrudDetails({
    config: COMPANY_GROUP_CONFIG,
    api: companyGroupApi,
  });

  // Affiliated Companies Sub-Table Configuration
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
            <span className="fw-semibold text-body-emphasis fs-13 text-primary-hover">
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

  if (isLoading || !details) {
    return (
      <LoadingComponent
        subName="Business & Company"
        title="Company Group Details"
        message="Loading company group details..."
      />
    );
  }

  const countryName = getCountryName(details?.headquarters_country);
  const headquartersDisplay =
    [details?.headquarters_city, countryName !== '—' ? countryName : null]
      .filter(Boolean)
      .join(', ') || null;

  const formattedWebsite = details?.website
    ? details.website.startsWith('http://') || details.website.startsWith('https://')
      ? details.website
      : `https://${details.website}`
    : null;

  return (
    <PageAccessGuard featureName={COMPANY_GROUP_CONFIG.featureName} requiredAction="view">
      <DetailsPageHeader
        record={details}
        title={title}
        guideKey="company-group/detail"
        guideId="company-group/detail.header"
        subTitle={headquartersDisplay || 'Corporate Holding Group'}
        can={can}
        canUpdate={can.update}
        canDelete={can.delete}
        api={companyGroupApi}
        modelName="Company Group"
        setIsEditing={editModal.show}
        fallbackUrl={COMPANY_GROUP_CONFIG.basePath}
        showDelete={can.delete}
        onDeleteSuccess={() => router.push(COMPANY_GROUP_CONFIG.basePath)}
        historyFetchData={() => companyGroupApi.getHistory(id)}
      />

      <Row className="g-3">
        {/* Overview Specifications Card */}
        <Col xl={12} {...guideAnchor('company-group/detail.overview')}>
          <DetailsCard title="Company Group Overview">
            <DetailsField label="Group Name" value={details?.name} />

            {headquartersDisplay && (
              <DetailsField label="Headquarters">
                <span className="d-flex align-items-center gap-1">
                  <IconifyIcon
                    icon="solar:map-point-broken"
                    className="fs-14 text-muted flex-shrink-0"
                  />
                  <span>{headquartersDisplay}</span>
                </span>
              </DetailsField>
            )}

            {details?.founded_date && (
              <DetailsField
                label="Founded Date"
                value={formatDateText(details.founded_date)}
                fontMonospace
              />
            )}

            {formattedWebsite && (
              <DetailsField label="Website">
                <a
                  href={safeHref(formattedWebsite)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary d-inline-flex align-items-center gap-1 text-decoration-none"
                >
                  <span>
                    {details.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                  </span>
                  <IconifyIcon icon="solar:arrow-right-up-linear" className="fs-12" />
                </a>
              </DetailsField>
            )}

            {details?.description?.trim() && (
              <DetailsField
                label="Description"
                xl={12}
                lg={12}
                md={12}
                sm={12}
                value={details.description.trim()}
              />
            )}
          </DetailsCard>
        </Col>

        {/* Brand & Logo Assets Card */}
        <Col xl={12} {...guideAnchor('company-group/detail.brand')}>
          <BrandAssetsGalleryCard
            record={details}
            specs={GROUP_BRAND_ASSET_SPECS}
            title="Brand & Logo Assets"
          />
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
        record={details}
        onSuccess={reload}
      />

      {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </PageAccessGuard>
  );
}
