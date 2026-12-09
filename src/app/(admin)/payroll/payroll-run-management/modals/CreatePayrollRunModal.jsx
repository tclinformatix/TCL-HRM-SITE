'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  AppModal,
  CrudModal,
  RHFDropdown,
  RHFMultiSelectDropdown,
  RHFSearchableDropdown,
  RHFTextInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import useOpt from '@/hooks/useOpt';
import { payrollRunApi } from '../utils/payrollRunApi';
import { createPayrollRunSchema } from '../schemas/payrollRunSchema';
import useRunEmployeeSelection from '../hooks/useRunEmployeeSelection';
import {
  RunEmployeeSelectionSummary,
  RunEmployeeSelectionTables,
} from '../components/RunEmployeeSelection';

const EMPTY_ARRAY = [];

const extractList = (res, key) => {
  const raw = res?.[key];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.results)) return raw.results;
  return EMPTY_ARRAY;
};

const CreatePayrollRunModal = ({
  show,
  onHide,
  onSubmit,
  companies = EMPTY_ARRAY,
  preselectedCompany = '',
  submitting = false,
}) => {
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);

  const form = useForm({
    resolver: zodResolver(createPayrollRunSchema),
    mode: 'onChange',
    defaultValues: {
      company: String(preselectedCompany || ''),
      location: [],
      pay_period: '',
      run_name: '',
      notes: '',
    },
  });

  const {
    control,
    watch,
    reset,
    handleSubmit,
    formState: { isValid },
  } = form;

  const selectedLocations = watch('location') || EMPTY_ARRAY;
  const selectedPayPeriod = watch('pay_period') || '';

  const { data: locationsRes, isLoading: loadingLocations } = useQuery({
    queryKey: ['payroll-run-modal', 'locations', preselectedCompany],
    queryFn: () =>
      payrollRunApi.getUtils({ company_id: preselectedCompany, location: 'true' }),
    enabled: Boolean(show && preselectedCompany),
    staleTime: 60 * 1000,
  });

  const locationItems = useMemo(
    () =>
      extractList(locationsRes, 'locations').map((loc) => ({
        id: String(loc.id),
        name: loc.name || '',
        subtitle: '',
      })),
    [locationsRes]
  );

  const companyOptions = useOpt(companies, 'id', 'name');

  const sel = useRunEmployeeSelection({
    companyId: preselectedCompany,
    payPeriodId: selectedPayPeriod,
    selectedLocations,
    locationItems,
  });

  useEffect(() => {
    if (show) {
      setIsEmployeeModalOpen(false);
      reset({
        company: String(preselectedCompany || ''),
        location: [],
        pay_period: '',
        run_name: '',
        notes: '',
      });
    }
  }, [show, preselectedCompany, reset]);

  const handleFormSubmit = handleSubmit((values) => {
    const employeeIds = sel.allIncludedEmployees.map((emp) => emp.employee_id);
    onSubmit({
      company: values.company,
      location: values.location,
      pay_period: values.pay_period,
      run_name: values.run_name,
      notes: values.notes,
      employees: employeeIds,
    });
  });

  const isSubmitDisabled = !isValid || sel.verifyLoading || submitting;

  return (
    <>
      <CrudModal
        show={show && !isEmployeeModalOpen}
        onHide={onHide}
        title="Create Payroll Run"
        size="lg"
        onSubmit={handleFormSubmit}
        submitLabel="Create Run"
        submitting={submitting}
        submitDisabled={isSubmitDisabled}
      >
        <Row className="g-3">
          <Col md={6}>
            <RHFSearchableDropdown
              control={control}
              name="company"
              label="Company"
              options={companyOptions}
              disabled
              placeholder="Select Company"
              valueKey="value"
              labelKey="label"
              showIcon={false}
              required
            />
          </Col>

          <Col md={6}>
            <RHFMultiSelectDropdown
              control={control}
              name="location"
              label="Locations"
              items={locationItems}
              loading={loadingLocations}
              placeholder="Select locations..."
              searchPlaceholder="Search locations..."
              maxHeight="240px"
              required
              disabled={!preselectedCompany}
              emptyText="No locations available"
            />
          </Col>

          <Col md={6}>
            <RHFDropdown
              control={control}
              name="pay_period"
              type="pay_period"
              label="Pay Period"
              utilsApi={payrollRunApi.getUtils}
              companyId={preselectedCompany}
              disabled={!preselectedCompany}
              placeholder="Select Pay Period"
              required
            />
          </Col>

          <Col md={6}>
            <RHFTextInput
              control={control}
              name="run_name"
              label="Run Name"
              placeholder="e.g. Regular Payroll - July 2026"
              required
            />
          </Col>

          <Col md={12}>
            <RHFTextarea
              control={control}
              name="notes"
              label="Notes"
              rows={2}
              placeholder="Monthly payroll."
            />
          </Col>

          <Col md={12}>
            <RunEmployeeSelectionSummary sel={sel} onOpen={() => setIsEmployeeModalOpen(true)} />
          </Col>
        </Row>
      </CrudModal>

      <AppModal
        show={show && isEmployeeModalOpen}
        onHide={() => setIsEmployeeModalOpen(false)}
        title="Include / Exclude Employees"
        size="xl"
        dialogClassName="modal-full-width"
        bodyClassName="create-run-modal-body"
        onSubmit={(e) => {
          if (e?.preventDefault) e.preventDefault();
          setIsEmployeeModalOpen(false);
        }}
        submitLabel="Done"
        cancelLabel="Back to Run Setup"
      >
        <RunEmployeeSelectionTables sel={sel} />
      </AppModal>
    </>
  );
};

export default CreatePayrollRunModal;
