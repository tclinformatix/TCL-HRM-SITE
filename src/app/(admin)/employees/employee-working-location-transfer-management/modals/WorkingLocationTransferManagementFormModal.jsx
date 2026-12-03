'use client';

import React from 'react';
import LocationTransferFormModal from '../../_shared/LocationTransferFormModal';
import { workingLocationTransferManagementApi } from '../utils/workingLocationTransferManagementApi';
import {
  createWorkingLocationTransferManagementSchema,
  editWorkingLocationTransferManagementSchema,
  buildWorkingLocationTransferManagementPayload,
} from '../schemas/workingLocationTransferManagementSchema';

export default function WorkingLocationTransferManagementFormModal({
  record = null,
  isEdit = Boolean(record),
  guideId,
  ...props
}) {
  const effectiveGuideId =
    guideId ||
    (isEdit
      ? 'employee-working-location-transfer-management.edit'
      : 'employee-working-location-transfer-management.create');

  return (
    <LocationTransferFormModal
      {...props}
      record={record}
      isEdit={isEdit}
      guideId={effectiveGuideId}
      utilsApi={workingLocationTransferManagementApi.getUtils}
      schema={
        isEdit
          ? editWorkingLocationTransferManagementSchema
          : createWorkingLocationTransferManagementSchema
      }
      buildPayload={buildWorkingLocationTransferManagementPayload}
      requireEmployee={true}
      allowCompanyChangeOnEdit={false}
      minTodayOnCreate={false}
      title={isEdit ? 'Edit Working Location Transfer' : 'Create Working Location Transfer Request'}
      submitLabel={isEdit ? 'Save Changes' : 'Create Transfer Request'}
      reasonPlaceholder={
        isEdit
          ? 'Explain why you are modifying this transfer request...'
          : 'Explain the reason for transferring the employee working location...'
      }
    />
  );
}
