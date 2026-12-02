'use client';

import React from 'react';
import { CrudDetailsPage, guideAnchor } from '@/core';
import { LEAVE_POLICY_CONFIG } from '../config/module.config';
import { leavePolicyDetailConfig } from '../config/detail.config';
import { leavePolicyApi } from '../utils/leavePolicyApi';
import EditLeavePolicyModal from '../modals/EditLeavePolicyModal';
import ApprovalWorkflowConfig from '../components/ApprovalWorkflowConfig';

/**
 * Leave Policy Details Page Container (Archetype A)
 * Declarative details view driven by CrudDetailsPage and leavePolicyDetailConfig.
 */
export default function LeavePolicyDetailsPage() {
  return (
    <CrudDetailsPage
      config={LEAVE_POLICY_CONFIG}
      detailConfig={leavePolicyDetailConfig}
      api={leavePolicyApi}
      EditModal={EditLeavePolicyModal}
      afterSections={({ record }) =>
        record ? (
          <div className="mb-3" {...guideAnchor('leave-policy/detail.workflow')}>
            <ApprovalWorkflowConfig formData={record} readOnly={true} defaultCollapsed={false} />
          </div>
        ) : null
      }
    />
  );
}
