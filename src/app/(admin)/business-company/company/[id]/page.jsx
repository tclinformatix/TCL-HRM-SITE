'use client';

import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import {
  CrudDetailsPage,
  SmartTableSection,
  AppButton,
  IconifyIcon,
  guideAnchor,
} from '@/core';
import {
  BrandAssetsGalleryCard,
  COMPANY_BRAND_ASSET_SPECS,
} from '@/components/business-company/BrandAssets';

import { COMPANY_CONFIG } from '../config/module.config';
import { COMPANY_DETAIL_CONFIG } from '../config/detail.config';
import { companyApi } from '../utils/companyApi';
import EditCompanyModal from '../modals/EditCompanyModal';

/**
 * Company Details Page
 * Powered by @/core CrudDetailsPage, BrandAssetsGalleryCard, and sister companies table.
 */
export default function CompanyDetailsPage() {
  const router = useRouter();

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

  return (
    <CrudDetailsPage
      config={COMPANY_CONFIG}
      detailConfig={COMPANY_DETAIL_CONFIG}
      api={companyApi}
      EditModal={EditCompanyModal}
      afterSections={({ record }) => (
        <Row className="g-3 mb-3">
          <Col xl={12} {...guideAnchor('company/detail.brand')}>
            <BrandAssetsGalleryCard
              record={record}
              specs={COMPANY_BRAND_ASSET_SPECS}
            />
          </Col>

          {Array.isArray(record?.sister_companies) && record.sister_companies.length > 0 && (
            <Col xl={12} {...guideAnchor('company/detail.sisters')}>
              <SmartTableSection
                title="Sister Companies in Group"
                titleIcon="solar:buildings-2-broken"
                data={record.sister_companies}
                columns={sisterColumns}
                showSerial={true}
                emptyText="No sister companies associated with this company group."
              />
            </Col>
          )}
        </Row>
      )}
    />
  );
}
