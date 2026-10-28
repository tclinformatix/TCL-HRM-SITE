'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFMultiSelectDropdown,
  AppBadge,
  zodResolver,
} from '@/core';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';
import { editSignatoryLayerSchema } from '../config/form.config';

/**
 * EditSignatoryLayerModal
 * Autonomous modal for updating an existing leave signatory layer.
 */
export default function EditSignatoryLayerModal({
  show,
  onHide,
  onSubmit,
  record = null,
  companyId = '',
  submitting = false,
}) {
  const [detailedRecord, setDetailedRecord] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const activeRecord = detailedRecord || record;
  const resolvedCompanyId = String(
    activeRecord?.company_id || activeRecord?.company?.id || companyId || ''
  );
  const resolvedLocationId = String(
    activeRecord?.signatory_location?.id || activeRecord?.signatory_location || ''
  );

  const form = useForm({
    resolver: zodResolver(editSignatoryLayerSchema),
    defaultValues: {
      signatory_department: '',
      signatories: [],
    },
  });

  const { reset } = form;

  // Fetch full details when opened if needed
  useEffect(() => {
    if (!show || !record?.id) {
      setDetailedRecord(null);
      return;
    }

    let isMounted = true;
    const fetchFull = async () => {
      setLoadingDetails(true);
      try {
        const fullData = await signatoryLayerApi.getById(record.id);
        if (!isMounted) return;
        setDetailedRecord(fullData);
        const deptId = fullData?.signatory_department?.id || fullData?.signatory_department || '';
        const sigs = (fullData?.signatories || []).map((s) => String(s.employee_id || s.id || s));
        reset({
          signatory_department: deptId ? String(deptId) : '',
          signatories: sigs,
        });
      } catch (err) {
        console.error('Failed to load layer details for edit:', err);
        // Fallback to record prop
        if (isMounted) {
          const deptId = record?.signatory_department?.id || record?.signatory_department || '';
          const sigs = (record?.signatories || []).map((s) => String(s.employee_id || s.id || s));
          reset({
            signatory_department: deptId ? String(deptId) : '',
            signatories: sigs,
          });
        }
      } finally {
        if (isMounted) setLoadingDetails(false);
      }
    };

    fetchFull();

    return () => {
      isMounted = false;
    };
  }, [show, record?.id, reset]);

  const handleSubmit = (values) => {
    const payload = {
      signatories: (values.signatories || []).map(String),
      signatory_department: values.signatory_department ? Number(values.signatory_department) : null,
    };
    onSubmit?.(activeRecord?.id, payload);
  };

  const policyName =
    activeRecord?.company_leave_policy?.leave_type ||
    activeRecord?.company_leave_policy?.name ||
    '—';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit Signatory Layer (Layer ${activeRecord?.signatory_layer || ''})`}
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting || loadingDetails}
      submitLabel="Update Layer"
    >
      {loadingDetails ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <div className="text-muted fs-13 mt-2">Loading layer details...</div>
        </div>
      ) : (
        <Row className="g-3">
          {/* Read-Only Context Information Strip */}
          <Col md={12}>
            <div className="p-3 rounded bg-light border d-flex flex-wrap gap-3 align-items-center justify-content-between">
              <div>
                <span className="text-muted fs-12 d-block">Leave Policy</span>
                <span className="fw-semibold text-dark fs-13">{policyName}</span>
              </div>
              <div>
                <span className="text-muted fs-12 d-block">Layer Level</span>
                <AppBadge variant="primary" size="sm">
                  Layer {activeRecord?.signatory_layer || '—'}
                </AppBadge>
              </div>
              <div>
                <span className="text-muted fs-12 d-block">Location</span>
                <span className="fw-semibold text-dark fs-13">
                  {activeRecord?.signatory_location?.name || '—'}
                </span>
              </div>
            </div>
          </Col>

          {/* Department Selection */}
          <Col md={12}>
            <RHFDropdown
              name="signatory_department"
              type="department"
              label="Signatory Department (Optional)"
              placeholder="All Departments"
              companyId={resolvedCompanyId}
              dependencies={{ locationId: resolvedLocationId }}
              utilsApi={signatoryLayerApi.getUtils}
              disabled={!resolvedCompanyId}
              clearable
            />
          </Col>

          {/* Signatories Multi-Select */}
          <Col md={12}>
            <RHFMultiSelectDropdown
              name="signatories"
              type="employee"
              label="Assigned Signatories"
              placeholder="Search and select one or more signatory employees..."
              companyId={resolvedCompanyId}
              utilsApi={signatoryLayerApi.getUtils}
              required
              disabled={!resolvedCompanyId}
            />
          </Col>
        </Row>
      )}
    </CrudModal>
  );
}
