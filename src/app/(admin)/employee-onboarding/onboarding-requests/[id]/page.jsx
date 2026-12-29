'use client';

import React, { useState } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { AppButton, CrudDetailsPage, guideAnchor, showToast } from '@/core';
import SignatoryCard, { hasSignatoryData } from '@/components/signatory/SignatoryCard';

import { ONBOARDING_REQUESTS_CONFIG } from '../config/module.config';
import { ONBOARDING_REQUEST_DETAIL_CONFIG } from '../config/detail.config';
import { onboardingRequestApi } from '../utils/onboardingRequestApi';
import RequestedChanges from '../components/RequestedChanges';

function RequestActions({ record, can, reload }) {
  const router = useRouter();
  const [sending, setSending] = useState(false);

  const handleResend = async () => {
    setSending(true);
    try {
      const response = await onboardingRequestApi.resend(record.id);
      showToast(response?.message || 'Sent for approval.', 'success');
    } catch (error) {
      showToast(error?.message || 'Could not send the request.', 'danger');
    } finally {
      setSending(false);
      await reload();
    }
  };

  return (
    <>
      {record?.employee_exists && (
        <AppButton
          {...guideAnchor('onboarding-requests/detail.view_employee')}
          variant="outline-primary"
          size="sm"
          icon="solar:user-broken"
          onClick={() =>
            router.push(`/employees/${record.employee_code}?company_id=${record.company}`)
          }
        >
          View Employee
        </AppButton>
      )}
      {record?.can_resend && can?.update && (
        <AppButton
          {...guideAnchor('onboarding-requests/detail.resend')}
          variant="primary"
          size="sm"
          icon="solar:refresh-broken"
          loading={sending}
          onClick={handleResend}
        >
          {record.apply_error ? 'Try Again' : 'Send for Approval'}
        </AppButton>
      )}
      {record?.can_resubmit && can?.update && (
        <AppButton
          {...guideAnchor('onboarding-requests/detail.edit_resubmit')}
          variant="primary"
          size="sm"
          icon="solar:pen-broken"
          onClick={() =>
            router.push(
              `${ONBOARDING_REQUESTS_CONFIG.basePath}/${record.id}/edit?company=${record.company}`
            )
          }
        >
          Edit &amp; Resubmit
        </AppButton>
      )}
    </>
  );
}

function RequestProblem({ record }) {
  if (record?.apply_error) {
    return (
      <Alert variant="danger">
        <strong>Approved, but it could not be applied.</strong> {record.apply_error}
      </Alert>
    );
  }
  if (record?.routing_error) {
    return (
      <Alert variant="warning">
        <strong>The signatories have not received this request.</strong> {record.routing_error}
      </Alert>
    );
  }
  return null;
}

/**
 * Onboarding Request Details Page
 */
export default function OnboardingRequestDetailsPage() {
  return (
    <CrudDetailsPage
      config={ONBOARDING_REQUESTS_CONFIG}
      detailConfig={ONBOARDING_REQUEST_DETAIL_CONFIG}
      api={onboardingRequestApi}
      headerExtra={({ record, can, reload }) => (
        <RequestActions record={record} can={can} reload={reload} />
      )}
      beforeSections={({ record }) => <RequestProblem record={record} />}
      afterSections={({ record, reload }) => (
        <>
          <RequestedChanges record={record} />
          {hasSignatoryData(record?.signatory_details) && (
            <Row className="g-3 mb-3">
              <Col xl={12}>
                <SignatoryCard
                  signatoryData={record.signatory_details}
                  signatory_history={record.signatory_history || {}}
                  isHrm
                  onActionSuccess={reload}
                />
              </Col>
            </Row>
          )}
        </>
      )}
    />
  );
}
