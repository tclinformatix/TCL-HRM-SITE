'use client';

import React from 'react';
import { guideAnchor } from '@/guidance/anchor';
import { Row, Col, Form, InputGroup } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import Image from 'next/image';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import TextFormInput from '@/components/form/TextFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';

const BasicInfoStep = ({
  control,
  errors,
  companies = [],
  selectedCompany,
  filteredLocations = [],
  filteredDepartments = [],
  filteredDesignations = [],
  dropdownOptions = {},
  dropdownFetchers = {},
  hasMoreMap = {},
  loadingMoreMap = {},
  handleLoadMore = () => { },
  nextUrlMap = {},
  uiPermissions = {},
  employeeStatus,
  isGeneratingId,
  idGenerationError,
  generatedId,
  isIdManuallyChanged,
  handleEmployeeIdChange,
  handleManualGenerateEmployeeId,
  selectedAppointmentLocation,
  selectedWorkingLocation,
  setValue,
  handlePhotoChange,
  localPhotoPreview
}) => {
  const locationsList = (dropdownOptions?.location && dropdownOptions.location.length > 0)
    ? dropdownOptions.location
    : filteredLocations.map(loc => ({
      value: String(loc.id ?? loc.value ?? ''),
      label: String(loc.location_code ? `${loc.name} - ${loc.location_code}` : (loc.name || loc.label || loc.display || ''))
    }));

  const departmentsList = (dropdownOptions?.department && dropdownOptions.department.length > 0)
    ? dropdownOptions.department
    : filteredDepartments.map(dept => ({
      value: String(dept.id ?? dept.value ?? ''),
      label: String(dept.name || dept.label || dept.title || '')
    }));

  const designationsList = (dropdownOptions?.designation && dropdownOptions.designation.length > 0)
    ? dropdownOptions.designation
    : filteredDesignations.map(desig => ({
      value: String(desig.id ?? desig.value ?? ''),
      label: String(desig.title || desig.name || desig.label || '')
    }));

  return (
    <Row className="g-3">
      {/* Sleek Selection Guideline Banner */}
      {!selectedCompany && (
        <Col lg={12}>
          <div
            className="d-flex align-items-center gap-3 p-3 mb-2 rounded-3 border"
            style={{
              backgroundColor: 'rgba(96, 74, 227, 0.02)',
              borderColor: 'rgba(96, 74, 227, 0.12)'
            }}
          >
            <div
              className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
              style={{
                width: '36px',
                height: '36px',
                backgroundColor: 'rgba(96, 74, 227, 0.08)',
                color: 'var(--bs-primary, #604ae3)'
              }}
            >
              <IconifyIcon icon="solar:info-circle-broken" className="fs-18" />
            </div>
            <div>
              <h6 className="mb-0 fs-13 fw-bold text-dark" style={{ letterSpacing: '-0.01em' }}>Selection Flow & Guidelines</h6>
              <p className="mb-0 text-muted fs-11" style={{ opacity: 0.85 }}>Select the <strong>Company</strong> first to unlock corresponding Locations, Departments, and Auto-ID Generation.</p>
            </div>
          </div>
        </Col>
      )}

      {/* Section 1: Organizational Selections */}
      <Col lg={12} className="mt-4 mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Organizational Placement</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.employee_company')}>
        <div className="mb-2">
          <Controller
            name="employee_company"
            control={control}
            render={({ field }) => (
              <CompanyFilter
                options={companies}
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                disabled={uiPermissions.isReadOnly}
                required={true}
                label={<label className="form-label fw-semibold text-dark fs-13 m-0">Company *</label>}
                placeholder="Select Company"
                className=""
                valueKey="id"
                labelKey="name"
                isInvalid={!!errors.employee_company}
              />
            )}
          />
          {errors.employee_company && (
            <div className="invalid-feedback d-block">{errors.employee_company.message}</div>
          )}
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.employee_appointment_location')}>
        <div className="mb-2">
          <label htmlFor="employee_appointment_location" className="form-label fw-semibold text-dark fs-13">Appointment Location *</label>
          <Controller
            name="employee_appointment_location"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={locationsList}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Location"
                name="employee_appointment_location"
                disabled={!selectedCompany || uiPermissions.isReadOnly}
                required={true}
                isInvalid={!!errors.employee_appointment_location}
                hasMore={hasMoreMap?.location}
                nextUrl={nextUrlMap?.location}
                loadingMore={loadingMoreMap?.location}
                fetchOptions={dropdownFetchers?.location}
                onLoadMore={() => handleLoadMore?.('location')}
              />
            )}
          />
          {errors.employee_appointment_location && (
            <div className="invalid-feedback d-block">{errors.employee_appointment_location.message}</div>
          )}
          {selectedCompany && locationsList.length === 0 && !hasMoreMap?.location && (
            <Form.Text className="text-warning fs-11">No locations available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.employee_working_location')}>
        <div className="mb-2">
          <label htmlFor="employee_working_location" className="form-label fw-semibold text-dark fs-13">Working Location *</label>
          <Controller
            name="employee_working_location"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={locationsList}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Location"
                name="employee_working_location"
                disabled={!selectedCompany || uiPermissions.isReadOnly}
                required={true}
                isInvalid={!!errors.employee_working_location}
                hasMore={hasMoreMap?.location}
                nextUrl={nextUrlMap?.location}
                loadingMore={loadingMoreMap?.location}
                fetchOptions={dropdownFetchers?.location}
                onLoadMore={() => handleLoadMore?.('location')}
              />
            )}
          />
          {errors.employee_working_location && (
            <div className="invalid-feedback d-block">{errors.employee_working_location.message}</div>
          )}
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.employee_salary_location')}>
        <div className="mb-2">
          <label htmlFor="employee_salary_location" className="form-label fw-semibold text-dark fs-13">Salary Location (Optional)</label>
          <Controller
            name="employee_salary_location"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={locationsList}
                valueKey="value"
                labelKey="label"
                value={field.value || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  field.onChange(val === '' ? '' : val);
                }}
                placeholder="Select Salary Location"
                name="employee_salary_location"
                disabled={!selectedCompany || uiPermissions.isReadOnly}
                hasMore={hasMoreMap?.location}
                nextUrl={nextUrlMap?.location}
                loadingMore={loadingMoreMap?.location}
                fetchOptions={dropdownFetchers?.location}
                onLoadMore={() => handleLoadMore?.('location')}
              />
            )}
          />
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.employee_department')}>
        <div className="mb-2">
          <label htmlFor="employee_department" className="form-label fw-semibold text-dark fs-13">Department *</label>
          <Controller
            name="employee_department"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={departmentsList}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Department"
                name="employee_department"
                disabled={!selectedCompany || uiPermissions.isReadOnly}
                required={true}
                isInvalid={!!errors.employee_department}
                hasMore={hasMoreMap?.department}
                nextUrl={nextUrlMap?.department}
                loadingMore={loadingMoreMap?.department}
                fetchOptions={dropdownFetchers?.department}
                onLoadMore={() => handleLoadMore?.('department')}
              />
            )}
          />
          {errors.employee_department && (
            <div className="invalid-feedback d-block">{errors.employee_department.message}</div>
          )}
          {selectedCompany && departmentsList.length === 0 && !hasMoreMap?.department && (
            <Form.Text className="text-warning fs-11">No departments available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.employee_designation')}>
        <div className="mb-2">
          <label htmlFor="employee_designation" className="form-label fw-semibold text-dark fs-13">Designation *</label>
          <Controller
            name="employee_designation"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={designationsList}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Designation"
                name="employee_designation"
                disabled={!selectedCompany || uiPermissions.isReadOnly}
                required={true}
                isInvalid={!!errors.employee_designation}
                hasMore={hasMoreMap?.designation}
                nextUrl={nextUrlMap?.designation}
                loadingMore={loadingMoreMap?.designation}
                fetchOptions={dropdownFetchers?.designation}
                onLoadMore={() => handleLoadMore?.('designation')}
              />
            )}
          />
          {errors.employee_designation && (
            <div className="invalid-feedback d-block">{errors.employee_designation.message}</div>
          )}
          {selectedCompany && designationsList.length === 0 && !hasMoreMap?.designation && (
            <Form.Text className="text-warning fs-11">No designations available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.employee_id')}>
        <div className="mb-2">
          <label htmlFor="employee_id" className="form-label fw-semibold text-dark fs-13">Employee ID *</label>
          <div className="position-relative d-flex align-items-center">
            <Controller
              name="employee_id"
              control={control}
              render={({ field }) => (
                <Form.Control
                  {...field}
                  type="text"
                  // placeholder="Will be auto-generated"
                  className={errors.employee_id ? 'is-invalid' : ''}
                  disabled={true}
                  onChange={(e) => {
                    field.onChange(e.target.value);
                    handleEmployeeIdChange(e.target.value);
                  }}
                  style={{
                    backgroundColor: 'var(--bs-tertiary-bg, #f8fafc)',
                    fontFamily: 'monospace',
                    fontWeight: 'bold',
                    letterSpacing: '0.04em',
                    paddingRight: '40px',
                    cursor: 'not-allowed',
                    backgroundImage: 'none',
                  }}
                />
              )}
            />
            {!uiPermissions.isReadOnly && (
              <button
                type="button"
                className="btn p-0 border-0 position-absolute end-0 me-3 text-primary d-flex align-items-center justify-content-center"
                style={{
                  zIndex: 10,
                  background: 'transparent',
                  opacity: (isGeneratingId || !selectedCompany || (!selectedAppointmentLocation && !selectedWorkingLocation)) ? 0.35 : 0.85,
                  cursor: (isGeneratingId || !selectedCompany || (!selectedAppointmentLocation && !selectedWorkingLocation)) ? 'not-allowed' : 'pointer'
                }}
                onClick={handleManualGenerateEmployeeId}
                {...guideAnchor('add-employee.field.employee_id_generate')}
                disabled={isGeneratingId || !selectedCompany || (!selectedAppointmentLocation && !selectedWorkingLocation)}
                title="Generate new employee ID"
              >
                {isGeneratingId ? (
                  <div className="spinner-border spinner-border-sm text-primary" role="status" style={{ width: '14px', height: '14px' }} />
                ) : (
                  <IconifyIcon icon="solar:restart-bold" className="fs-18" />
                )}
              </button>
            )}
          </div>

          {errors.employee_id && (
            <div className="invalid-feedback d-block">{errors.employee_id.message}</div>
          )}

          {idGenerationError && (
            <div className="text-danger small mt-1">
              <IconifyIcon icon="solar:danger-circle-broken" className="me-1" />
              {idGenerationError}
            </div>
          )}

          {generatedId && !isIdManuallyChanged && (
            <div className="text-success small mt-1">
              <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
              Auto-generated ID: <code>{generatedId}</code>
            </div>
          )}

          {isIdManuallyChanged && (
            <div className="text-warning small mt-1">
              <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
              Using custom employee ID
            </div>
          )}
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.employee_status')}>
        <div className="mb-2">
          <label htmlFor="employee_status" className="form-label fw-semibold text-dark fs-13">Employment Status *</label>
          <Controller
            name="employee_status"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['Active', 'Inactive', 'On Leave', 'Resigned', 'Terminated', 'Retired'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  setValue("employee_resigned_date", null);
                  setValue("employee_termination_date", null);
                  setValue("employee_retired_date", null);
                  setValue("employee_inactive_date", null);
                }}
                placeholder="Select Employment Status"
                name="employee_status"
                disabled={uiPermissions.isReadOnly}
                isClearable={false}
              />
            )}
          />
        </div>
      </Col>

      {/* Section 2: Identity & Dates */}
      <Col lg={12} className="mt-4 mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Employee Identity & Dates</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.employee_first_name')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_first_name"
            placeholder="Enter First Name"
            label="First Name *"
            error={errors.employee_first_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_middle_name')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_middle_name"
            placeholder="Enter Middle Name"
            label="Middle Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_last_name')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_last_name"
            placeholder="Enter Last Name"
            label="Last Name"
            error={errors.employee_last_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.employee_hiring_date')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_hiring_date"
            type="date"
            label="Hiring Date *"
            disabled={uiPermissions.isReadOnly}
            error={errors.employee_hiring_date?.message}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_joining_date')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_joining_date"
            type="date"
            label="Joining Date *"
            disabled={uiPermissions.isReadOnly}
            error={errors.employee_joining_date?.message}
          />
        </div>
      </Col>
      {employeeStatus === 'Resigned' && (
        <Col lg={6} {...guideAnchor('add-employee.field.employee_resigned_date')}>
          <div className="mb-2">
            <TextFormInput
              control={control}
              name="employee_resigned_date"
              type="date"
              label="Resignation Date *"
              disabled={uiPermissions.isReadOnly}
              error={errors.employee_resigned_date?.message}
            />
          </div>
        </Col>
      )}
      {employeeStatus === 'Terminated' && (
        <Col lg={6} {...guideAnchor('add-employee.field.employee_termination_date')}>
          <div className="mb-2">
            <TextFormInput
              control={control}
              name="employee_termination_date"
              type="date"
              label="Termination Date *"
              disabled={uiPermissions.isReadOnly}
              error={errors.employee_termination_date?.message}
            />
          </div>
        </Col>
      )}
      {employeeStatus === 'Retired' && (
        <Col lg={6} {...guideAnchor('add-employee.field.employee_retired_date')}>
          <div className="mb-2">
            <TextFormInput
              control={control}
              name="employee_retired_date"
              type="date"
              label="Retirement Date *"
              disabled={uiPermissions.isReadOnly}
              error={errors.employee_retired_date?.message}
            />
          </div>
        </Col>
      )}
      {employeeStatus === 'Inactive' && (
        <Col lg={6} {...guideAnchor('add-employee.field.employee_inactive_date')}>
          <div className="mb-2">
            <TextFormInput
              control={control}
              name="employee_inactive_date"
              type="date"
              label="Inactive Date *"
              disabled={uiPermissions.isReadOnly}
              error={errors.employee_inactive_date?.message}
            />
          </div>
        </Col>
      )}

      {/* Photo Upload Section */}
      <Col lg={12} {...guideAnchor('add-employee.field.employee_photo')}>
        <div className="mb-2">
          <label htmlFor="employee_photo" className="form-label fw-semibold text-dark fs-13">Employee Photo</label>
          <Form.Control
            type="file"
            id="employee_photo"
            accept="image/*"
            onChange={handlePhotoChange}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">
            Upload employee photo (Max 5MB, JPG/PNG)
            {uiPermissions.isReadOnly && <span className="text-warning"> - Read-only mode</span>}
          </Form.Text>
        </div>
        {localPhotoPreview && (
          <div className="mb-2 mt-3">
            <label className="form-label fw-semibold text-dark fs-13">Photo Preview</label>
            <div className="d-flex justify-content-center">
              <div className="position-relative border rounded-circle p-1 bg-white shadow-sm" style={{ width: '130px', height: '130px' }}>
                <Image
                  src={localPhotoPreview}
                  alt="Photo preview"
                  width={120}
                  height={120}
                  className="rounded-circle"
                  style={{ objectFit: 'cover', width: '120px', height: '120px' }}
                />
              </div>
            </div>
          </div>
        )}
      </Col>
    </Row>
  );
};

export default BasicInfoStep;
