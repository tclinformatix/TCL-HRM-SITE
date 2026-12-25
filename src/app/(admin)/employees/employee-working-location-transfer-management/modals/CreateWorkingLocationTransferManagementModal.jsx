'use client';

import React from 'react';
import WorkingLocationTransferManagementFormModal from './WorkingLocationTransferManagementFormModal';

export default function CreateWorkingLocationTransferManagementModal(props) {
  return (
    <WorkingLocationTransferManagementFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'employee-working-location-transfer-management.create'}
    />
  );
}
