'use client';

import React, { useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { CrudDetailsPage, SmartTableSection, guideAnchor } from '@/core';
import {
  BrandAssetsGalleryCard,
  COMPANY_BRAND_ASSET_SPECS,
} from '@/components/business-company/BrandAssets';

import { COMPANY_CONFIG } from '../config/module.config';
import { COMPANY_DETAIL_CONFIG } from '../config/detail.config';
import { companyApi } from '../utils/companyApi';
import { useSisterCompanyTableConfig } from '../hooks/useSisterCompanyTableConfig';
import EditCompanyModal from '../modals/EditCompanyModal';

/**
 * Company Details Page
 * Powered by @/core CrudDetailsPage, BrandAssetsGalleryCard, and sister companies table.
 */
export default function CompanyDetailsPage() {
  const router = useRouter();

  const handleViewSisterCompany = useCallback(
    (row) => {
      if (row?.id) router.push(`/business-company/company/${row.id}`);
    },
    [router]
  );

  const { columns: sisterColumns } = useSisterCompanyTableConfig({
    onViewCompany: handleViewSisterCompany,
  });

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
