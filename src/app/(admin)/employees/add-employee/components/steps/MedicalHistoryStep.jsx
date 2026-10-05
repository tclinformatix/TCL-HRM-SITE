'use client';

import React from 'react';
import { guideAnchor } from '@/guidance/anchor';
import { Row, Col, Form } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const MedicalHistoryStep = ({
  control,
  uiPermissions = {}
}) => {
  const conditionsList = [
    { key: 'asthma_history', label: 'Asthma', icon: 'solar:wind-bold-duotone', desc: 'Respiratory & breathing condition' },
    { key: 'diabetes_history', label: 'Diabetes', icon: 'solar:test-tube-bold-duotone', desc: 'Blood glucose regulation condition' },
    { key: 'heart_disease_history', label: 'Heart Disease', icon: 'solar:heart-pulse-bold-duotone', desc: 'Cardiovascular history' },
    { key: 'epilepsy_history', label: 'Epilepsy', icon: 'solar:bolt-bold-duotone', desc: 'Neurological / seizure condition' },
    { key: 'kidney_disease_history', label: 'Kidney Disease', icon: 'solar:medical-kit-bold-duotone', desc: 'Renal condition or disease' },
    { key: 'blood_pressure_history', label: 'Blood Pressure', icon: 'solar:pulse-2-bold-duotone', desc: 'Hypertension or blood pressure' }
  ];

  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-1">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Medical Records (Optional)</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      {/* Styled Guidelines Banner */}
      <Col lg={12}>
        <div 
          className="d-flex align-items-center gap-3 p-3 mb-2 rounded-3 border" 
          style={{ 
            backgroundColor: 'rgba(96, 74, 227, 0.03)', 
            borderColor: 'rgba(96, 74, 227, 0.12)' 
          }}
        >
          <div 
            className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0" 
            style={{ 
              width: '34px', 
              height: '34px', 
              backgroundColor: 'rgba(96, 74, 227, 0.1)', 
              color: 'var(--bs-primary, #604ae3)' 
            }}
          >
            <IconifyIcon icon="solar:health-bold-duotone" className="fs-18" />
          </div>
          <div>
            <p className="mb-0 text-muted fs-11" style={{ opacity: 0.9 }}>
              Medical history is strictly confidential and enables proper health support during emergencies.
            </p>
          </div>
        </div>
      </Col>

      {/* Interactive Condition Cards Grid */}
      {conditionsList.map((condition, index) => (
        <Col md={6} key={condition.key} {...(index === 0 ? guideAnchor('add-employee.field.medical_conditions') : {})}>
          <Controller
            name={condition.key}
            control={control}
            render={({ field }) => {
              const isChecked = !!field.value;

              return (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => !uiPermissions.isReadOnly && field.onChange(!isChecked)}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      if (!uiPermissions.isReadOnly) field.onChange(!isChecked);
                    }
                  }}
                  className="w-100"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '14px 18px',
                    borderRadius: '12px',
                    border: isChecked ? '1.5px solid #f43f5e' : '1px solid var(--bs-border-color, #e2e8f0)',
                    background: isChecked ? 'rgba(244, 63, 94, 0.1)' : 'var(--bs-card-bg, #ffffff)',
                    boxShadow: isChecked ? '0 0 12px rgba(244, 63, 94, 0.16)' : '0 1px 3px rgba(0,0,0,0.02)',
                    cursor: uiPermissions.isReadOnly ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s ease',
                    userSelect: 'none'
                  }}
                >
                  <div className="d-flex align-items-center" style={{ gap: '14px', minWidth: 0 }}>
                    <div style={{
                      width: 38,
                      height: 38,
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: isChecked
                        ? 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)'
                        : 'rgba(148, 163, 184, 0.12)',
                      color: isChecked ? '#ffffff' : 'var(--bs-secondary-color, #64748b)',
                      boxShadow: isChecked ? '0 2px 6px rgba(244, 63, 94, 0.3)' : 'none',
                      transition: 'all 0.18s ease',
                      flexShrink: 0
                    }}>
                      <IconifyIcon icon={condition.icon} style={{ fontSize: '1.25rem' }} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        color: isChecked ? '#f43f5e' : 'var(--bs-body-color, #0f172a)',
                        lineHeight: 1.3
                      }}>
                        {condition.label}
                      </div>
                      <div style={{
                        fontSize: '0.72rem',
                        color: isChecked ? '#f43f5e' : 'var(--bs-secondary-color, #94a3b8)',
                        fontWeight: 500,
                        marginTop: '2px'
                      }}>
                        {condition.desc}
                      </div>
                    </div>
                  </div>

                  {/* Switch Indicator */}
                  <div className="d-flex align-items-center ms-3 flex-shrink-0" style={{ gap: '10px' }}>
                    <span style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      color: isChecked ? '#f43f5e' : 'var(--bs-secondary-color, #64748b)'
                    }}>
                      {isChecked ? 'Yes' : 'No'}
                    </span>
                    <div style={{
                      width: 36,
                      height: 20,
                      borderRadius: 20,
                      background: isChecked ? '#f43f5e' : 'var(--bs-border-color, #cbd5e1)',
                      position: 'relative',
                      transition: 'background-color 0.2s ease',
                      flexShrink: 0
                    }}>
                      <div style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: '#ffffff',
                        position: 'absolute',
                        top: 3,
                        left: isChecked ? 19 : 3,
                        transition: 'left 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.25)'
                      }} />
                    </div>
                  </div>
                </div>
              );
            }}
          />
        </Col>
      ))}
      <Col lg={12} className="mt-3" {...guideAnchor('add-employee.field.allergy_history')}>
        <div className="mb-2">
          <TextAreaFormInput
            control={control}
            name="allergy_history"
            label="Allergy History"
            rows={3}
            placeholder="Describe any known allergies or leave blank if none"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
    </Row>
  );
};

export default MedicalHistoryStep;
