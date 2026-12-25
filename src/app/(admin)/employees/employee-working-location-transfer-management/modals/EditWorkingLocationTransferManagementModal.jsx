'use client';

import React from 'react';
import WorkingLocationTransferManagementFormModal from './WorkingLocationTransferManagementFormModal';

export default function EditWorkingLocationTransferManagementModal(props) {
  return (
    <WorkingLocationTransferManagementFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'employee-working-location-transfer-management.edit'}
    />
  );
}
