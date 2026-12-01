'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Row, Col, Form } from 'react-bootstrap';
import { useQueryClient } from '@tanstack/react-query';
import { AppModal, IconifyIcon, formatCurrency, showToast } from '@/core';
import { salaryStructureApi } from '../utils/salaryStructureApi';
import { SALARY_STRUCTURE_CONFIG } from '../config/module.config';

/**
 * Self-Contained Modal for Cloning Salary Structures.
 *
 * Encapsulates:
 * - Structure name prompt with automatic `${name} (Copy)` default
 * - Internal mutation handling, loading states, and error toasts
 * - TanStack query cache invalidation on success
 * - Automatic routing to the cloned structure's details page for Archetype A workflow
 */
export default function CloneSalaryStructureModal({
  show,
  onHide,
  record = null,
  onConfirm: parentOnConfirm,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [cloneName, setCloneName] = useState('');
  const [internalSubmitting, setInternalSubmitting] = useState(false);

  useEffect(() => {
    if (show && record) {
      setCloneName(record.structure_name ? `${record.structure_name} (Copy)` : '');
    }
  }, [show, record]);

  const handleConfirm = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!record?.id || internalSubmitting || parentSubmitting || !cloneName.trim()) return;

    if (typeof parentOnConfirm === 'function') {
      return parentOnConfirm(record, { structure_name: cloneName.trim() });
    }

    setInternalSubmitting(true);
    try {
      const res = await salaryStructureApi.clone(record.id, { structure_name: cloneName.trim() });
      queryClient.invalidateQueries({ queryKey: [SALARY_STRUCTURE_CONFIG.queryKey] });
      showToast(
        res?.detail || res?.message || `Salary structure "${cloneName.trim()}" cloned successfully.`,
        'success'
      );
      onHide();
      if (typeof onSuccess === 'function') {
        onSuccess(res);
      } else {
        const newId = res?.id || res?.data?.id || res?.pk;
        if (newId) {
          router.push(`${SALARY_STRUCTURE_CONFIG.basePath}/${newId}`);
        }
      }
    } catch (err) {
      const errorMsg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        'Failed to clone salary structure.';
      showToast(errorMsg, 'danger');
    } finally {
      setInternalSubmitting(false);
    }
  };

  const isSubmitting = internalSubmitting || parentSubmitting;
  const isHourly = record?.salary_type === 'HOURLY';
  const rateOrSalary = isHourly ? record?.hourly_rate : record?.base_salary;

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Clone Salary Structure"
      size="md"
      onSubmit={handleConfirm}
      submitLabel="Clone Structure"
      submitIcon="solar:copy-broken"
      submitVariant="primary"
      submitting={isSubmitting}
      submitDisabled={!record?.id || !cloneName.trim() || isSubmitting}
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
          Are you sure you want to clone this salary structure? A new duplicate record will be created.
        </p>
      </div>

      <Form.Group className="mb-3">
        <Form.Label className="fs-12 fw-medium text-body-emphasis">
          New Structure Name <span className="text-danger">*</span>
        </Form.Label>
        <Form.Control
          type="text"
          value={cloneName}
          onChange={(e) => setCloneName(e.target.value)}
          placeholder="Enter cloned structure name"
          autoFocus
        />
      </Form.Group>

      {record && (
        <div className="bg-body-tertiary p-3 rounded border">
          <Row className="g-2 fs-13">
            <Col xs={4} className="text-muted">
              Source Name:
            </Col>
            <Col xs={8} className="fw-semibold text-body-emphasis">
              {record.structure_name}
            </Col>

            <Col xs={4} className="text-muted">
              Salary Grade:
            </Col>
            <Col xs={8} className="text-body-emphasis">
              {record.salary_grade_name || record.salary_grade_details?.grade_name}
            </Col>

            <Col xs={4} className="text-muted">
              Salary Type:
            </Col>
            <Col xs={8} className="text-body-emphasis">
              {isHourly ? 'Hourly Rate' : 'Base Salary'}
            </Col>

            {rateOrSalary && (
              <>
                <Col xs={4} className="text-muted">
                  {isHourly ? 'Hourly Rate:' : 'Base Salary:'}
                </Col>
                <Col xs={8} className="font-monospace fw-medium text-body-emphasis">
                  {formatCurrency(rateOrSalary)}
                  {isHourly && ' / hr'}
                </Col>
              </>
            )}

            <Col xs={4} className="text-muted">
              Components:
            </Col>
            <Col xs={8} className="text-body-emphasis">
              {record.allowances_count ?? record.allowances?.length ?? 0} Allowances,{' '}
              {record.deductions_count ?? record.deductions?.length ?? 0} Deductions
            </Col>

            {record.company_details?.name && (
              <>
                <Col xs={4} className="text-muted">
                  Company:
                </Col>
                <Col xs={8} className="text-body-emphasis">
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
