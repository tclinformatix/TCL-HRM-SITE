'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import { salaryGradeApi } from '../utils/salaryGradeApi';
import { SALARY_GRADE_CONFIG } from '../config/module.config';
import { showToast } from '@/utils/toast';

export default function CloneSalaryGradeModal({
  show,
  onHide,
  record = null,
  onConfirm: parentOnConfirm,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => salaryGradeApi.clone(record?.id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [SALARY_GRADE_CONFIG.queryKey] });
      const toastMsg =
        data?.detail ||
        data?.message ||
        data?.msg ||
        `Salary grade "${record?.grade_name || ''}" cloned successfully.`;
      showToast(toastMsg, 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      showToast(err.message || 'Failed to clone salary grade.', 'danger');
    },
  });

  const handleConfirm = (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!record?.id) return;

    if (typeof parentOnConfirm === 'function') {
      parentOnConfirm(record);
    } else {
      mutation.mutate();
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Clone Salary Grade"
      size="md"
      onSubmit={handleConfirm}
      submitLabel="Clone Grade"
      submitIcon="solar:copy-broken"
      submitVariant="primary"
      submitting={isSubmitting}
      submitDisabled={!record?.id || isSubmitting}
    >
      <div className="text-center mb-3">
        <div
          className="avatar-lg rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center"
          style={{ width: '56px', height: '56px', backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
        >
          <IconifyIcon
            icon="solar:copy-broken"
            className="text-primary"
            style={{ fontSize: '32px' }}
          />
        </div>
        <h5 className="fs-15 mb-1">Confirm Clone Operation</h5>
        <p className="text-muted fs-12 mb-0">
          Are you sure you want to clone this salary grade? A duplicate copy will be created.
        </p>
      </div>

      {record && (
        <div className="bg-light p-3 rounded border">
          <Row className="g-2 fs-13">
            <Col xs={4} className="text-muted">
              Grade Name:
            </Col>
            <Col xs={8} className="fw-semibold text-dark">
              {record.grade_name || '—'}
            </Col>

            <Col xs={4} className="text-muted">
              Grade Code:
            </Col>
            <Col xs={8} className="font-monospace fw-medium text-dark">
              {record.grade_code || '—'}
            </Col>

            <Col xs={4} className="text-muted">
              Salary Range:
            </Col>
            <Col xs={8} className="font-monospace fw-medium text-dark">
              {formatCurrency(record.min_salary)} – {formatCurrency(record.max_salary)}
            </Col>

            {record.company_details?.name && (
              <>
                <Col xs={4} className="text-muted">
                  Company:
                </Col>
                <Col xs={8} className="text-dark">
                  {record.company_details.name}
                </Col>
              </>
            )}
          </Row>
        </div>
      )}
    </AppModal>
  );
}
