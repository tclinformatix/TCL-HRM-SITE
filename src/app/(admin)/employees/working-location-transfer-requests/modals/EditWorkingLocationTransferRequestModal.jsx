'use client';

import React from 'react';
import WorkingLocationTransferRequestFormModal from './WorkingLocationTransferRequestFormModal';

export default function EditWorkingLocationTransferRequestModal(props) {
  return (
    <WorkingLocationTransferRequestFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'employee-working-location-transfer-request.edit'}
    />
  );
}
