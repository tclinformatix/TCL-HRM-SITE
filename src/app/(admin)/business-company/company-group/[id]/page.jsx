'use client';

import React, { useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import {
  CrudDetailsPage,
  IconifyIcon,
  SmartTableSection,
  guideAnchor,
} from '@/core';
import { safeHref } from '@/utils/safeNavigation';
import {
  BrandAssetsGalleryCard,
  GROUP_BRAND_ASSET_SPECS,
} from '@/components/business-company/BrandAssets';

import { COMPANY_GROUP_CONFIG } from '../config/module.config';
import { COMPANY_GROUP_DETAIL_CONFIG } from '../config/detail.config';
import { companyGroupApi, getCountryName } from '../utils/companyGroupApi';
import { useAffiliatedCompanyTableConfig } from '../hooks/useAffiliatedCompanyTableConfig';
import EditCompanyGroupModal from '../modals/EditCompanyGroupModal';

function GroupEditModal({ onSubmit: _onSubmit, submitting: _submitting, ...props }) {
  return <EditCompanyGroupModal {...props} />;
}

export default function CompanyGroupDetailsPage() {
  const router = useRouter();

  const handleViewAffiliatedCompany = useCallback(
    (row) => {
      if (row?.id) router.push(`/business-company/company/${row.id}`);
    },
    [router]
  );

  // Affiliated Companies Sub-Table Configuration
  const { columns: companyColumns } = useAffiliatedCompanyTableConfig({
    onViewCompany: handleViewAffiliatedCompany,
  });

  const getHeadquartersDisplay = (record) => {
    const countryName = getCountryName(record?.headquarters_country);
    return (
      [record?.headquarters_city, countryName !== '—' ? countryName : null]
        .filter(Boolean)
        .join(', ') || null
    );
  };

  const buildSections = (record) => {
    const headquartersDisplay = getHeadquartersDisplay(record);
    const formattedWebsite = record?.website
      ? record.website.startsWith('http://') || record.website.startsWith('https://')
        ? record.website
        : `https://${record.website}`
      : null;

    const fields = [
      { key: 'name', label: 'Group Name' },
      ...(headquartersDisplay
        ? [
            {
              key: 'headquarters',
              label: 'Headquarters',
              render: () => (
                <span className="d-flex align-items-center gap-1">
                  <IconifyIcon
                    icon="solar:map-point-broken"
                    className="fs-14 text-muted flex-shrink-0"
                  />
                  <span>{headquartersDisplay}</span>
                </span>
              ),
            },
          ]
        : []),
      ...(record?.founded_date
        ? [{ key: 'founded_date', label: 'Founded Date', type: 'date', fontMonospace: true }]
        : []),
      ...(formattedWebsite
        ? [
            {
              key: 'website',
              label: 'Website',
              render: () => (
                <a
                  href={safeHref(formattedWebsite)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary d-inline-flex align-items-center gap-1 text-decoration-none"
                >
                  <span>{record.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                  <IconifyIcon icon="solar:arrow-right-up-linear" className="fs-12" />
                </a>
              ),
            },
          ]
        : []),
      ...(record?.description?.trim()
        ? [
            {
              key: 'description',
              label: 'Description',
              xl: 12,
              lg: 12,
              md: 12,
              sm: 12,
              value: record.description.trim(),
            },
          ]
        : []),
    ];

    return [
      {
        key: 'overview',
        title: 'Company Group Overview',
        guideId: 'company-group/detail.overview',
        fields,
      },
    ];
  };

  return (
    <CrudDetailsPage
      config={COMPANY_GROUP_CONFIG}
      detailConfig={COMPANY_GROUP_DETAIL_CONFIG}
      api={companyGroupApi}
      guideId="company-group/detail"
      subtitle={(record) => getHeadquartersDisplay(record) || 'Corporate Holding Group'}
      sections={buildSections}
      EditModal={GroupEditModal}
      afterSections={({ record }) => (
        <Row className="g-3 mt-1">
          <Col xl={12} {...guideAnchor('company-group/detail.brand')}>
            <BrandAssetsGalleryCard
              record={record}
              specs={GROUP_BRAND_ASSET_SPECS}
              title="Brand & Logo Assets"
            />
          </Col>

          <Col xl={12} {...guideAnchor('company-group/detail.companies')}>
            <SmartTableSection
              title="Affiliated Companies"
              titleIcon="solar:buildings-2-broken"
              data={record?.companies || []}
              columns={companyColumns}
              showSerial={true}
              emptyText="No affiliated companies associated with this company group."
              hideSubHeader={false}
            />
          </Col>
        </Row>
      )}
    />
  );
}
