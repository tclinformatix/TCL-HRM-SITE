'use client';

import React from 'react';
import WorkingLocationTransferRequestFormModal from './WorkingLocationTransferRequestFormModal';

export default function CreateWorkingLocationTransferRequestModal(props) {
  return (
    <WorkingLocationTransferRequestFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'employee-working-location-transfer-request.create'}
    />
  );
}
