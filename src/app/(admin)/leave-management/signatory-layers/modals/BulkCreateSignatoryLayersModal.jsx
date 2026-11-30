'use client';

import React, { useEffect } from 'react';
import { Row, Col, Card, CardBody } from 'react-bootstrap';
import { useForm, useWatch, useFieldArray } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFMultiSelectDropdown,
  AppButton,
  AppBadge,
  IconifyIcon,
  zodResolver,
} from '@/core';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';
import { bulkCreateSignatoryLayersSchema } from '../config/form.config';
import { guideAnchor } from '@/guidance/anchor';

/**
 * BulkCreateSignatoryLayersModal
 * Modernized bulk creation modal for applying approval layers across multiple leave policies.
 */
export default function BulkCreateSignatoryLayersModal({
  show,
  onHide,
  onSubmit,
  preselectedCompany = '',
  preselectedLocation = '',
  preselectedDepartment = '',
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(bulkCreateSignatoryLayersSchema),
    defaultValues: {
      company: preselectedCompany ? String(preselectedCompany) : '',
      signatory_location: preselectedLocation ? String(preselectedLocation) : '',
      signatory_department: preselectedDepartment ? String(preselectedDepartment) : '',
      leave_policies: [],
      layers: [{ signatories: [] }],
    },
  });

  const { reset, setValue, control } = form;
  const watchedCompany = useWatch({ control, name: 'company' });
  const watchedLocation = useWatch({ control, name: 'signatory_location' });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'layers',
  });

  useEffect(() => {
    if (show) {
      reset({
        company: preselectedCompany ? String(preselectedCompany) : '',
        signatory_location: preselectedLocation ? String(preselectedLocation) : '',
        signatory_department: preselectedDepartment ? String(preselectedDepartment) : '',
        leave_policies: [],
        layers: [{ signatories: [] }],
      });
    }
  }, [show, reset, preselectedCompany, preselectedLocation, preselectedDepartment]);

  const handleCompanyChange = () => {
    setValue('signatory_location', '');
    setValue('signatory_department', '');
    setValue('leave_policies', []);
    replace([{ signatories: [] }]);
  };

  const handleLocationChange = () => {
    setValue('signatory_department', '');
  };

  const handleSubmit = (values) => {
    const payload = {
      leave_policies: (values.leave_policies || []).map((id) => parseInt(id, 10)),
      signatory_location: parseInt(values.signatory_location, 10),
      layers: (values.layers || []).map((layer) => ({
        signatories: (layer.signatories || [])
          .map((id) => String(id).trim())
          .filter(Boolean),
      })),
    };

    if (
      values.signatory_department !== '' &&
      values.signatory_department !== null &&
      values.signatory_department !== undefined
    ) {
      payload.signatory_department = parseInt(values.signatory_department, 10);
    }

    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-20 text-primary" />
          <span>Bulk Create Signatory Layers</span>
        </div>
      }
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create All Layers"
      guideId="leave-signatory-layers.bulk"
    >
      <Row className="g-3">
        {/* Company Field */}
        <RHFCompanyField
          name="company"
          utilsApi={signatoryLayerApi.getUtils}
          onValueChange={handleCompanyChange}
          required
          {...guideAnchor('leave-signatory-layers.bulk.field.company')}
        />

        {/* Location & Department */}
        <Col md={6} {...guideAnchor('leave-signatory-layers.bulk.field.signatory_location')}>
          <RHFDropdown
            name="signatory_location"
            type="location"
            label="Signatory Location"
            companyId={watchedCompany}
            utilsApi={signatoryLayerApi.getUtils}
            onValueChange={handleLocationChange}
            required
            disabled={!watchedCompany}
          />
        </Col>

        <Col md={6} {...guideAnchor('leave-signatory-layers.bulk.field.signatory_department')}>
          <RHFDropdown
            name="signatory_department"
            type="department"
            label="Signatory Department (Optional)"
            placeholder="All Departments"
            companyId={watchedCompany}
            dependencies={{ locationId: watchedLocation }}
            utilsApi={signatoryLayerApi.getUtils}
            disabled={!watchedCompany}
            isClearable
          />
        </Col>

        {/* Leave Policies Multi-Select */}
        <Col md={12} {...guideAnchor('leave-signatory-layers.bulk.field.leave_policies')}>
          <RHFMultiSelectDropdown
            name="leave_policies"
            type="leave_policy"
            label="Target Leave Policies"
            placeholder="Select all leave policies that will receive these signatory layers..."
            companyId={watchedCompany}
            reloadKey={watchedCompany}
            formatOption={(item) => ({
              label: item?.leave_type || item?.name || `Policy #${item?.id}`,
              badge: item?.short_code || undefined,
            })}
            utilsApi={signatoryLayerApi.getUtils}
            required
            disabled={!watchedCompany}
          />
        </Col>

        {/* Sequential Signatory Layers Builder */}
        <Col md={12}>
          <div className="d-flex align-items-center justify-content-between mt-2 mb-2">
            <div className="d-flex align-items-center gap-2">
              <span className="fw-semibold text-dark fs-14">Approval Workflow Hierarchy</span>
              <AppBadge variant="primary" size="sm" pill>
                {fields.length} {fields.length === 1 ? 'Layer' : 'Layers'}
              </AppBadge>
            </div>
            <AppButton
              {...guideAnchor('leave-signatory-layers.bulk.field.add_layer')}
              variant="outline-primary"
              size="sm"
              onClick={() => append({ signatories: [] })}
              icon="solar:add-circle-broken"
              disabled={!watchedCompany || submitting}
            >
              Add Layer
            </AppButton>
          </div>

          <div {...guideAnchor('leave-signatory-layers.bulk.field.layers')} className="d-flex flex-column gap-3">
            {fields.map((fieldItem, idx) => (
              <Card key={fieldItem.id} className="border shadow-none bg-light bg-opacity-40 mb-0">
                <CardBody className="p-3">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <AppBadge variant="primary" size="sm">
                        Layer {idx + 1}
                      </AppBadge>
                      <span className="text-muted fs-12">
                        {idx === 0 ? 'First Approvers' : `Approval Stage ${idx + 1}`}
                      </span>
                    </div>

                    {fields.length > 1 && (
                      <AppButton
                        variant="link"
                        size="sm"
                        className="text-danger p-0 fs-12 text-decoration-none d-inline-flex align-items-center gap-1"
                        icon="solar:trash-bin-trash-broken"
                        disabled={submitting}
                        onClick={() => remove(idx)}
                      >
                        Remove Layer
                      </AppButton>
                    )}
                  </div>

                  <RHFMultiSelectDropdown
                    name={`layers.${idx}.signatories`}
                    type="employee"
                    label={`Signatories for Layer ${idx + 1}`}
                    placeholder={`Select signatories for Layer ${idx + 1}...`}
                    companyId={watchedCompany}
                    reloadKey={watchedCompany}
                    utilsApi={signatoryLayerApi.getUtils}
                    required
                    disabled={!watchedCompany}
                  />
                </CardBody>
              </Card>
            ))}
          </div>
        </Col>
      </Row>
    </CrudModal>
  );
}
