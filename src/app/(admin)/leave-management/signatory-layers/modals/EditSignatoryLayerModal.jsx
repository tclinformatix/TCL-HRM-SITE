'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFMultiSelectDropdown,
  AppBadge,
  zodResolver,
  subAnchor,
} from '@/core';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';
import { editSignatoryLayerSchema } from '../config/form.config';

const extractCompanyId = (rec, propCompanyId, urlCompanyId) => {
  const candidates = [
    rec?.company_id,
    rec?.company?.id,
    typeof rec?.company === 'string' || typeof rec?.company === 'number' ? rec.company : null,
    rec?.company_leave_policy?.company_id,
    rec?.company_leave_policy?.company?.id,
    typeof rec?.company_leave_policy?.company === 'string' ||
    typeof rec?.company_leave_policy?.company === 'number'
      ? rec.company_leave_policy.company
      : null,
    propCompanyId,
    urlCompanyId,
  ];
  const found = candidates.find((c) => c !== undefined && c !== null && c !== '');
  return found !== undefined ? String(found) : '';
};

const normalizeSignatoryItems = (signatories = []) =>
  (Array.isArray(signatories) ? signatories : [])
    .filter((s) => s && typeof s === 'object')
    .map((s) => {
      const id = String(s.employee_id || s.id || '');
      const name = s.name || s.employee_full_name || id;
      return { ...s, id, employee_id: s.employee_id || id, name };
    })
    .filter((s) => Boolean(s.id));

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
  guideId = 'leave-signatory-layers/detail.edit',
}) {
  const searchParams = useSearchParams();
  const urlCompanyId = searchParams?.get('company_id') || searchParams?.get('company') || '';

  const [detailedState, setDetailedState] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const activeRecord =
    detailedState && record?.id && String(detailedState.recordId) === String(record.id)
      ? detailedState.data
      : record;
  const resolvedCompanyId = extractCompanyId(activeRecord, companyId, urlCompanyId);
  const resolvedLocationId = String(
    activeRecord?.signatory_location?.id || activeRecord?.signatory_location || ''
  );

  const initialSignatoryItems = useMemo(
    () => normalizeSignatoryItems(activeRecord?.signatories),
    [activeRecord?.signatories]
  );

  const form = useForm({
    resolver: zodResolver(editSignatoryLayerSchema),
    defaultValues: {
      signatory_department: '',
      signatories: [],
    },
  });

  const { reset } = form;

  // Fetch full details when opened only if the passed record is missing signatories detail
  useEffect(() => {
    if (!show || !record?.id) {
      setDetailedState(null);
      setLoadingDetails(false);
      return undefined;
    }

    const populate = (data) => {
      const deptId = data?.signatory_department?.id || data?.signatory_department || '';
      const sigs = (Array.isArray(data?.signatories) ? data.signatories : [])
        .map((s) => String(s?.employee_id || s?.id || s))
        .filter(Boolean);
      reset({
        signatory_department: deptId ? String(deptId) : '',
        signatories: sigs,
      });
    };

    const hasFullDetails =
      Array.isArray(record?.signatories) &&
      (record.signatories.length === 0 || typeof record.signatories[0] === 'object') &&
      Boolean(extractCompanyId(record, companyId, urlCompanyId));

    if (hasFullDetails) {
      setLoadingDetails(false);
      setDetailedState({ recordId: record.id, data: record });
      populate(record);
      return undefined;
    }

    let isMounted = true;
    const targetRecordId = record.id;
    const fetchFull = async () => {
      setLoadingDetails(true);
      try {
        const fullData = await signatoryLayerApi.getById(targetRecordId);
        if (!isMounted) return;
        setDetailedState({ recordId: targetRecordId, data: fullData });
        populate(fullData);
      } catch (err) {
        console.error('Failed to load layer details for edit:', err);
        if (isMounted) {
          populate(record);
        }
      } finally {
        if (isMounted) setLoadingDetails(false);
      }
    };

    fetchFull();

    return () => {
      isMounted = false;
    };
  }, [show, record, companyId, urlCompanyId, reset]);

  const handleSubmit = (values) => {
    const payload = {
      signatories: (values.signatories || []).map((id) => String(id).trim()).filter(Boolean),
      signatory_department:
        values.signatory_department !== '' &&
        values.signatory_department !== null &&
        values.signatory_department !== undefined
          ? Number(values.signatory_department)
          : null,
    };
    onSubmit?.(payload, form);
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
      submitting={submitting}
      loading={loadingDetails}
      submitLabel="Update Layer"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Read-Only Context Information Strip */}
        <Col md={12}>
          <div className="p-3 rounded bg-body-tertiary border d-flex flex-wrap gap-3 align-items-center justify-content-between">
            <div>
              <span className="text-muted fs-12 d-block">Leave Policy</span>
              <span className="fw-semibold text-body fs-13">{policyName}</span>
            </div>
            <div>
              <span className="text-muted fs-12 d-block">Layer Level</span>
              <AppBadge variant="primary" size="sm">
                Layer {activeRecord?.signatory_layer || '—'}
              </AppBadge>
            </div>
            <div>
              <span className="text-muted fs-12 d-block">Location</span>
              <span className="fw-semibold text-body fs-13">
                {activeRecord?.signatory_location?.name || '—'}
              </span>
            </div>
          </div>
        </Col>

        {/* Department Selection */}
        <Col md={12} {...subAnchor(guideId, 'field.signatory_department')}>
          <RHFDropdown
            name="signatory_department"
            type="department"
            label="Signatory Department (Optional)"
            placeholder="All Departments"
            companyId={resolvedCompanyId}
            dependencies={{ locationId: resolvedLocationId }}
            utilsApi={signatoryLayerApi.getUtils}
            disabled={!resolvedCompanyId}
            isClearable
          />
        </Col>

        {/* Signatories Multi-Select */}
        <Col md={12} {...subAnchor(guideId, 'field.signatories')}>
          <RHFMultiSelectDropdown
            name="signatories"
            type="employee"
            label="Assigned Signatories"
            placeholder="Search and select one or more signatory employees..."
            companyId={resolvedCompanyId}
            reloadKey={resolvedCompanyId}
            initialSelectedItems={initialSignatoryItems}
            utilsApi={signatoryLayerApi.getUtils}
            required
            disabled={!resolvedCompanyId}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
