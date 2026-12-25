'use client';

import React from 'react';
import { subAnchor } from '@/core';
import LocationTransferFormModal from '../../_shared/LocationTransferFormModal';
import { workingLocationTransferRequestApi } from '../utils/workingLocationTransferRequestApi';
import {
  createWorkingLocationTransferRequestSchema,
  editWorkingLocationTransferRequestSchema,
  buildWorkingLocationTransferRequestPayload,
} from '../schemas/workingLocationTransferRequestSchema';

export default function WorkingLocationTransferRequestFormModal({
  record = null,
  isEdit = Boolean(record),
  guideId: propGuideId,
  ...props
}) {
  const guideId =
    propGuideId ||
    (isEdit
      ? 'employee-working-location-transfer-request.edit'
      : 'employee-working-location-transfer-request.create');

  return (
    <LocationTransferFormModal
      {...props}
      record={record}
      isEdit={isEdit}
      guideId={guideId}
      utilsApi={workingLocationTransferRequestApi.getUtils}
      schema={
        isEdit
          ? editWorkingLocationTransferRequestSchema
          : createWorkingLocationTransferRequestSchema
      }
      buildPayload={buildWorkingLocationTransferRequestPayload}
      requireEmployee={false}
      allowCompanyChangeOnEdit={true}
      minTodayOnCreate={true}
      companyGuideProps={subAnchor(guideId, 'field.target_company')}
      title={
        isEdit
          ? 'Edit Working Location Transfer Request'
          : 'Create Working Location Transfer Request'
      }
      submitLabel={isEdit ? 'Save Changes' : 'Create Request'}
      reasonPlaceholder="Explain why you are requesting to transfer your working location (e.g., project relocation, personal grounds, site requirements)..."
    />
  );
}
