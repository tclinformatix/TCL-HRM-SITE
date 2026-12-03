'use client';

import React from 'react';
import { Col, Row } from 'react-bootstrap';
import { CrudDetailsPage } from '@/core';
import SignatoryCard, { hasSignatoryData } from '@/components/signatory/SignatoryCard';

import { WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG } from '../config/module.config';
import { WORKING_LOCATION_TRANSFER_MANAGEMENT_DETAIL_CONFIG } from '../config/detail.config';
import { workingLocationTransferManagementApi } from '../utils/workingLocationTransferManagementApi';
import EditWorkingLocationTransferManagementModal from '../modals/EditWorkingLocationTransferManagementModal';

/**
 * Employee Working Location Transfer Management Details Page
 */
export default function WorkingLocationTransferManagementDetailsPage() {
  return (
    <CrudDetailsPage
      config={WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG}
      detailConfig={WORKING_LOCATION_TRANSFER_MANAGEMENT_DETAIL_CONFIG}
      api={workingLocationTransferManagementApi}
      EditModal={EditWorkingLocationTransferManagementModal}
      afterSections={({ record, reload }) =>
        hasSignatoryData(record?.signatory_details) ? (
          <Row className="g-3 mb-3">
            <Col xl={12}>
              <SignatoryCard
                signatoryData={record.signatory_details}
                isHrm={true}
                onActionSuccess={reload}
              />
            </Col>
          </Row>
        ) : null
      }
    />
  );
}
