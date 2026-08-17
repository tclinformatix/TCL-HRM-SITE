'use client';

import React from 'react';
import { Row, Col, Alert, Form, InputGroup } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import Image from 'next/image';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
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
  return (
    <Row>
      {/* Company, Department, Designation */}
      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="info" className="py-2">
            <small>
              <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
              <strong>Selection Flow:</strong> Company → Location → Department | Company → Designation | Employee ID will be auto-generated
            </small>
          </Alert>
        </div>
      </Col>

      <Col lg={12}>
        <div className="mb-3">
          <label htmlFor="employee_company" className="form-label">Company *</label>
          <Controller
            name="employee_company"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={companies}
                valueKey="id"
                labelKey="name"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Company"
                name="employee_company"
                disabled={uiPermissions.isReadOnly}
                isInvalid={!!errors.employee_company}
              />
            )}
          />
          {errors.employee_company && (
            <div className="invalid-feedback d-block">{errors.employee_company.message}</div>
          )}
          {selectedCompany && (
            <Form.Text className="text-success">
              Selected: {companies.find(c => c.id.toString() === selectedCompany.toString())?.name} |
              Locations: {filteredLocations.length} |
              Departments: {filteredDepartments.length}
            </Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_appointment_location" className="form-label">Appointment Location</label>
          <Controller
            name="employee_appointment_location"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredLocations.map(loc => ({ id: loc.id, display: `${loc.name} - ${loc.location_type}` }))}
                valueKey="id"
                labelKey="display"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Location"
                name="employee_appointment_location"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
          {selectedCompany && filteredLocations.length === 0 && (
            <Form.Text className="text-warning">No locations available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_working_location" className="form-label">Working Location</label>
          <Controller
            name="employee_working_location"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredLocations.map(loc => ({ id: loc.id, display: `${loc.name} - ${loc.location_type}` }))}
                valueKey="id"
                labelKey="display"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Location"
                name="employee_working_location"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_department" className="form-label">Department</label>
          <Controller
            name="employee_department"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredDepartments}
                valueKey="id"
                labelKey="name"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Department"
                name="employee_department"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
          {selectedCompany && filteredDepartments.length === 0 && (
            <Form.Text className="text-warning">No departments available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_designation" className="form-label">Designation</label>
          <Controller
            name="employee_designation"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredDesignations}
                valueKey="id"
                labelKey="title"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Designation"
                name="employee_designation"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
          {selectedCompany && filteredDesignations.length === 0 && (
            <Form.Text className="text-warning">No designations available for this company</Form.Text>
          )}
        </div>
      </Col>

      {/* Employee ID with Auto-Generation */}
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_id" className="form-label">Employee ID *</label>
          <InputGroup>
            <Controller
              name="employee_id"
              control={control}
              render={({ field }) => (
                <Form.Control
                  {...field}
                  type="text"
                  placeholder="Will be auto-generated"
                  className={errors.employee_id ? 'is-invalid' : ''}
                  disabled={uiPermissions.isReadOnly}
                  onChange={(e) => {
                    field.onChange(e.target.value);
                    handleEmployeeIdChange(e.target.value);
                  }}
                />
              )}
            />
            <AppButton
              variant="outline-primary"
              onClick={handleManualGenerateEmployeeId}
              disabled={isGeneratingId || !selectedCompany || (!selectedAppointmentLocation && !selectedWorkingLocation) || uiPermissions.isReadOnly}
              title={uiPermissions.isReadOnly ? "Read-only access" : "Generate new employee ID"}
            >
              {isGeneratingId ? (
                <div className="spinner-border spinner-border-sm" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
              ) : (
                <IconifyIcon icon="solar:refresh-broken" />
              )}
            </AppButton>
          </InputGroup>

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

          <Form.Text className="text-muted">
            System generated Employee ID based on company settings and ID availability!
          </Form.Text>
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_status" className="form-label">Employment Status *</label>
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
                }}
                placeholder="Select Employment Status"
                name="employee_status"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>

      {/* Name Fields */}
      <Col lg={6}>
        <div className="mb-3">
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
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_middle_name"
            placeholder="Enter Middle Name"
            label="Middle Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_last_name"
            placeholder="Enter Last Name"
            label="Last Name *"
            error={errors.employee_last_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Date Fields */}
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_hiring_date"
            type="date"
            label="Hiring Date"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_joining_date"
            type="date"
            label="Joining Date"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      {employeeStatus === 'Resigned' && (
        <Col lg={6}>
          <div className="mb-3">
            <TextFormInput
              control={control}
              name="employee_resigned_date"
              type="date"
              label="Resignation Date"
              disabled={uiPermissions.isReadOnly}
            />
          </div>
        </Col>
      )}
      {employeeStatus === 'Terminated' && (
        <Col lg={6}>
          <div className="mb-3">
            <TextFormInput
              control={control}
              name="employee_termination_date"
              type="date"
              label="Termination Date"
              disabled={uiPermissions.isReadOnly}
            />
          </div>
        </Col>
      )}
      {employeeStatus === 'Retired' && (
        <Col lg={6}>
          <div className="mb-3">
            <TextFormInput
              control={control}
              name="employee_retired_date"
              type="date"
              label="Retired Date"
              disabled={uiPermissions.isReadOnly}
            />
          </div>
        </Col>
      )}

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_salary_location" className="form-label">Salary Location (Optional)</label>
          <Controller
            name="employee_salary_location"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredLocations.map(loc => ({ id: loc.id, display: `${loc.name} - ${loc.location_type}` }))}
                valueKey="id"
                labelKey="display"
                value={field.value || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  field.onChange(val === '' ? '' : val);
                }}
                placeholder="Select Salary Location"
                name="employee_salary_location"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
        </div>
      </Col>

      {/* Photo Upload */}
      <Col lg={12}>
        <div className="mb-3">
          <label htmlFor="employee_photo" className="form-label">Employee Photo</label>
          <Form.Control
            type="file"
            id="employee_photo"
            accept="image/*"
            onChange={handlePhotoChange}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">
            Upload employee photo (Max 5MB, JPG/PNG)
            {uiPermissions.isReadOnly && <span className="text-warning"> - Read-only mode</span>}
          </Form.Text>
        </div>
        {localPhotoPreview && (
          <div className="mb-3">
            <label className="form-label">Photo Preview</label>
            <div className="d-flex justify-content-center">
              <Image
                src={localPhotoPreview}
                alt="Photo preview"
                width={120}
                height={120}
                className="rounded-circle border"
                style={{ objectFit: 'cover' }}
              />
            </div>
          </div>
        )}
      </Col>
    </Row>
  );
};

export default BasicInfoStep;
