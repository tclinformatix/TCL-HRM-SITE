'use client';

import React from 'react';
import EmployeeIdSettingsFormModal from './EmployeeIdSettingsFormModal';

export default function EditEmployeeIdSettingsModal(props) {
  return (
    <EmployeeIdSettingsFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'employee-id-settings/detail.edit'}
    />
  );
}
