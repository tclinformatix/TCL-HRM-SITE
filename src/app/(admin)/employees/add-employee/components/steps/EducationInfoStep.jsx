'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import { Controller, useWatch } from 'react-hook-form';
import TextFormInput from '@/components/form/TextFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const EducationInfoStep = ({
  control,
  errors,
  isActive = false,
  uiPermissions = {},
  handleFileChange
}) => {
  const selectedDegree = useWatch({
    control,
    name: 'employee_highest_achieved_degree',
    defaultValue: 'Bachelor'
  });

  const [eduUtils, setEduUtils] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isActive && !eduUtils && !loading) {
      (async () => {
        setLoading(true);
        try {
          const token = secureTokenManager.getToken('access_token');
          const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          };
          const res = await fetch(`${BaseURL}/api/employee/employee/educational-information/utils/?static=true`, { headers });
          if (res.ok) {
            const data = await res.json();
            setEduUtils(data || {});
          }
        } catch (err) {
          console.error('[EducationInfoStep] Failed to fetch utils:', err);
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [isActive, eduUtils, loading]);

  const { educational_qualification_choice = {} } = eduUtils || {};

  const qualificationOptions = Object.entries(educational_qualification_choice).map(([key, val]) => ({
    value: key,
    label: val
  }));

  if (isActive && loading && !eduUtils) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center py-5">
        <Spinner animation="border" variant="primary" className="mb-2" />
        <span className="text-muted fs-13">Loading options...</span>
      </div>
    );
  }

  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Academic Credentials</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={6}>
        <div className="mb-2">
          <label htmlFor="employee_highest_achieved_degree" className="form-label fw-semibold text-dark fs-13">Highest Degree *</label>
          <Controller
            name="employee_highest_achieved_degree"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={qualificationOptions}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Highest Degree"
                name="employee_highest_achieved_degree"
                disabled={uiPermissions.isReadOnly}
                isClearable={false}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_highest_achieving_institution_name"
            placeholder="Enter University/Institution Name"
            label="Institution Name *"
            error={errors.employee_highest_achieving_institution_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Educational Certificates Upload */}
      <Col lg={12} className="mt-4 mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Educational Certificates</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">
            PSC Certificate {selectedDegree === 'PSC' && <span className="text-danger">* (Required)</span>}
          </label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_psc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">
            JSC Certificate {selectedDegree === 'JSC' && <span className="text-danger">* (Required)</span>}
          </label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_jsc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">
            SSC Certificate {selectedDegree === 'SSC' && <span className="text-danger">* (Required)</span>}
          </label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_ssc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">
            HSC Certificate {selectedDegree === 'HSC' && <span className="text-danger">* (Required)</span>}
          </label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_hsc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">
            Diploma Certificate {selectedDegree === 'Diploma' && <span className="text-danger">* (Required)</span>}
          </label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_diploma_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">
            Bachelor Certificate {selectedDegree === 'Bachelor' && <span className="text-danger">* (Required)</span>}
          </label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_bachelor_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">
            Master Certificate {selectedDegree === 'Master' && <span className="text-danger">* (Required)</span>}
          </label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_master_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">
            PhD Certificate {selectedDegree === 'PhD' && <span className="text-danger">* (Required)</span>}
          </label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_phd_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
    </Row>
  );
};

export default EducationInfoStep;
