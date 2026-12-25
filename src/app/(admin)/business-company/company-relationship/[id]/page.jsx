'use client';

import React from 'react';
import { Col, Row } from 'react-bootstrap';
import { CrudDetailsPage, guideAnchor } from '@/core';

import { COMPANY_RELATIONSHIP_CONFIG } from '../config/module.config';
import { COMPANY_RELATIONSHIP_DETAIL_CONFIG } from '../config/detail.config';
import { companyRelationshipApi } from '../utils/companyRelationshipApi';
import EditCompanyRelationshipModal from '../modals/EditCompanyRelationshipModal';
import {
  RelationshipFlowHeroCard,
  RelationshipHierarchyNetworkCard,
} from '../components/RelationshipDetailSections';

/**
 * Company Relationship Details Page
 * Powered by @/core CrudDetailsPage + RelationshipFlowHeroCard + RelationshipHierarchyNetworkCard.
 */
export default function CompanyRelationshipDetailsPage() {
  return (
    <CrudDetailsPage
      config={COMPANY_RELATIONSHIP_CONFIG}
      detailConfig={COMPANY_RELATIONSHIP_DETAIL_CONFIG}
      api={companyRelationshipApi}
      EditModal={EditCompanyRelationshipModal}
      beforeSections={({ record }) => (
        <Row className="g-3 mb-3">
          <Col xl={12} {...guideAnchor('company-relationship/detail.flow')}>
            <RelationshipFlowHeroCard details={record} />
          </Col>
        </Row>
      )}
      afterSections={({ record }) => (
        <Row className="g-3 mb-3">
          <Col xl={12} {...guideAnchor('company-relationship/detail.network')}>
            <RelationshipHierarchyNetworkCard details={record} />
          </Col>
        </Row>
      )}
    />
  );
}
